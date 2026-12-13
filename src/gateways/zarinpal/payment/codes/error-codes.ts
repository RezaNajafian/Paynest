import type { GatewayRejection } from '../../../../core/errors';

interface ErrorCode {
    readonly reason: string;
    readonly message: string;
}

export const ZARINPAL_ERRORS: Readonly<Record<number, ErrorCode>> = {
    [-9]: { reason: 'validation-error', message: 'Validation error' },
    [-10]: {
        reason: 'terminal-invalid',
        message: 'merchant_id or server IP is not valid',
    },
    [-11]: { reason: 'terminal-inactive', message: 'Terminal is not active' },
    [-12]: {
        reason: 'too-many-attempts',
        message: 'Too many attempts, try again later',
    },
    [-13]: {
        reason: 'terminal-limit-reached',
        message: 'Terminal transaction limit reached',
    },
    [-14]: {
        reason: 'callback-domain-mismatch',
        message: 'Callback URL domain does not match the registered terminal',
    },
    [-15]: { reason: 'terminal-suspended', message: 'Terminal is suspended' },
    [-16]: {
        reason: 'terminal-level-too-low',
        message: 'Terminal owner level is below silver',
    },
    [-17]: {
        reason: 'terminal-level-blue',
        message: 'Terminal owner is limited at the blue level',
    },
    [-18]: {
        reason: 'referrer-domain-mismatch',
        message: 'Referrer does not match the registered domain',
    },
    [-19]: {
        reason: 'terminal-banned',
        message: 'This terminal cannot create transactions',
    },
    [-40]: { reason: 'invalid-expire-in', message: 'expire_in is not valid' },
    [-41]: {
        reason: 'amount-too-large',
        message: 'Maximum amount is 100,000,000 tomans',
    },
    [-50]: {
        reason: 'amount-mismatch',
        message: 'Paid amount differs from the amount sent to verify',
    },
    [-51]: { reason: 'payment-failed', message: 'Payment was not successful' },
    [-52]: {
        reason: 'unexpected-error',
        message: 'Unexpected error, contact Zarinpal support',
    },
    [-53]: {
        reason: 'foreign-session',
        message: 'This payment belongs to another merchant',
    },
    [-54]: { reason: 'invalid-authority', message: 'Authority is invalid' },
    [-55]: {
        reason: 'transaction-not-found',
        message: 'Transaction was not found',
    },
    [-60]: {
        reason: 'reverse-not-possible',
        message: 'The bank cannot reverse this session',
    },
    [-61]: {
        reason: 'not-reversible',
        message: 'Session is not successful or was already reversed',
    },
    [-62]: {
        reason: 'terminal-ip-not-set',
        message: 'Set the terminal server IP to reverse payments',
    },
    [-63]: {
        reason: 'reverse-window-expired',
        message: 'The 30-minute reverse window has passed',
    },
    429: {
        reason: 'invalid-referrer-id',
        message: 'referrer_id format is not valid',
    },
};

export function describeZarinpalCode(
    code: number,
    fallbackMessage?: string,
): GatewayRejection {
    const known = ZARINPAL_ERRORS[code];

    return {
        code,
        reason: known?.reason ?? 'unknown',
        message: known?.message ?? fallbackMessage ?? 'Unknown error code',
    };
}
