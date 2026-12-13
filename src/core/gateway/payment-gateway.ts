import {
    AmountMismatchError,
    type GatewayErrorContext,
    type GatewayOperation,
    PaynestValidationError,
} from '../errors';
import { HttpClient, type HttpOptions } from '../http';
import { formatMoney, type Money, rial, toRials } from '../money';
import { fields, parseInput } from '../schema';
import { readCallbackInput } from './callback-input';
import type {
    CallbackReader,
    PaymentInitiator,
    PaymentInquirer,
    PaymentVerifier,
} from './capabilities';
import type { GatewayTypes } from './gateway-types';
import type {
    CallbackInput,
    CallOptions,
    InquiryResult,
    PaymentSession,
    VerifyResult,
} from './types';

export interface GatewayLimits {
    readonly minAmount: Money;
    readonly maxAmount: Money;
}

export abstract class PaymentGateway<Types extends GatewayTypes = GatewayTypes>
    implements
        PaymentInitiator<Types['request'], Types['session']>,
        PaymentVerifier<Types['verify'], Types['verification']>,
        PaymentInquirer<Types['inquiry']>,
        CallbackReader<Types['callback']>
{
    abstract readonly name: string;
    abstract readonly limits: GatewayLimits;

    protected readonly http: HttpClient;

    protected constructor(http?: HttpOptions) {
        this.http = new HttpClient(http);
    }

    async request(
        input: Types['request'],
        options: CallOptions = {},
    ): Promise<PaymentSession<Types['session']>> {
        const rials = this.checkAmount(input.amount);
        return this.createPayment(input, rials, options);
    }

    async verify(
        input: Types['verify'],
        options: CallOptions = {},
    ): Promise<VerifyResult<Types['verification']>> {
        const reference = this.parseReference(input?.reference);
        const expected = toRials(
            parseInput(fields.PositiveAmount, input.amount, 'verify amount'),
        );
        const result = await this.verifyPayment(
            { ...input, reference },
            expected,
            options,
        );

        if (
            result.status === 'verified' &&
            toRials(result.amount) !== expected
        ) {
            throw new AmountMismatchError(this.context('verify'), {
                reference,
                expected: rial(expected),
                actual: result.amount,
                raw: result.raw,
            });
        }

        return result;
    }

    async inquire(
        reference: string,
        options: CallOptions = {},
    ): Promise<InquiryResult<Types['inquiry']>> {
        return this.inquirePayment(this.parseReference(reference), options);
    }

    paymentUrl(reference: string): string {
        return this.buildPaymentUrl(this.parseReference(reference));
    }

    parseCallback(input: CallbackInput): Types['callback'] {
        return this.readCallback(readCallbackInput(input));
    }

    protected abstract createPayment(
        input: Types['request'],
        rials: number,
        options: CallOptions,
    ): Promise<PaymentSession<Types['session']>>;

    protected abstract verifyPayment(
        input: Types['verify'],
        expectedRials: number,
        options: CallOptions,
    ): Promise<VerifyResult<Types['verification']>>;

    protected abstract inquirePayment(
        reference: string,
        options: CallOptions,
    ): Promise<InquiryResult<Types['inquiry']>>;

    protected abstract buildPaymentUrl(reference: string): string;

    protected abstract readCallback(
        params: Record<string, unknown>,
    ): Types['callback'];

    protected abstract isValidReference(reference: string): boolean;

    protected parseReference(reference: unknown): string {
        const value =
            typeof reference === 'number' && Number.isSafeInteger(reference)
                ? String(reference)
                : reference;

        if (typeof value !== 'string' || !this.isValidReference(value)) {
            throw new PaynestValidationError(
                `Invalid ${this.name} payment reference`,
            );
        }

        return value;
    }

    protected checkAmount(amount: Money): number {
        const rials = toRials(
            parseInput(fields.PositiveAmount, amount, `${this.name} amount`),
        );
        const min = toRials(this.limits.minAmount);
        const max = toRials(this.limits.maxAmount);

        if (rials < min || rials > max) {
            throw new PaynestValidationError(
                `${this.name} accepts ${formatMoney(this.limits.minAmount)} to ${formatMoney(this.limits.maxAmount)}, got ${formatMoney(amount)}`,
            );
        }

        return rials;
    }

    protected context(operation: GatewayOperation): GatewayErrorContext {
        return { gateway: this.name, operation };
    }
}
