import type { CallOptions } from '../types';

export interface ReverseResult<Raw = unknown> {
    readonly gateway: string;
    readonly reference: string;
    readonly reversed: true;
    readonly raw: Raw;
}

export interface PaymentReverser {
    reverse(reference: string, options?: CallOptions): Promise<ReverseResult>;
}

export function canReverse<Gateway extends object>(
    gateway: Gateway,
): gateway is Gateway & PaymentReverser {
    return typeof (gateway as Partial<PaymentReverser>).reverse === 'function';
}
