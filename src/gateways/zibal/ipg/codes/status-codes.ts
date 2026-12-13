import type { PaymentStatus } from '../../../../core/gateway';

export interface ZibalStatus {
    readonly status: PaymentStatus;
    readonly reason: string;
    readonly message: string;
    readonly messageFa: string;
}

export const ZIBAL_STATUSES: Readonly<Record<number, ZibalStatus>> = {
    [-1]: {
        status: 'pending',
        reason: 'awaiting-payment',
        message: 'Waiting for payment',
        messageFa: 'در انتظار پرداخت',
    },
    [-2]: {
        status: 'failed',
        reason: 'internal-error',
        message: 'Internal error',
        messageFa: 'خطای داخلی',
    },
    1: {
        status: 'verified',
        reason: 'paid-verified',
        message: 'Paid and verified',
        messageFa: 'پرداخت شده - تاییدشده',
    },
    2: {
        status: 'paid',
        reason: 'paid-unverified',
        message: 'Paid, not verified yet',
        messageFa: 'پرداخت شده - تاییدنشده',
    },
    3: {
        status: 'failed',
        reason: 'cancelled-by-payer',
        message: 'Cancelled by the payer',
        messageFa: 'لغوشده توسط کاربر',
    },
    4: {
        status: 'failed',
        reason: 'invalid-card-number',
        message: 'Invalid card number',
        messageFa: 'شماره کارت نامعتبر می‌باشد.',
    },
    5: {
        status: 'failed',
        reason: 'insufficient-balance',
        message: 'Insufficient account balance',
        messageFa: 'موجودی حساب کافی نمی‌باشد.',
    },
    6: {
        status: 'failed',
        reason: 'wrong-password',
        message: 'Wrong card password',
        messageFa: 'رمز واردشده اشتباه می‌باشد.',
    },
    7: {
        status: 'failed',
        reason: 'too-many-requests',
        message: 'Too many requests',
        messageFa: 'تعداد درخواست‌ها بیش از حد مجاز می‌باشد.',
    },
    8: {
        status: 'failed',
        reason: 'daily-count-limit',
        message: 'Daily online payment count limit reached',
        messageFa: 'تعداد پرداخت اینترنتی روزانه بیش از حد مجاز می‌باشد.',
    },
    9: {
        status: 'failed',
        reason: 'daily-amount-limit',
        message: 'Daily online payment amount limit reached',
        messageFa: 'مبلغ پرداخت اینترنتی روزانه بیش از حد مجاز می‌باشد.',
    },
    10: {
        status: 'failed',
        reason: 'invalid-card-issuer',
        message: 'Invalid card issuer',
        messageFa: 'صادرکننده‌ی کارت نامعتبر می‌باشد.',
    },
    11: {
        status: 'failed',
        reason: 'switch-error',
        message: 'Switch error',
        messageFa: 'خطای سوییچ',
    },
    12: {
        status: 'failed',
        reason: 'card-unavailable',
        message: 'Card is not reachable',
        messageFa: 'کارت قابل دسترسی نمی‌باشد.',
    },
    15: {
        status: 'refunded',
        reason: 'refunded',
        message: 'Refunded',
        messageFa: 'تراکنش استرداد شده',
    },
    16: {
        status: 'refunding',
        reason: 'refunding',
        message: 'Refund in progress',
        messageFa: 'تراکنش در حال استرداد',
    },
    18: {
        status: 'reversed',
        reason: 'reversed',
        message: 'Reversed',
        messageFa: 'تراکنش ریورس شده',
    },
    21: {
        status: 'failed',
        reason: 'invalid-merchant',
        message: 'Invalid merchant',
        messageFa: 'پذیرنده نامعتبر است',
    },
};

export function describeZibalStatus(code: number): ZibalStatus | undefined {
    return ZIBAL_STATUSES[code];
}
