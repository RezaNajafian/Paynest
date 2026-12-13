import { setTimeout as sleep } from 'node:timers/promises';

import { VERSION } from '../../version';
import { GatewayResponseError, GatewayTransportError } from '../errors';
import { resolveHttpOptions } from './options';
import type {
    FetchResponse,
    HttpOptions,
    HttpRequest,
    HttpResponse,
    ResolvedHttpOptions,
} from './types';

const BASE_HEADERS: Readonly<Record<string, string>> = {
    accept: 'application/json',
    'user-agent': `paynest/${VERSION}`,
};

export class HttpClient {
    readonly #options: ResolvedHttpOptions;

    constructor(options?: HttpOptions) {
        this.#options = resolveHttpOptions(options);
    }

    async send(request: HttpRequest): Promise<HttpResponse> {
        const attempts = request.retry ? this.#options.retries + 1 : 1;

        for (let attempt = 1; ; attempt += 1) {
            try {
                return await this.#attempt(request, attempt);
            } catch (error) {
                if (
                    !(error instanceof GatewayTransportError) ||
                    !error.retryable ||
                    attempt >= attempts
                ) {
                    throw error;
                }
            }

            try {
                await sleep(
                    this.#options.retryDelay * 2 ** (attempt - 1),
                    undefined,
                    { signal: request.signal },
                );
            } catch (reason) {
                throw new GatewayTransportError(
                    request.context,
                    'Cancelled while waiting to retry',
                    { failure: 'aborted', attempts: attempt },
                    { cause: reason },
                );
            }
        }
    }

    async #attempt(
        request: HttpRequest,
        attempt: number,
    ): Promise<HttpResponse> {
        const timeout = AbortSignal.timeout(this.#options.timeout);
        const signal = request.signal
            ? AbortSignal.any([request.signal, timeout])
            : timeout;
        const hasBody = request.body !== undefined;

        let status: number;
        let text: string;

        try {
            const response: FetchResponse = await this.#options.fetch(
                withQuery(request.url, request.query),
                {
                    method: request.method ?? 'POST',
                    headers: {
                        ...BASE_HEADERS,
                        ...(hasBody && { 'content-type': 'application/json' }),
                        ...request.headers,
                    },
                    body: hasBody ? JSON.stringify(request.body) : undefined,
                    signal,
                    redirect: 'error',
                },
            );
            status = response.status;
            text = await response.text();
        } catch (error) {
            const failure = request.signal?.aborted
                ? 'aborted'
                : timeout.aborted
                  ? 'timeout'
                  : 'network';

            throw new GatewayTransportError(
                request.context,
                failure === 'timeout'
                    ? `No response within ${this.#options.timeout} ms`
                    : `Request failed: ${describe(error)}`,
                { failure, attempts: attempt },
                { cause: error },
            );
        }

        if (status >= 500) {
            throw new GatewayTransportError(
                request.context,
                `Gateway answered with HTTP ${status}`,
                { failure: 'http', status, attempts: attempt },
            );
        }

        const body = parseJson(text);

        if (body === undefined) {
            if (status >= 400) {
                throw new GatewayTransportError(
                    request.context,
                    `Gateway answered with HTTP ${status}`,
                    { failure: 'http', status, attempts: attempt },
                );
            }

            throw new GatewayResponseError(
                request.context,
                `Expected a JSON body but received ${text.length === 0 ? 'nothing' : 'something else'} (HTTP ${status})`,
            );
        }

        return { status, body };
    }
}

function withQuery(url: string, query: HttpRequest['query']): string {
    if (!query) {
        return url;
    }

    const target = new URL(url);

    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
            target.searchParams.set(key, String(value));
        }
    }

    return target.toString();
}

function parseJson(text: string): unknown {
    if (text.trim().length === 0) {
        return undefined;
    }

    try {
        return JSON.parse(text) as unknown;
    } catch {
        return undefined;
    }
}

function describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
