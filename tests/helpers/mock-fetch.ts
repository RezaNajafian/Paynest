import type { FetchInit, FetchLike } from '../../src';

export interface RecordedCall {
    readonly url: string;
    readonly init: FetchInit;
    readonly body: unknown;
}

export type MockReply =
    | { readonly status?: number; readonly json: unknown }
    | { readonly status?: number; readonly text: string }
    | Error;

export interface MockFetch {
    readonly fetch: FetchLike;
    readonly calls: RecordedCall[];
}

export function mockFetch(...replies: MockReply[]): MockFetch {
    const calls: RecordedCall[] = [];
    const queue = [...replies];

    const fetch: FetchLike = async (url, init) => {
        calls.push({
            url,
            init,
            body: init.body === undefined ? undefined : JSON.parse(init.body),
        });

        const reply = queue.shift();

        if (!reply) {
            throw new Error(`Unexpected request to ${url}`);
        }

        if (reply instanceof Error) {
            throw reply;
        }

        const text = 'json' in reply ? JSON.stringify(reply.json) : reply.text;

        return { status: reply.status ?? 200, text: async () => text };
    };

    return { fetch, calls };
}

export const SAMPLES = {
    cardNumber: '6037991199500590',
    nationalCode: '0499370899',
    iban: 'IR470560004120002717448001',
    mobile: '09123456789',
    zarinpalMerchant: '1344b5d4-0048-11e8-94db-005056a205be',
    authority: 'A00000000000000000000000000217885159',
} as const;

export async function rejectionOf(promise: Promise<unknown>): Promise<Error> {
    try {
        await promise;
    } catch (error) {
        if (error instanceof Error) {
            return error;
        }

        throw new TypeError('Expected the promise to reject with an Error', {
            cause: error,
        });
    }

    throw new Error('Expected the promise to reject');
}
