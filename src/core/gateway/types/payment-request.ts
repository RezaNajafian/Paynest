import type { Money } from '../../money';

export interface PaymentRequest {
    readonly amount: Money;
    readonly callbackUrl: string;
    readonly description: string;
    readonly orderId?: string;
    readonly mobile?: string;
    readonly email?: string;
}

export interface CallOptions {
    readonly signal?: AbortSignal;
}

export interface PaymentSession<Raw = unknown> {
    readonly gateway: string;
    readonly reference: string;
    readonly paymentUrl: string;
    readonly amount: Money;
    readonly raw: Raw;
}
