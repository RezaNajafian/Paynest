import { describe, expect, test } from 'bun:test';

import {
    GatewayRejectedError,
    PaynestValidationError,
    rial,
    toman,
} from '../../src';
import {
    ZibalDepositDecision,
    ZibalEBank,
    ZibalPlatform,
} from '../../src/gateways/zibal';
import {
    mockFetch,
    type MockReply,
    SAMPLES,
    rejectionOf,
} from '../helpers/mock-fetch';

function clients(...replies: MockReply[]) {
    const mock = mockFetch(...replies);
    const options = { accessToken: 'token', fetch: mock.fetch, retryDelay: 1 };

    return {
        ebank: new ZibalEBank(options),
        platform: new ZibalPlatform(options),
        calls: mock.calls,
    };
}

describe('ZibalEBank', () => {
    test('creates a checkout in rials without retrying', async () => {
        const { ebank, calls } = clients({
            json: {
                result: 1,
                data: {
                    trackerId: 't-1',
                    totalAmount: 100_000,
                    checkouts: [{ id: 'c-1', amount: 100_000, status: 0 }],
                },
            },
        });
        const checkout = await ebank.checkouts.create({
            amount: toman(10_000),
            iban: SAMPLES.iban,
            uniqueCode: 'payout-1',
        });

        expect(calls[0]?.init.method).toBe('POST');
        expect(calls[0]?.body).toMatchObject({
            amount: 100_000,
            uniqueCode: 'payout-1',
        });
        expect(checkout.totalAmount).toEqual(rial(100_000));
        expect(checkout.checkouts[0]?.status).toBe(0);
    });

    test('sends list filters as a query string', async () => {
        const { ebank, calls } = clients({
            json: { result: 1, data: [], hasMore: false },
        });

        await ebank.accounts.statement({
            accountId: 'acc',
            fromDate: new Date('2026-01-01T00:00:00Z'),
            toDate: '2026-01-31',
            page: 2,
        });

        const url = new URL(calls[0]?.url ?? '');
        expect(calls[0]?.init.method).toBe('GET');
        expect(url.pathname).toBe('/ebank/v1/account/statement/list/');
        expect(url.searchParams.get('fromDate')).toBe(
            '2026-01-01T00:00:00.000Z',
        );
        expect(url.searchParams.get('page')).toBe('2');
    });

    test('needs exactly one account selector where Zibal does', async () => {
        const { ebank } = clients();

        expect(() =>
            ebank.deposits.decide({
                transactionId: 't',
                status: ZibalDepositDecision.Confirm,
            }),
        ).toThrow(PaynestValidationError);
        expect(() =>
            ebank.checkouts.cancel({
                accountId: 'a',
                accountNumber: 'b',
                checkoutIds: ['c'],
            }),
        ).toThrow(/not both/);
    });

    test('reads balances that come without a result field', async () => {
        const { ebank } = clients({
            json: { balance: 5_000, balanceUpdatedAt: '2026-01-01' },
        });

        expect(await ebank.accounts.balance()).toEqual({
            balance: rial(5_000),
            updatedAt: '2026-01-01',
        });
    });

    test('maps result codes to rejections', async () => {
        const { ebank } = clients({ status: 403, json: { result: 3 } });
        const error = await rejectionOf(ebank.accounts.list());

        expect(error).toBeInstanceOf(GatewayRejectedError);
        expect(error).toMatchObject({ reason: 'invalid-access-token' });
    });
});

describe('ZibalPlatform', () => {
    test('lists wallets as amounts', async () => {
        const { platform } = clients({
            json: {
                result: 1,
                data: [
                    {
                        id: 1,
                        name: 'main',
                        balance: 10,
                        withdrawableBalance: 5,
                    },
                ],
            },
        });
        const [wallet] = await platform.wallets.list();

        expect(wallet?.withdrawableBalance).toEqual(rial(5));
    });

    test('inquires refunds by transaction or reports a reversal', async () => {
        const { platform, calls } = clients({
            json: { result: 1, data: { reversed: true, reversedAt: 'now' } },
        });
        const inquiry = await platform.refunds.inquire({ reference: '42' });

        expect(calls[0]?.body).toEqual({ transactionTrackId: 42 });
        expect(inquiry).toMatchObject({ reversed: true, refunds: [] });
    });

    test('creates sub-merchants and reads their callbacks', async () => {
        const { platform, calls } = clients({
            json: {
                result: 1,
                data: {
                    id: 's-1',
                    bankAccount: SAMPLES.iban,
                    name: 'Shop',
                    status: 0,
                },
            },
        });
        const subMerchant = await platform.subMerchants.create({
            bankAccount: SAMPLES.iban,
            name: 'Shop',
        });

        expect(calls[0]?.url).toEndWith('/v1/subMerchant/create');
        expect(subMerchant.id).toBe('s-1');
        expect(
            platform.subMerchants.parseCallback({
                subMerchant: { id: 's-1', status: 1 },
            }).status,
        ).toBe(1);
    });

    test('reports transactions with an amount filter in rials', async () => {
        const { platform, calls } = clients({
            json: {
                result: 1,
                total: 1,
                data: [{ trackId: 9, amount: 20_000, status: 1 }],
            },
        });
        const page = await platform.reports.transactions({
            merchantId: 'merchant',
            amount: toman(2_000),
        });

        expect(calls[0]?.body).toMatchObject({ amount: 20_000 });
        expect(page.items[0]?.amount).toEqual(rial(20_000));
    });
});
