import type * as z from 'zod';

import {
    type GatewayOperation,
    GatewayRejectedError,
    GatewayResponseError,
    PaymentReviewError,
    PaynestValidationError,
} from '../../../core/errors';
import {
    type CallOptions,
    type GatewayTypes,
    type InquiryResult,
    PaymentGateway,
    type PaymentRefunder,
    type PaymentSession,
    type VerifyResult,
} from '../../../core/gateway';
import { rial } from '../../../core/money';
import { parseInput, parseResponse } from '../../../core/schema';
import {
    ZibalRefunds,
    type ZibalRefundInput,
    type ZibalRefundResult,
} from '../platform';
import { ZibalApiClient } from '../shared';
import {
    ZIBAL,
    ZIBAL_ALREADY_VERIFIED,
    ZIBAL_LAZY_BUSY,
    ZIBAL_LIMITS,
    ZIBAL_NOT_PAID,
    ZIBAL_PATHS,
    ZIBAL_SUCCESS,
} from '../zibal.constants';
import {
    describeZibalResult,
    describeZibalStatus,
    ZIBAL_INQUIRY_RESULTS,
    ZIBAL_REQUEST_RESULTS,
    ZIBAL_VERIFY_RESULTS,
} from './codes';
import {
    ZibalCallbackSchema,
    type ZibalInquiryResponse,
    ZibalInquiryResponseSchema,
    ZibalPaymentRequestSchema,
    type ZibalRequestResponse,
    ZibalRequestResponseSchema,
    type ZibalVerifyResponse,
    ZibalVerifyResponseSchema,
} from './schemas';
import { toInquiryResult, toVerifiedPayment } from './zibal.mapper';
import {
    resolveZibalOptions,
    type ResolvedZibalOptions,
    type ZibalOptions,
} from './zibal.options';
import type {
    ZibalCallbackPayload,
    ZibalPaymentRequest,
    ZibalVerifyInput,
} from './zibal.types';

const TRACK_ID = /^[1-9]\d{0,15}$/u;

interface CallSettings {
    readonly retry: boolean;
    readonly signal?: AbortSignal | undefined;
    readonly headers?: Record<string, string>;
}

export interface ZibalGatewayTypes extends GatewayTypes {
    readonly request: ZibalPaymentRequest;
    readonly verify: ZibalVerifyInput;
    readonly callback: ZibalCallbackPayload;
    readonly session: ZibalRequestResponse;
    readonly verification: ZibalVerifyResponse | ZibalInquiryResponse;
    readonly inquiry: ZibalInquiryResponse;
}

