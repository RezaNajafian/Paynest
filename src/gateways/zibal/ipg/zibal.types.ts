import type {
    CallbackPayload,
    PaymentRequest,
    VerifyInput,
} from '../../../core/gateway';
import type { Money } from '../../../core/money';

export const ZibalFeeMode = {
    FromTransaction: 0,
    FromWallet: 1,
} as const;

export type ZibalFeeMode = (typeof ZibalFeeMode)[keyof typeof ZibalFeeMode];

export const ZibalPercentMode = {
    FixedAmount: 0,
    Percentage: 1,
} as const;

export type ZibalPercentMode =
    (typeof ZibalPercentMode)[keyof typeof ZibalPercentMode];

export type ZibalBeneficiary =
    | { readonly bankAccount: string; readonly subMerchantId?: never }
    | { readonly subMerchantId: string; readonly bankAccount?: never };

export type ZibalMultiplexingInfo = ZibalBeneficiary & {
    readonly share: Money | number;
    readonly wagePayer?: boolean;
};

export interface ZibalPaymentRequest extends PaymentRequest {
    readonly lazy?: boolean;
    readonly nationalCode?: string;
    readonly allowedCards?: ReadonlyArray<string>;
    readonly checkMobileWithCard?: boolean;
    readonly feeMode?: ZibalFeeMode;
    readonly percentMode?: ZibalPercentMode;
    readonly multiplexingInfos?: ReadonlyArray<ZibalMultiplexingInfo>;
}

export interface ZibalVerifyInput extends VerifyInput {
    readonly lazy?: boolean;
}

export interface ZibalCallbackPayload extends CallbackPayload {
    readonly reportedStatus?: number;
    readonly cardNumber?: string;
    readonly hashedCardNumber?: string;
}
