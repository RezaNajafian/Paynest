import { rial } from '../../core/money';

export const ZARINPAL = 'zarinpal';

export const ZARINPAL_URL = 'https://payment.zarinpal.com';
export const ZARINPAL_SANDBOX_URL = 'https://sandbox.zarinpal.com';

export const ZARINPAL_PATHS = {
    request: '/pg/v4/payment/request.json',
    verify: '/pg/v4/payment/verify.json',
    inquiry: '/pg/v4/payment/inquiry.json',
    reverse: '/pg/v4/payment/reverse.json',
    unverified: '/pg/v4/payment/unVerified.json',
    feeCalculation: '/pg/v4/payment/feeCalculation.json',
    start: '/pg/StartPay/',
} as const;

export const ZARINPAL_LIMITS = {
    minAmount: rial(1_000),
    maxAmount: rial(1_000_000_000),
} as const;

export const ZARINPAL_DESCRIPTION_MAX_LENGTH = 500;

export const ZARINPAL_SUCCESS = 100;
export const ZARINPAL_ALREADY_VERIFIED = 101;
export const ZARINPAL_AMOUNT_MISMATCH = -50;
export const ZARINPAL_PAYMENT_FAILED = -51;

export const ZARINPAL_GRAPHQL_URL = 'https://next.zarinpal.com/api/v4/graphql/';
