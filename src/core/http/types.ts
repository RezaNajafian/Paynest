import type { GatewayErrorContext } from '../errors';

export type HttpMethod = 'GET' | 'POST';

export interface FetchInit {
    method: HttpMethod;
    headers: Record<string, string>;
    body: string | undefined;
    signal: AbortSignal;
    redirect: 'error';
}

export interface FetchResponse {
    readonly status: number;
    text(): Promise<string>;
}

export type FetchLike = (
    url: string,
    init: FetchInit,
) => Promise<FetchResponse>;

export interface HttpOptions {
    timeout?: number;
    retries?: number;
    retryDelay?: number;
    fetch?: FetchLike;
}

export interface ResolvedHttpOptions {
    readonly timeout: number;
    readonly retries: number;
    readonly retryDelay: number;
    readonly fetch: FetchLike;
}

export type QueryValue = string | number | boolean | null | undefined;

export interface HttpRequest {
    readonly context: GatewayErrorContext;
    readonly url: string;
    readonly method?: HttpMethod;
    readonly query?: Readonly<Record<string, QueryValue>>;
    readonly body?: unknown;
    readonly headers?: Readonly<Record<string, string>>;
    readonly signal?: AbortSignal | undefined;
    readonly retry: boolean;
}

export interface HttpResponse {
    readonly status: number;
    readonly body: unknown;
}
