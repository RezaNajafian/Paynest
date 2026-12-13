import { describe, expect, test } from 'bun:test';

import {
    AmountMismatchError,
    GatewayRejectedError,
    GatewayResponseError,
    PaynestValidationError,
    PaymentReviewError,
    rial,
    toman,
} from '../../src';
import { ZibalGateway, ZibalPercentMode } from '../../src/gateways/zibal';
import {
    mockFetch,
    type MockReply,
    SAMPLES,
    rejectionOf,
} from '../helpers/mock-fetch';

function gateway(...replies: MockReply[]) {
    const mock = mockFetch(...replies);
    const zibal = new ZibalGateway({
        merchant: 'merchant-key',
        accessToken: 'secret-token',
        fetch: mock.fetch,
        retryDelay: 1,
    });

    return { zibal, calls: mock.calls };
}

const request = {
    amount: toman(15_000),
    callbackUrl: 'https://shop.example/callback',
    description: 'Order 42',
};

describe('ZibalGateway options', () => {
    test('requires sandbox for the test merchant', () => {
        expect(() => new ZibalGateway({ merchant: 'zibal' })).toThrow(
            PaynestValidationError,
        );
        expect(new ZibalGateway({ sandbox: true }).sandbox).toBe(true);
        expect(() => new ZibalGateway({})).toThrow(PaynestValidationError);
    });
});

describe('ZibalGateway.request', () => {
    test('sends rials and returns the start URL', async () => {
        const { zibal, calls } = gateway({
            json: { result: 100, trackId: 3_714_061_657 },
        });
        const session = await zibal.request({ ...request, orderId: 'A-1' });

        expect(calls[0]?.url).toBe('https://gateway.zibal.ir/v1/request');
        expect(calls[0]?.body).toMatchObject({
            merchant: 'merchant-key',
            amount: 150_000,
            orderId: 'A-1',
        });
        expect(session.reference).toBe('3714061657');
        expect(session.paymentUrl).toBe(
            'https://gateway.zibal.ir/start/3714061657',
        );
        expect(session.amount).toEqual(rial(150_000));
    });

    test('never retries a payment request', async () => {
        const { zibal, calls } = gateway(new Error('reset'));

        expect(await rejectionOf(zibal.request(request))).toBeInstanceOf(Error);
        expect(calls).toHaveLength(1);
    });

    test('maps rejections to codes', async () => {
        const { zibal } = gateway({ json: { result: 105 } });
        const error = await rejectionOf(zibal.request(request));

        expect(error).toBeInstanceOf(GatewayRejectedError);
        expect(error).toMatchObject({ reason: 'amount-too-small' });
    });

    test('rejects amounts outside the gateway limits before calling', async () => {
        const { zibal, calls } = gateway();

        expect(
            await rejectionOf(zibal.request({ ...request, amount: rial(999) })),
        ).toBeInstanceOf(PaynestValidationError);
        expect(calls).toHaveLength(0);
    });

    test('converts split shares and checks their sum', async () => {
        const { zibal, calls } = gateway({ json: { result: 100, trackId: 1 } });

        await zibal.request({
            ...request,
            percentMode: ZibalPercentMode.Percentage,
            multiplexingInfos: [
                { bankAccount: SAMPLES.iban, share: 60 },
                { subMerchantId: 'sub-1', share: 40, wagePayer: true },
            ],
        });

        expect(calls[0]?.body).toMatchObject({
            percentMode: 1,
            multiplexingInfos: [
                { bankAccount: SAMPLES.iban, amount: 60 },
                { subMerchantId: 'sub-1', amount: 40, wagePayer: true },
            ],
        });

        expect(
            (
                await rejectionOf(
                    zibal.request({
                        ...request,
                        multiplexingInfos: [
                            { bankAccount: SAMPLES.iban, share: rial(100_000) },
                        ],
                    }),
                )
            ).message,
        ).toMatch(/Shares add up to 100000 rials, expected 150000/);
    });
});

