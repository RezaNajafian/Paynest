export const CURRENCIES = ['IRR', 'IRT'] as const;

export type Currency = (typeof CURRENCIES)[number];

export const RIALS_PER_TOMAN = 10;

export function isCurrency(value: unknown): value is Currency {
    return CURRENCIES.some((currency) => currency === value);
}
