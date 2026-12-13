import { describe, expect, test } from 'bun:test';

import { GatewayResponseError, GatewayTransportError } from '../../src';
import { HttpClient } from '../../src/core/http';
import { mockFetch, rejectionOf } from '../helpers/mock-fetch';

const context = { gateway: 'test', operation: 'verify' } as const;

function hanging(_url: string, init: { signal: AbortSignal }): Promise<never> {
    return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(init.signal.reason));
    });
}

function client(fetch: ReturnType<typeof mockFetch>['fetch'], timeout = 1_000) {
    return new HttpClient({ fetch, retries: 2, retryDelay: 1, timeout });
}

describe('HttpClient', () => {
    test('sends JSON without following redirects', async () => {
        const mock = mockFetch({ json: { ok: true } });
        const response = await client(mock.fetch).send({
            context,
            url: 'https://example.com',
            body: { a: 1 },
            retry: false,
        });

        expect(response).toEqual({ status: 200, body: { ok: true } });
        expect(mock.calls[0]?.init.redirect).toBe('error');
        expect(mock.calls[0]?.init.headers['content-type']).toBe(
            'application/json',
        );
        expect(mock.calls[0]?.init.headers['user-agent']).toMatch(/^paynest\//);
    });

    test('retries network failures and 5xx when retry is allowed', async () => {
        const mock = mockFetch(
            new Error('socket hang up'),
            { status: 502, text: 'bad gateway' },
            { json: { ok: true } },
        );
        const response = await client(mock.fetch).send({
            context,
            url: 'https://example.com',
            retry: true,
        });

        expect(response.body).toEqual({ ok: true });
        expect(mock.calls).toHaveLength(3);
    });

    test('never retries when retry is off', async () => {
        const mock = mockFetch(new Error('socket hang up'));
        const error = await rejectionOf(
            client(mock.fetch).send({
                context,
                url: 'https://example.com',
                retry: false,
            }),
        );

        expect(error).toBeInstanceOf(GatewayTransportError);
        expect(error).toMatchObject({ failure: 'network' });
        expect(mock.calls).toHaveLength(1);
    });

    test('returns JSON bodies of 4xx answers for the gateway to read', async () => {
        const mock = mockFetch({ status: 400, json: { errors: { code: -9 } } });
        const response = await client(mock.fetch).send({
            context,
            url: 'https://example.com',
            retry: true,
        });

        expect(response.status).toBe(400);
        expect(mock.calls).toHaveLength(1);
    });

    test('reports non-JSON success bodies as response errors', async () => {
        const mock = mockFetch({ text: '<html>' });

        expect(
            await rejectionOf(
                client(mock.fetch).send({
                    context,
                    url: 'https://example.com',
                    retry: true,
                }),
            ),
        ).toBeInstanceOf(GatewayResponseError);
    });

    test('times out slow gateways', async () => {
        const error = await rejectionOf(
            new HttpClient({
                fetch: hanging,
                retries: 0,
                timeout: 20,
            }).send({ context, url: 'https://example.com', retry: true }),
        );

        expect(error).toMatchObject({ failure: 'timeout' });
    });

    test('stops when the caller aborts', async () => {
        const controller = new AbortController();
        controller.abort();
        const mock = mockFetch(new Error('aborted'));
        const error = await rejectionOf(
            client(mock.fetch).send({
                context,
                url: 'https://example.com',
                retry: true,
                signal: controller.signal,
            }),
        );

        expect(error).toMatchObject({ failure: 'aborted' });
        expect(mock.calls).toHaveLength(1);
    });
});