describe('ZibalGateway.verify', () => {
    const paid = {
        result: 100,
        status: 1,
        amount: 150_000,
        refNumber: 777,
        cardNumber: '603799******0590',
        paidAt: '2026-01-01T10:00:00',
    };

    test('verifies a paid amount', async () => {
        const { zibal } = gateway({ json: paid });
        const result = await zibal.verify({
            reference: '1',
            amount: toman(15_000),
        });

        expect(result.status).toBe('verified');
    });

    test('throws when the paid amount differs', async () => {
        const { zibal } = gateway({ json: { ...paid, amount: 1_000 } });

        expect(
            await rejectionOf(
                zibal.verify({ reference: '1', amount: toman(15_000) }),
            ),
        ).toBeInstanceOf(AmountMismatchError);
    });

    test('confirms already verified payments through inquiry', async () => {
        const { zibal, calls } = gateway(
            { json: { result: 201 } },
            { json: { ...paid, status: 1 } },
        );
        const result = await zibal.verify({
            reference: '1',
            amount: toman(15_000),
        });

        expect(result.status).toBe('verified');
        expect(calls[1]?.url).toEndWith('/v1/inquiry');
    });

    test('flags an already verified payment that inquiry calls unpaid', async () => {
        const { zibal } = gateway(
            { json: { result: 201 } },
            { json: { result: 100, status: -1, amount: 150_000 } },
        );

        expect(
            await rejectionOf(
                zibal.verify({ reference: '1', amount: toman(15_000) }),
            ),
        ).toBeInstanceOf(PaymentReviewError);
    });

    test('reports unpaid and in-progress payments', async () => {
        const unpaid = await gateway({
            json: { result: 202, status: 3 },
        }).zibal.verify({ reference: '1', amount: toman(15_000) });
        const busy = await gateway({ json: { result: -1 } }).zibal.verify({
            reference: '1',
            amount: toman(15_000),
            lazy: true,
        });

        expect(unpaid.status).toBe('failed');
        expect(busy.status).toBe('pending');
    });

    test('rejects malformed responses and references', async () => {
        expect(
            await rejectionOf(
                gateway({ json: { nope: true } }).zibal.verify({
                    reference: '1',
                    amount: toman(15_000),
                }),
            ),
        ).toBeInstanceOf(GatewayResponseError);
        expect(
            await rejectionOf(
                gateway().zibal.verify({ reference: 'x', amount: toman(1) }),
            ),
        ).toBeInstanceOf(PaynestValidationError);
    });

    test('retries verification on network errors', async () => {
        const { zibal, calls } = gateway(new Error('reset'), { json: paid });

        await zibal.verify({ reference: '1', amount: toman(15_000) });
        expect(calls).toHaveLength(2);
    });
});

describe('ZibalGateway callbacks and refunds', () => {
    test('reads callbacks as untrusted input', () => {
        const { zibal } = gateway();
        const callback = zibal.parseCallback(
            'trackId=12&success=1&status=2&orderId=A-1',
        );

        expect(callback).toMatchObject({
            reference: '12',
            reportedSuccess: true,
            reportedStatus: 2,
            orderId: 'A-1',
        });
        expect(() => zibal.parseCallback('trackId=1&trackId=2')).toThrow(
            PaynestValidationError,
        );
    });

    test('refunds through the platform API with a bearer token', async () => {
        const { zibal, calls } = gateway({
            json: {
                result: 1,
                data: {
                    reversed: false,
                    remaining: 0,
                    split: [
                        { refundId: 'r-1', amount: 150_000, wageAmount: 0 },
                    ],
                },
            },
        });
        const refund = await zibal.refund({
            reference: '12',
            accountId: 'acc-1',
            amount: toman(15_000),
        });

        expect(calls[0]?.url).toBe('https://api.zibal.ir/v1/account/refund');
        expect(calls[0]?.init.headers.authorization).toBe(
            'Bearer secret-token',
        );
        expect(calls[0]?.body).toMatchObject({ trackId: 12, amount: 150_000 });
        expect(refund.parts[0]?.amount).toEqual(rial(150_000));
    });

    test('needs an access token to refund', () => {
        const zibal = new ZibalGateway({ sandbox: true });

        expect(() => zibal.refund({ reference: '1', accountId: 'a' })).toThrow(
            PaynestValidationError,
        );
    });
});
