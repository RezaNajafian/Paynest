import { describe, expect, test } from 'bun:test';

import {
    isSameAmount,
    PaynestValidationError,
    rial,
    toman,
    toRials,
} from '../../src';

describe('money', () => {
    test('converts tomans to rials exactly once', () => {
        expect(toRials(toman(1_500))).toBe(15_000);
        expect(toRials(rial(15_000))).toBe(15_000);
        expect(isSameAmount(toman(1_500), rial(15_000))).toBe(true);
    });

    test('freezes created amounts', () => {
        expect(Object.isFrozen(rial(1_000))).toBe(true);
    });

    test.each([-1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
        'rejects %p',
        (amount) => {
            expect(() => rial(amount)).toThrow(PaynestValidationError);
        },
    );

    test('rejects unknown currencies and overflowing conversions', () => {
        expect(() =>
            toRials(JSON.parse('{"amount":1,"currency":"USD"}')),
        ).toThrow(PaynestValidationError);
        expect(() => toRials(toman(Number.MAX_SAFE_INTEGER))).toThrow(
            /too large/,
        );
    });
});
