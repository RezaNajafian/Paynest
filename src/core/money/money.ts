import { PaynestValidationError } from '../errors';
import { type Currency, isCurrency, RIALS_PER_TOMAN } from './currency';

export interface Money {
    readonly amount: number;
    readonly currency: Currency;
}

export function isMoney(value: unknown): value is Money {
    return (
        typeof value === 'object' &&
        value !== null &&
        'amount' in value &&
        'currency' in value &&
        isCurrency(value.currency) &&
        typeof value.amount === 'number' &&
        Number.isSafeInteger(value.amount) &&
        value.amount >= 0
    );
}

export function money(amount: number, currency: Currency): Money {
    const value = { amount, currency };
    assertMoney(value);
    return Object.freeze(value);
}

export function rial(amount: number): Money {
    return money(amount, 'IRR');
}

export function toman(amount: number): Money {
    return money(amount, 'IRT');
}

export function toRials(value: Money): number {
    assertMoney(value);
    const rials =
        value.currency === 'IRT'
            ? value.amount * RIALS_PER_TOMAN
            : value.amount;

    if (!Number.isSafeInteger(rials)) {
        throw new PaynestValidationError(
            `Amount ${formatMoney(value)} is too large to represent exactly in rials`,
        );
    }

    return rials;
}

export function isSameAmount(left: Money, right: Money): boolean {
    return toRials(left) === toRials(right);
}

export function formatMoney(value: Money): string {
    return `${value.amount} ${value.currency}`;
}

function assertMoney(value: unknown): asserts value is Money {
    if (!isMoney(value)) {
        throw new PaynestValidationError(
            'Expected a whole, non-negative amount in IRR (rial) or IRT (toman), such as rial(10000) or toman(1000)',
        );
    }
}
