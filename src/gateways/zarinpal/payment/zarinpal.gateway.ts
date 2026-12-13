import type * as z from 'zod';

import {
    AmountMismatchError,
    type GatewayOperation,
    GatewayRejectedError,
    GatewayResponseError,
} from '../../../core/errors';
import {
    type CallOptions,
    type GatewayTypes,
    type InquiryResult,
    PaymentGateway,
    type PaymentReverser,
    type PaymentSession,
    type PaymentStatus,
    type VerifyInput,
    type VerifyResult,
} from '../../../core/gateway';
import { type Money, rial } from '../../../core/money';
import { parseInput, parseResponse } from '../../../core/schema';
import {
    ZARINPAL,
    ZARINPAL_ALREADY_VERIFIED,
    ZARINPAL_AMOUNT_MISMATCH,
    ZARINPAL_LIMITS,
    ZARINPAL_PATHS,
    ZARINPAL_PAYMENT_FAILED,
    ZARINPAL_SUCCESS,
} from '../zarinpal.constants';
import { describeZarinpalCode } from './codes';
import {
    toCartData,
    ZarinpalCallbackSchema,
    ZarinpalFeeDataSchema,
    type ZarinpalInquiryData,
    ZarinpalInquiryDataSchema,
    ZarinpalPaymentRequestSchema,
    type ZarinpalRequestData,
    ZarinpalRequestDataSchema,
    ZarinpalReverseDataSchema,
    ZarinpalUnverifiedDataSchema,
    type ZarinpalVerifyData,
    ZarinpalVerifyDataSchema,
} from './schemas';
import {
    readEnvelope,
    type ZarinpalFailure,
    type ZarinpalOutcome,
} from './zarinpal.envelope';
import {
    resolveZarinpalOptions,
    type ResolvedZarinpalOptions,
    type ZarinpalOptions,
} from './zarinpal.options';
import type {
    ZarinpalCallbackPayload,
    ZarinpalFeeQuote,
    ZarinpalPaymentRequest,
    ZarinpalReverseResult,
    ZarinpalUnverifiedPayment,
} from './zarinpal.types';

const AUTHORITY = /^[AS][\dA-Za-z]{35}$/u;

const INQUIRY_STATUSES: Readonly<Record<string, PaymentStatus>> = {
    VERIFIED: 'verified',
    PAID: 'paid',
    IN_BANK: 'pending',
    FAILED: 'failed',
    REVERSED: 'reversed',
};

const SUCCESS = new Set([ZARINPAL_SUCCESS]);
const VERIFIED = new Set([ZARINPAL_SUCCESS, ZARINPAL_ALREADY_VERIFIED]);

export interface ZarinpalGatewayTypes extends GatewayTypes {
    readonly request: ZarinpalPaymentRequest;
    readonly verify: VerifyInput;
    readonly callback: ZarinpalCallbackPayload;
    readonly session: ZarinpalRequestData;
    readonly verification: ZarinpalVerifyData | ZarinpalFailure;
    readonly inquiry: ZarinpalInquiryData;
}

