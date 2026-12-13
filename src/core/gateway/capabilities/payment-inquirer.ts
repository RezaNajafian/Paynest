import type { CallOptions, InquiryResult } from '../types';

export interface PaymentInquirer<Raw = unknown> {
    inquire(
        reference: string,
        options?: CallOptions,
    ): Promise<InquiryResult<Raw>>;
}
