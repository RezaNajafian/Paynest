import type { Money } from '../money';
import { GatewayError, type GatewayErrorContext } from './gateway.error';

export interface ReviewDetails {
    readonly reference: string;
    readonly reason: string;
    readonly raw?: unknown;
}

export class PaymentReviewError extends GatewayError {
    override readonly name: string = 'PaymentReviewError';
    readonly reference: string;
    readonly reason: string;
    readonly raw: unknown;

    constructor(
        context: GatewayErrorContext,
        message: string,
        details: ReviewDetails,
    ) {
        super(context, `${message} (reference ${details.reference})`);
        this.reference = details.reference;
        this.reason = details.reason;
        this.raw = details.raw;
    }
}

export class AmountMismatchError extends PaymentReviewError {
    override readonly name: string = 'AmountMismatchError';
    readonly expected: Money;
    readonly actual: Money | undefined;

    constructor(
        context: GatewayErrorContext,
        details: {
            readonly reference: string;
            readonly expected: Money;
            readonly actual?: Money;
            readonly raw?: unknown;
        },
    ) {
        const actual = details.actual
            ? `${details.actual.amount} ${details.actual.currency}`
            : 'a different amount';
        super(
            context,
            `Expected ${details.expected.amount} ${details.expected.currency} but the gateway reported ${actual}`,
            {
                reference: details.reference,
                reason: 'amount-mismatch',
                raw: details.raw,
            },
        );
        this.expected = details.expected;
        this.actual = details.actual;
    }
}
