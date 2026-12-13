import { describe, expect, test } from 'bun:test';

import {
    AmountMismatchError,
    canRefund,
    canReverse,
    GatewayRejectedError,
    PaynestValidationError,
    rial,
    toman,
} from '../../src';
import { ZarinpalGateway } from '../../src/gateways/zarinpal';
import {
    mockFetch,
    type MockReply,
    SAMPLES,
    rejectionOf,
} from '../helpers/mock-fetch';

function gateway(...replies: MockReply[]) {
    const mock = mockFetch(...replies);
    const zarinpal = new ZarinpalGateway({
        merchantId: SAMPLES.zarinpalMerchant,
        fetch: mock.fetch,
        retryDelay: 1,
    });

    return { zarinpal, calls: mock.calls };
}

const ok = (data: Record<string, unknown>) => ({ json: { data, errors: [] } });
const fail = (code: number) => ({
    status: 400,
    json: { data: [], errors: { code, message: 'nope', validations: [] } },
});

describe('ZarinpalGateway', () => {
    test('validates the merchant id', () => {
        expect(() => new ZarinpalGateway({ merchantId: 'not-a-uuid' })).toThrow(
            PaynestValidationError,
        );
    });

    test('requests in rials with metadata and a cart', async () => {
        const { zarinpal, calls } = gateway(
            ok({
                code: 100,
                authority: SAMPLES.authority,
                fee_type: 'Merchant',
                fee: 100,
            }),
        );
        const session = await zarinpal.request({
            amount: toman(1_100),
            callbackUrl: 'https://shop.example/back',
            description: 'Order',
            mobile: SAMPLES.mobile,
            cardNumber: SAMPLES.cardNumber,
            cart: {
                items: [{ name: 'Mug', unitPrice: rial(5_500), count: 2 }],
            },
        });

        expect(calls[0]?.url).toBe(
            'https://payment.zarinpal.com/pg/v4/payment/request.json',
        );
        expect(calls[0]?.body).toMatchObject({
            amount: 11_000,
            currency: 'IRR',
            metadata: { mobile: SAMPLES.mobile, card_pan: SAMPLES.cardNumber },
        });
        expect(session.paymentUrl).toBe(
            `https://payment.zarinpal.com/pg/StartPay/${SAMPLES.authority}`,
        );
    });

    test('verifies, including payments verified before', async () => {
        const first = await gateway(
            ok({ code: 100, ref_id: 201, card_pan: '502229******5995' }),
        ).zarinpal.verify({
            reference: SAMPLES.authority,
            amount: rial(11_000),
        });
        const again = await gateway(
            ok({ code: 101, ref_id: 201 }),
        ).zarinpal.verify({
            reference: SAMPLES.authority,
            amount: rial(11_000),
        });

        expect(first.status).toBe('verified');
        expect(again).toMatchObject({
            status: 'verified',
            alreadyVerified: true,
        });
    });

    test('turns code -50 into an amount mismatch and -51 into a failure', async () => {
        expect(
            await rejectionOf(
                gateway(fail(-50)).zarinpal.verify({
                    reference: SAMPLES.authority,
                    amount: rial(11_000),
                }),
            ),
        ).toBeInstanceOf(AmountMismatchError);

        const failed = await gateway(fail(-51)).zarinpal.verify({
            reference: SAMPLES.authority,
            amount: rial(11_000),
        });
        expect(failed.status).toBe('failed');
    });

    test('maps other error codes to rejections', async () => {
        const error = await rejectionOf(
            gateway(fail(-9)).zarinpal.verify({
                reference: SAMPLES.authority,
                amount: rial(11_000),
            }),
        );

        expect(error).toBeInstanceOf(GatewayRejectedError);
    });

    test('maps inquiry states', async () => {
        const inquiry = await gateway(
            ok({ code: 100, status: 'IN_BANK' }),
        ).zarinpal.inquire(SAMPLES.authority);

        expect(inquiry.status).toBe('pending');
    });

    test('reverses and exposes the capability', async () => {
        const { zarinpal } = gateway(ok({ code: 100, message: 'Reversed' }));

        expect(canReverse(zarinpal)).toBe(true);
        expect(canRefund(zarinpal)).toBe(false);
        expect(await zarinpal.reverse(SAMPLES.authority)).toMatchObject({
            reversed: true,
        });
    });

    test('lists unverified payments and quotes fees in rials', async () => {
        const list = await gateway(
            ok({
                code: 100,
                authorities: [{ authority: SAMPLES.authority, amount: 50_000 }],
            }),
        ).zarinpal.unverified();
        const fee = await gateway(
            ok({
                code: 100,
                amount: 50_000,
                fee: 500,
                fee_type: 'Payer',
                suggested_amount: 50_500,
            }),
        ).zarinpal.calculateFee(rial(50_000));

        expect(list[0]?.amount).toEqual(rial(50_000));
        expect(fee).toMatchObject({ fee: rial(500), feePayer: 'payer' });
    });

    test('reads both callback casings', () => {
        const { zarinpal } = gateway();

        expect(
            zarinpal.parseCallback(`Authority=${SAMPLES.authority}&Status=OK`),
        ).toMatchObject({
            reference: SAMPLES.authority,
            reportedSuccess: true,
        });
        expect(
            zarinpal.parseCallback({
                authority: SAMPLES.authority,
                status: 'NOK',
            }).reportedSuccess,
        ).toBe(false);
    });

    test('uses the sandbox host', () => {
        const sandbox = new ZarinpalGateway({
            merchantId: SAMPLES.zarinpalMerchant,
            sandbox: true,
        });

        expect(sandbox.paymentUrl(SAMPLES.authority)).toStartWith(
            'https://sandbox.zarinpal.com/pg/StartPay/',
        );
    });
});
