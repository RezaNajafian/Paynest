import type { GatewayRejection } from '../../../core/errors';

const RESULTS: Readonly<
    Record<number, readonly [reason: string, message: string]>
> = {
    2: ['missing-access-token', 'The access token was not sent'],
    3: ['invalid-access-token', 'The access token is not valid'],
    4: ['access-denied', 'This token has no access to the service'],
    5: ['invalid-callback-url', 'callbackUrl is invalid'],
    6: ['invalid-input', 'An input value is invalid'],
    7: ['ip-not-allowed', 'This server IP is not allowed'],
    8: ['access-token-disabled', 'The access token is disabled'],
    9: ['amount-too-small', 'Amount must be at least 10,000 rials'],
    14: ['checkout-not-found', 'Checkout not found'],
    21: ['invalid-iban', 'The IBAN is invalid'],
    29: [
        'insufficient-wage-wallet',
        'The wage wallet balance is not enough for this operation',
    ],
    44: ['iban-not-found', 'No IBAN matches the given input'],
    45: ['inquiry-unavailable', 'Inquiry providers are unavailable'],
    48: [
        'amount-over-limit',
        'Amount exceeds the per-transaction limit and split is false',
    ],
};

export function describeZibalApiResult(
    code: number,
    message: string | undefined,
): GatewayRejection {
    const known = RESULTS[code];

    return {
        code,
        reason: known?.[0] ?? 'rejected',
        message: message ?? known?.[1] ?? `Zibal answered with result ${code}`,
    };
}
