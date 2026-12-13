import type { CallOptions, VerifyInput, VerifyResult } from '../types';

export interface PaymentVerifier<
    Input extends VerifyInput = VerifyInput,
    Raw = unknown,
> {
    verify(input: Input, options?: CallOptions): Promise<VerifyResult<Raw>>;
}
