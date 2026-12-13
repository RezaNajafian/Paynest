import type { ReverseResult } from '../../../core/gateway';
import type { CallbackPayload, PaymentRequest } from '../../../core/gateway';
import type { Money } from '../../../core/money';
import type { ZarinpalReverseData } from './schemas';

export interface ZarinpalCartItem {
    readonly name: string;
    readonly unitPrice: Money;
    readonly count: number;
}

export interface ZarinpalCart {
    readonly items: ReadonlyArray<ZarinpalCartItem>;
    readonly tax?: Money;
    readonly paymentFee?: Money;
    readonly shipping?: Money;
    readonly discount?: Money;
}

export interface ZarinpalPaymentRequest extends PaymentRequest {
    readonly cardNumber?: string;
    readonly referrerId?: string;
    readonly autoVerify?: boolean;
    readonly cart?: ZarinpalCart;
}

export interface ZarinpalCallbackPayload extends CallbackPayload {
    readonly reportedStatus: string;
}

export type ZarinpalFeePayer = 'merchant' | 'payer';

export type ZarinpalReverseResult = ReverseResult<ZarinpalReverseData>;

export interface ZarinpalUnverifiedPayment {
    readonly reference: string;
    readonly amount: Money;
    readonly callbackUrl?: string;
    readonly referer?: string;
    readonly date?: string;
}

export interface ZarinpalFeeQuote {
    readonly amount: Money;
    readonly fee: Money;
    readonly feePayer: ZarinpalFeePayer;
    readonly suggestedAmount?: Money;
    readonly raw: unknown;
}
