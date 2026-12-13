import type { GatewayRejection } from '../../../../core/errors';

interface ResultCode {
    readonly reason: string;
    readonly message: string;
}

const MERCHANT_CODES: Readonly<Record<number, ResultCode>> = {
    102: { reason: 'merchant-not-found', message: 'Merchant not found' },
    103: {
        reason: 'merchant-inactive',
        message: 'Merchant is inactive or its gateway contract is unsigned',
    },
    104: { reason: 'merchant-invalid', message: 'Merchant is invalid' },
    115: {
        reason: 'ip-not-registered',
        message: 'This server IP is not registered in the Zibal panel',
    },
};

export const ZIBAL_REQUEST_RESULTS: Readonly<Record<number, ResultCode>> = {
    ...MERCHANT_CODES,
    105: {
        reason: 'amount-too-small',
        message: 'Amount must be at least 1,000 rials',
    },
    106: {
        reason: 'invalid-callback-url',
        message:
            'Callback URL is invalid or not related to the registered website',
    },
    107: { reason: 'invalid-percent-mode', message: 'percentMode is invalid' },
    108: {
        reason: 'invalid-beneficiary',
        message: 'A multiplexing beneficiary is invalid',
    },
    109: {
        reason: 'inactive-beneficiary',
        message: 'A multiplexing beneficiary is inactive',
    },
    110: {
        reason: 'missing-wage-payer',
        message:
            'feeMode 0 needs a wagePayer item or a "self" beneficiary in multiplexingInfos',
    },
    111: {
        reason: 'multiplexing-sum-mismatch',
        message: 'Amount does not equal the sum of multiplexing shares',
    },
    112: {
        reason: 'insufficient-fee-wallet',
        message: 'The fee wallet balance is too low',
    },
    113: {
        reason: 'amount-too-large',
        message: 'Amount exceeds the gateway ceiling',
    },
    114: {
        reason: 'invalid-national-code',
        message: 'National code is invalid',
    },
    116: { reason: 'invalid-fee-mode', message: 'feeMode is invalid' },
    117: {
        reason: 'callback-url-too-long',
        message: 'Callback URL is longer than 5,000 characters',
    },
    118: {
        reason: 'invalid-multiplexing',
        message: 'Each multiplexing item needs bankAccount or subMerchantId',
    },
    140: { reason: 'missing-callback-url', message: 'Callback URL is missing' },
    141: {
        reason: 'wage-payer-share-too-small',
        message: 'The fee payer share is smaller than the fee',
    },
};

export const ZIBAL_VERIFY_RESULTS: Readonly<Record<number, ResultCode>> = {
    ...MERCHANT_CODES,
    [-1]: {
        reason: 'verification-in-progress',
        message: 'Another request is processing this transaction',
    },
    201: { reason: 'already-verified', message: 'Already verified' },
    202: {
        reason: 'not-paid',
        message: 'The order was not paid or the payment failed',
    },
    203: { reason: 'invalid-track-id', message: 'trackId is invalid' },
};

export const ZIBAL_INQUIRY_RESULTS: Readonly<Record<number, ResultCode>> = {
    ...MERCHANT_CODES,
    203: { reason: 'invalid-track-id', message: 'trackId is invalid' },
};

export function describeZibalResult(
    catalog: Readonly<Record<number, ResultCode>>,
    code: number,
    fallbackMessage?: string,
): GatewayRejection {
    const known = catalog[code];

    return {
        code,
        reason: known?.reason ?? 'unknown',
        message: known?.message ?? fallbackMessage ?? 'Unknown result code',
    };
}
