import { describe, expect, test } from 'bun:test';

import manifest from '../../package.json';
import {
    createPaynest,
    PaynestValidationError,
    UnknownGatewayError,
    VERSION,
} from '../../src';
import { ZarinpalGateway } from '../../src/gateways/zarinpal';
import { ZibalGateway } from '../../src/gateways/zibal';
import { SAMPLES } from '../helpers/mock-fetch';

describe('Paynest', () => {
    const zibal = new ZibalGateway({ sandbox: true });
    const zarinpal = new ZarinpalGateway({
        merchantId: SAMPLES.zarinpalMerchant,
        sandbox: true,
    });

    test('keeps each registered gateway under its own name', () => {
        const paynest = createPaynest({ zibal, shop: zarinpal });

        expect(paynest.get('zibal')).toBe(zibal);
        expect(paynest.resolve('shop')).toBe(zarinpal);
        expect(paynest.names).toEqual(['zibal', 'shop']);
        expect(paynest.has('zibal')).toBe(true);
    });

    test('rejects unknown, empty and invalid registrations', () => {
        const paynest = createPaynest({ zibal });

        expect(() => paynest.resolve('stripe')).toThrow(UnknownGatewayError);
        expect(() => createPaynest({})).toThrow(PaynestValidationError);
        expect(() => createPaynest({ '1x': zibal })).toThrow(
            PaynestValidationError,
        );
        expect(() => createPaynest({ fake: JSON.parse('{}') })).toThrow(
            PaynestValidationError,
        );
    });

    test('reports the package version', () => {
        expect(VERSION).toBe(manifest.version);
    });
});
