import type { Money } from '../../money';
import type { CallOptions } from '../types';

export interface RefundInput {
    readonly reference: string;
    readonly amount?: Money;
    readonly description?: string;
}

export interface RefundResult<Raw = unknown> {
    readonly gateway: string;
    readonly reference: string;
    readonly reversed: boolean;
    readonly raw: Raw;
}

export interface PaymentRefunder<Input extends RefundInput = RefundInput> {
    refund(input: Input, options?: CallOptions): Promise<RefundResult>;
}

export function canRefund<Gateway extends object>(
    gateway: Gateway,
): gateway is Gateway & PaymentRefunder {
    return typeof (gateway as Partial<PaymentRefunder>).refund === 'function';
}
