import { rial } from '../../core/money';

export const ZIBAL = 'zibal';

export const ZIBAL_GATEWAY_URL = 'https://gateway.zibal.ir';
export const ZIBAL_API_URL = 'https://api.zibal.ir';
export const ZIBAL_TEST_MERCHANT = 'zibal';

export const ZIBAL_PATHS = {
    request: '/v1/request',
    lazyRequest: '/request/lazy',
    verify: '/v1/verify',
    lazyVerify: '/verify',
    inquiry: '/v1/inquiry',
    start: '/start/',
    refund: '/v1/account/refund',
} as const;

export const ZIBAL_LIMITS = {
    minAmount: rial(1_000),
    maxAmount: rial(4_000_000_000),
} as const;

export const ZIBAL_CALLBACK_URL_MAX_LENGTH = 5_000;

export const ZIBAL_SUCCESS = 100;
export const ZIBAL_ALREADY_VERIFIED = 201;
export const ZIBAL_NOT_PAID = 202;
export const ZIBAL_LAZY_BUSY = -1;
export const ZIBAL_PLATFORM_SUCCESS = 1;
