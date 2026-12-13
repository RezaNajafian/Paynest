import type { Money } from '../../money';

export interface VerifyInput {
    readonly reference: string;
    readonly amount: Money;
}

interface VerificationBase<Raw> {
    readonly gateway: string;
    readonly reference: string;
    readonly raw: Raw;
}

export interface VerifiedPayment<Raw = unknown> extends VerificationBase<Raw> {
    readonly status: 'verified';
    readonly alreadyVerified: boolean;
    readonly amount: Money;
    readonly referenceNumber?: string;
    readonly cardNumber?: string;
    readonly cardHash?: string;
    readonly paidAt?: string;
    readonly fee?: Money;
}

export interface UnsuccessfulVerification<
    Raw = unknown,
> extends VerificationBase<Raw> {
    readonly status: 'failed' | 'pending';
    readonly reason: string;
    readonly code?: number;
}

export type VerifyResult<Raw = unknown> =
    | VerifiedPayment<Raw>
    | UnsuccessfulVerification<Raw>;
