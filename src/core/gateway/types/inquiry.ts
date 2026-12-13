import type { Money } from '../../money';
import type { PaymentStatus } from './payment-status';

export interface InquiryResult<Raw = unknown> {
    readonly gateway: string;
    readonly reference: string;
    readonly status: PaymentStatus;
    readonly reason?: string;
    readonly code?: number;
    readonly amount?: Money;
    readonly referenceNumber?: string;
    readonly cardNumber?: string;
    readonly paidAt?: string;
    readonly verifiedAt?: string;
    readonly raw: Raw;
}