export class ZarinpalGateway
    extends PaymentGateway<ZarinpalGatewayTypes>
    implements PaymentReverser
{
    readonly name: string = ZARINPAL;
    readonly limits = ZARINPAL_LIMITS;
    readonly #options: ResolvedZarinpalOptions;

    constructor(options: ZarinpalOptions) {
        const resolved = resolveZarinpalOptions(options);
        super(resolved.http);
        this.#options = resolved;
    }

    get sandbox(): boolean {
        return this.#options.sandbox;
    }

    async reverse(
        reference: string,
        options: CallOptions = {},
    ): Promise<ZarinpalReverseResult> {
        const authority = this.parseReference(reference);
        const outcome = await this.#call(
            'reverse',
            ZARINPAL_PATHS.reverse,
            { authority },
            { retry: false, signal: options.signal },
        );
        const data = this.#expect(
            ZarinpalReverseDataSchema,
            'reverse',
            outcome,
            SUCCESS,
        );

        return {
            gateway: this.name,
            reference: authority,
            reversed: true,
            raw: data,
        };
    }

    async unverified(
        options: CallOptions = {},
    ): Promise<ZarinpalUnverifiedPayment[]> {
        const outcome = await this.#call(
            'unverified',
            ZARINPAL_PATHS.unverified,
            {},
            { retry: true, signal: options.signal },
        );
        const data = this.#expect(
            ZarinpalUnverifiedDataSchema,
            'unverified',
            outcome,
            SUCCESS,
        );

        return data.authorities
            .filter(
                (entry) => AUTHORITY.test(entry.authority) && entry.amount > 0,
            )
            .map((entry) => ({
                reference: entry.authority,
                amount: rial(entry.amount),
                callbackUrl: entry.callback_url,
                referer: entry.referer,
                date: entry.date,
            }));
    }

    async calculateFee(
        amount: Money,
        options: CallOptions = {},
    ): Promise<ZarinpalFeeQuote> {
        const rials = this.checkAmount(amount);
        const outcome = await this.#call(
            'fee',
            ZARINPAL_PATHS.feeCalculation,
            { amount: rials, currency: 'IRR' },
            { retry: true, signal: options.signal },
        );
        const data = this.#expect(
            ZarinpalFeeDataSchema,
            'fee',
            outcome,
            SUCCESS,
        );

        return {
            amount: rial(data.amount),
            fee: rial(data.fee),
            feePayer: data.fee_type,
            ...(data.suggested_amount && {
                suggestedAmount: rial(data.suggested_amount),
            }),
            raw: data,
        };
    }

    protected async createPayment(
        input: ZarinpalPaymentRequest,
        rials: number,
        options: CallOptions,
    ): Promise<PaymentSession<ZarinpalRequestData>> {
        const request = parseInput(
            ZarinpalPaymentRequestSchema,
            input,
            'Zarinpal payment request',
        );
        const outcome = await this.#call(
            'request',
            ZARINPAL_PATHS.request,
            {
                amount: rials,
                currency: 'IRR',
                description: request.description,
                callback_url: request.callbackUrl,
                referrer_id: request.referrerId,
                metadata: {
                    mobile: request.mobile,
                    email: request.email,
                    order_id: request.orderId,
                    card_pan: request.cardNumber,
                    auto_verify: request.autoVerify,
                },
                cart_data: request.cart ? toCartData(request.cart) : undefined,
            },
            { retry: false, signal: options.signal },
        );
        const data = this.#expect(
            ZarinpalRequestDataSchema,
            'request',
            outcome,
            SUCCESS,
        );

        if (!AUTHORITY.test(data.authority)) {
            throw new GatewayResponseError(
                this.context('request'),
                'Zarinpal returned a malformed authority',
            );
        }

        return {
            gateway: this.name,
            reference: data.authority,
            paymentUrl: this.buildPaymentUrl(data.authority),
            amount: rial(rials),
            raw: data,
        };
    }

    protected async verifyPayment(
        input: VerifyInput,
        expectedRials: number,
        options: CallOptions,
    ): Promise<VerifyResult<ZarinpalVerifyData | ZarinpalFailure>> {
        const context = this.context('verify');
        const reference = input.reference;
        const outcome = await this.#call(
            'verify',
            ZARINPAL_PATHS.verify,
            { amount: expectedRials, authority: reference },
            { retry: true, signal: options.signal },
        );

        if (!outcome.ok && outcome.code === ZARINPAL_AMOUNT_MISMATCH) {
            throw new AmountMismatchError(context, {
                reference,
                expected: rial(expectedRials),
                raw: outcome,
            });
        }

        if (!outcome.ok && outcome.code === ZARINPAL_PAYMENT_FAILED) {
            return {
                gateway: this.name,
                reference,
                status: 'failed',
                reason: 'payment-failed',
                code: outcome.code,
                raw: outcome,
            };
        }

        const data = this.#expect(
            ZarinpalVerifyDataSchema,
            'verify',
            outcome,
            VERIFIED,
        );

        return {
            gateway: this.name,
            reference,
            status: 'verified',
            alreadyVerified: data.code === ZARINPAL_ALREADY_VERIFIED,
            amount: rial(expectedRials),
            ...(data.ref_id && { referenceNumber: data.ref_id }),
            ...(data.card_pan && { cardNumber: data.card_pan }),
            ...(data.card_hash && { cardHash: data.card_hash }),
            ...(data.fee != null && { fee: rial(data.fee) }),
            raw: data,
        };
    }

    protected async inquirePayment(
        reference: string,
        options: CallOptions,
    ): Promise<InquiryResult<ZarinpalInquiryData>> {
        const outcome = await this.#call(
            'inquire',
            ZARINPAL_PATHS.inquiry,
            { authority: reference },
            { retry: true, signal: options.signal },
        );
        const data = this.#expect(
            ZarinpalInquiryDataSchema,
            'inquire',
            outcome,
            SUCCESS,
        );
        const status = INQUIRY_STATUSES[data.status.toUpperCase()];

        if (!status) {
            throw new GatewayResponseError(
                this.context('inquire'),
                `Unknown Zarinpal payment status ${data.status}`,
            );
        }

        return {
            gateway: this.name,
            reference,
            status,
            reason: data.status.toLowerCase().replaceAll('_', '-'),
            raw: data,
        };
    }

    protected buildPaymentUrl(reference: string): string {
        return `${this.#options.baseUrl}${ZARINPAL_PATHS.start}${reference}`;
    }

    protected readCallback(
        params: Record<string, unknown>,
    ): ZarinpalCallbackPayload {
        const callback = parseInput(
            ZarinpalCallbackSchema,
            params,
            'Zarinpal callback',
        );

        return {
            gateway: this.name,
            reference: this.parseReference(callback.authority),
            reportedSuccess: callback.status === 'OK',
            reportedStatus: callback.status,
        };
    }

    protected isValidReference(reference: string): boolean {
        return AUTHORITY.test(reference);
    }

    async #call(
        operation: GatewayOperation,
        path: string,
        body: Record<string, unknown>,
        settings: { retry: boolean; signal?: AbortSignal | undefined },
    ): Promise<ZarinpalOutcome> {
        const context = this.context(operation);
        const response = await this.http.send({
            context,
            url: `${this.#options.baseUrl}${path}`,
            body: { merchant_id: this.#options.merchantId, ...body },
            retry: settings.retry,
            signal: settings.signal,
        });

        return readEnvelope(response.body, context);
    }

    #expect<
        Schema extends z.ZodType<{
            code: number;
            message?: string | undefined;
        }>,
    >(
        schema: Schema,
        operation: GatewayOperation,
        outcome: ZarinpalOutcome,
        accepted: ReadonlySet<number>,
    ): z.output<Schema> {
        const context = this.context(operation);

        if (!outcome.ok) {
            throw new GatewayRejectedError(
                context,
                describeZarinpalCode(outcome.code, outcome.message),
            );
        }

        const data = parseResponse(schema, outcome.data, context);

        if (!accepted.has(data.code)) {
            throw new GatewayRejectedError(
                context,
                describeZarinpalCode(data.code, data.message),
            );
        }

        return data;
    }
}
