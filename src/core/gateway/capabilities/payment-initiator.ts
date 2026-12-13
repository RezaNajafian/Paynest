import type { CallOptions, PaymentRequest, PaymentSession } from '../types';

export interface PaymentInitiator<
    Request extends PaymentRequest = PaymentRequest,
    Raw = unknown,
> {
    request(
        input: Request,
        options?: CallOptions,
    ): Promise<PaymentSession<Raw>>;
    paymentUrl(reference: string): string;
}
