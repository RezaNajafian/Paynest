import * as z from 'zod';

import { parseInput } from '../schema';
import type { FetchLike, HttpOptions, ResolvedHttpOptions } from './types';

export const DEFAULT_TIMEOUT_MS = 15_000;
export const DEFAULT_RETRIES = 2;
export const DEFAULT_RETRY_DELAY_MS = 300;

export const HttpOptionsShape = {
    timeout: z.number().int().positive().max(300_000).optional(),
    retries: z.number().int().min(0).max(10).optional(),
    retryDelay: z.number().int().min(0).max(60_000).optional(),
    fetch: z
        .custom<FetchLike>(
            (value) => typeof value === 'function',
            'Expected a fetch-compatible function',
        )
        .optional(),
};

const HttpOptionsSchema = z.strictObject(HttpOptionsShape);

export function resolveHttpOptions(
    options: HttpOptions = {},
): ResolvedHttpOptions {
    const parsed = parseInput(HttpOptionsSchema, options, 'HTTP options');

    return {
        timeout: parsed.timeout ?? DEFAULT_TIMEOUT_MS,
        retries: parsed.retries ?? DEFAULT_RETRIES,
        retryDelay: parsed.retryDelay ?? DEFAULT_RETRY_DELAY_MS,
        fetch: parsed.fetch ?? ((url, init) => globalThis.fetch(url, init)),
    };
}
