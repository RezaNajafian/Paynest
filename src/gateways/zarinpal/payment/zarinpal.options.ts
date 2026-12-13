import * as z from 'zod';

import { HttpOptionsShape, type HttpOptions } from '../../../core/http';
import { fields, parseInput } from '../../../core/schema';
import { ZARINPAL_SANDBOX_URL, ZARINPAL_URL } from '../zarinpal.constants';

export interface ZarinpalOptions extends HttpOptions {
    merchantId: string;
    sandbox?: boolean;
    baseUrl?: string;
}

export interface ResolvedZarinpalOptions {
    readonly merchantId: string;
    readonly sandbox: boolean;
    readonly baseUrl: string;
    readonly http: HttpOptions;
}

const ZarinpalOptionsSchema = z.strictObject({
    ...HttpOptionsShape,
    merchantId: z.guid(
        'Expected the 36-character merchant_id from the Zarinpal panel',
    ),
    sandbox: z.boolean().optional(),
    baseUrl: fields.HttpsUrl.optional(),
});

export function resolveZarinpalOptions(
    options: ZarinpalOptions,
): ResolvedZarinpalOptions {
    const parsed = parseInput(
        ZarinpalOptionsSchema,
        options,
        'Zarinpal options',
    );
    const sandbox = parsed.sandbox ?? false;

    return {
        merchantId: parsed.merchantId,
        sandbox,
        baseUrl:
            parsed.baseUrl ?? (sandbox ? ZARINPAL_SANDBOX_URL : ZARINPAL_URL),
        http: {
            timeout: parsed.timeout,
            retries: parsed.retries,
            retryDelay: parsed.retryDelay,
            fetch: parsed.fetch,
        },
    };
}
