import type { CallbackPayload, PaymentRequest, VerifyInput } from './types';

export interface GatewayTypes {
    readonly request: PaymentRequest;
    readonly verify: VerifyInput;
    readonly callback: CallbackPayload;
    readonly session: unknown;
    readonly verification: unknown;
    readonly inquiry: unknown;
}