export class ZibalGateway
    extends PaymentGateway<ZibalGatewayTypes>
    implements PaymentRefunder<ZibalRefundInput>
{
    readonly name: string = ZIBAL;
    readonly limits = ZIBAL_LIMITS;
    readonly #options: ResolvedZibalOptions;
    readonly #refunds: ZibalRefunds | undefined;

    constructor(options: ZibalOptions) {
        const resolved = resolveZibalOptions(options);
        super(resolved.http);
        this.#options = resolved;
        this.#refunds = resolved.accessToken
            ? new ZibalRefunds(
                  new ZibalApiClient({
                      ...resolved.http,
                      accessToken: resolved.accessToken,
                      apiUrl: resolved.apiUrl,
                  }),
              )
            : undefined;
    }

    get sandbox(): boolean {
        return this.#options.sandbox;
    }

    refund(
        input: ZibalRefundInput,
        options?: CallOptions,
    ): Promise<ZibalRefundResult> {
        if (!this.#refunds) {
            throw new PaynestValidationError(
                'Zibal refunds need an accessToken from the Zibal panel',
            );
        }

        return this.#refunds.create(input, options);
    }

    protected async createPayment(
        input: ZibalPaymentRequest,
        rials: number,
        options: CallOptions,
    ): Promise<PaymentSession<ZibalRequestResponse>> {
        const request = parseInput(
            ZibalPaymentRequestSchema,
            input,
            'Zibal payment request',
        );
        const response = await this.#call(
            ZibalRequestResponseSchema,
            'request',
            this.#gatewayUrl(
                request.lazy ? ZIBAL_PATHS.lazyRequest : ZIBAL_PATHS.request,
            ),
            {
                merchant: this.#options.merchant,
                amount: rials,
                callbackUrl: request.callbackUrl,
                description: request.description,
                orderId: request.orderId,
                mobile: request.mobile,
                nationalCode: request.nationalCode,
                allowedCards: request.allowedCards,
                checkMobileWithCard: request.checkMobileWithCard,
                feeMode: request.feeMode,
                percentMode: request.percentMode,
                multiplexingInfos: request.multiplexingInfos,
            },
            { retry: false, signal: options.signal },
        );

        if (response.result !== ZIBAL_SUCCESS) {
            throw new GatewayRejectedError(
                this.context('request'),
                describeZibalResult(
                    ZIBAL_REQUEST_RESULTS,
                    response.result,
                    response.message,
                ),
            );
        }

        if (response.trackId === undefined || response.trackId <= 0) {
            throw new GatewayResponseError(
                this.context('request'),
                'Zibal accepted the request without a trackId',
            );
        }

        const reference = String(response.trackId);

        return {
            gateway: this.name,
            reference,
            paymentUrl: this.buildPaymentUrl(reference),
            amount: rial(rials),
            raw: response,
        };
    }

    protected async verifyPayment(
        input: ZibalVerifyInput,
        _expectedRials: number,
        options: CallOptions,
    ): Promise<VerifyResult<ZibalVerifyResponse | ZibalInquiryResponse>> {
        const context = this.context('verify');
        const reference = input.reference;

        if (input.lazy !== undefined && typeof input.lazy !== 'boolean') {
            throw new PaynestValidationError('lazy must be a boolean');
        }

        const response = await this.#call(
            ZibalVerifyResponseSchema,
            'verify',
            this.#gatewayUrl(
                input.lazy ? ZIBAL_PATHS.lazyVerify : ZIBAL_PATHS.verify,
            ),
            { merchant: this.#options.merchant, trackId: Number(reference) },
            { retry: true, signal: options.signal },
        );

        switch (response.result) {
            case ZIBAL_SUCCESS:
                return toVerifiedPayment(context, reference, response, false);
            case ZIBAL_ALREADY_VERIFIED:
                return this.#confirmAlreadyVerified(reference, options);
            case ZIBAL_NOT_PAID: {
                const status =
                    response.status == null
                        ? undefined
                        : describeZibalStatus(response.status);

                return {
                    gateway: this.name,
                    reference,
                    status: 'failed',
                    reason: status?.reason ?? 'not-paid',
                    code: response.status ?? ZIBAL_NOT_PAID,
                    raw: response,
                };
            }
            case ZIBAL_LAZY_BUSY:
                return {
                    gateway: this.name,
                    reference,
                    status: 'pending',
                    reason: 'verification-in-progress',
                    code: ZIBAL_LAZY_BUSY,
                    raw: response,
                };
            default:
                throw new GatewayRejectedError(
                    context,
                    describeZibalResult(
                        ZIBAL_VERIFY_RESULTS,
                        response.result,
                        response.message,
                    ),
                );
        }
    }

    protected async inquirePayment(
        reference: string,
        options: CallOptions,
    ): Promise<InquiryResult<ZibalInquiryResponse>> {
        const response = await this.#call(
            ZibalInquiryResponseSchema,
            'inquire',
            this.#gatewayUrl(ZIBAL_PATHS.inquiry),
            { merchant: this.#options.merchant, trackId: Number(reference) },
            { retry: true, signal: options.signal },
        );

        if (response.result !== ZIBAL_SUCCESS) {
            throw new GatewayRejectedError(
                this.context('inquire'),
                describeZibalResult(
                    ZIBAL_INQUIRY_RESULTS,
                    response.result,
                    response.message,
                ),
            );
        }

        return toInquiryResult(this.context('inquire'), reference, response);
    }

    protected buildPaymentUrl(reference: string): string {
        return this.#gatewayUrl(`${ZIBAL_PATHS.start}${reference}`);
    }

    protected readCallback(
        params: Record<string, unknown>,
    ): ZibalCallbackPayload {
        const callback = parseInput(
            ZibalCallbackSchema,
            params,
            'Zibal callback',
        );

        return {
            gateway: this.name,
            reference: this.parseReference(callback.trackId),
            reportedSuccess: callback.success,
            ...(callback.orderId && { orderId: callback.orderId }),
            ...(callback.status !== undefined && {
                reportedStatus: callback.status,
            }),
            ...(callback.cardNumber && { cardNumber: callback.cardNumber }),
            ...(callback.hashedCardNumber && {
                hashedCardNumber: callback.hashedCardNumber,
            }),
        };
    }

    protected isValidReference(reference: string): boolean {
        return (
            TRACK_ID.test(reference) && Number.isSafeInteger(Number(reference))
        );
    }

    async #confirmAlreadyVerified(
        reference: string,
        options: CallOptions,
    ): Promise<VerifyResult<ZibalInquiryResponse>> {
        const context = this.context('verify');
        const inquiry = await this.inquirePayment(reference, options);

        if (inquiry.status !== 'verified') {
            throw new PaymentReviewError(
                context,
                `Zibal reported the payment as already verified, but inquiry says ${inquiry.status}`,
                {
                    reference,
                    reason: 'verification-conflict',
                    raw: inquiry.raw,
                },
            );
        }

        return toVerifiedPayment(context, reference, inquiry.raw, true);
    }

    #gatewayUrl(path: string): string {
        return `${this.#options.gatewayUrl}${path}`;
    }

    async #call<Schema extends z.ZodType>(
        schema: Schema,
        operation: GatewayOperation,
        url: string,
        body: Record<string, unknown>,
        settings: CallSettings,
    ): Promise<z.output<Schema>> {
        const context = this.context(operation);
        const response = await this.http.send({
            context,
            url,
            body,
            retry: settings.retry,
            signal: settings.signal,
            ...(settings.headers && { headers: settings.headers }),
        });

        return parseResponse(schema, response.body, context);
    }
}
