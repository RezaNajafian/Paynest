import { describe, expect, test } from 'bun:test';

import {
    isCardNumber,
    isIranianIban,
    isIranianMobile,
    isNationalCode,
} from '../../src';
import { SAMPLES } from '../helpers/mock-fetch';

describe('validators', () => {
    test('card numbers need 16 digits and a valid Luhn checksum', () => {
        expect(isCardNumber(SAMPLES.cardNumber)).toBe(true);
        expect(isCardNumber('6037991199500591')).toBe(false);
        expect(isCardNumber('603799119950059')).toBe(false);
    });

    test('IBANs need the IR prefix and a valid mod-97 checksum', () => {
        expect(isIranianIban(SAMPLES.iban)).toBe(true);
        expect(isIranianIban('IR480560004120002717448001')).toBe(false);
        expect(isIranianIban('DE470560004120002717448001')).toBe(false);
    });

    test('national codes need a valid check digit', () => {
        expect(isNationalCode(SAMPLES.nationalCode)).toBe(true);
        expect(isNationalCode('0499370898')).toBe(false);
        expect(isNationalCode('1111111111')).toBe(false);
    });

    test('mobiles use the 09 format', () => {
        expect(isIranianMobile(SAMPLES.mobile)).toBe(true);
        expect(isIranianMobile('+989123456789')).toBe(false);
    });
});
