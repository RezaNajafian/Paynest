import { describe, expect, test } from 'bun:test';

import { GatewayRejectedError, PaynestValidationError } from '../../src';
import {
    ZarinpalGraphql,
    ZarinpalSessionFilter,
} from '../../src/gateways/zarinpal';
import {
    mockFetch,
    type MockReply,
    SAMPLES,
    rejectionOf,
} from '../helpers/mock-fetch';

function graphql(...replies: MockReply[]) {
    const mock = mockFetch(...replies);

    return {
        client: new ZarinpalGraphql({
            accessToken: 'token',
            fetch: mock.fetch,
        }),
        calls: mock.calls,
    };
}

describe('ZarinpalGraphql', () => {
    test('queries sessions with variables and a bearer token', async () => {
        const { client, calls } = graphql({
            json: {
                data: {
                    Session: [
                        {
                            id: '1',
                            status: 'PAID',
                            amount: 11_275,
                            fee: 275,
                            session_tries: [
                                { id: '1', rrn: '219', card_pan: '5022' },
                            ],
                        },
                    ],
                },
            },
        });
        const [session] = await client.sessions({
            terminalId: '1915487',
            filter: ZarinpalSessionFilter.Paid,
        });

        expect(calls[0]?.url).toBe('https://next.zarinpal.com/api/v4/graphql/');
        expect(calls[0]?.init.headers.authorization).toBe('Bearer token');
        expect(calls[0]?.body).toMatchObject({
            query: expect.stringContaining('filter: PAID'),
            variables: { terminal_id: '1915487' },
        });
        expect(session?.tries[0]).toMatchObject({
            rrn: '219',
            cardPan: '5022',
        });
    });

    test('rejects unsafe filters before sending', () => {
        const { client } = graphql();

        expect(() =>
            client.sessions({ terminalId: '1', filter: 'PAID) { id } #' }),
        ).toThrow(PaynestValidationError);
    });

    test('adds bank accounts and terminals', async () => {
        const { client, calls } = graphql(
            {
                json: {
                    data: {
                        BankAccountAdd: {
                            id: '45',
                            iban: SAMPLES.iban,
                            status: 'PENDING',
                        },
                    },
                },
            },
            {
                json: {
                    data: {
                        TerminalAdd: {
                            id: '17',
                            key: SAMPLES.zarinpalMerchant,
                            status: 'PENDING',
                        },
                    },
                },
            },
        );

        const account = await client.addBankAccount({
            iban: SAMPLES.iban,
            isLegal: false,
            type: 'SHARE',
        });
        const terminal = await client.addTerminal({
            mccId: '186',
            bankAccountId: account.id,
            domain: 'shop.example',
            supportPhone: SAMPLES.mobile,
            name: 'Shop',
        });

        expect(calls[0]?.body).toMatchObject({
            variables: { is_legal: false },
        });
        expect(terminal.merchantId).toBe(SAMPLES.zarinpalMerchant);
    });

    test('surfaces GraphQL errors as rejections', async () => {
        const { client } = graphql({
            json: { data: null, errors: [{ message: 'Unauthenticated.' }] },
        });

        expect(await rejectionOf(client.terminals())).toBeInstanceOf(
            GatewayRejectedError,
        );
    });
});
