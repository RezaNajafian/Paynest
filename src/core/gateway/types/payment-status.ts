export const PAYMENT_STATUSES = [
    'pending',
    'paid',
    'verified',
    'failed',
    'reversed',
    'refunding',
    'refunded',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
