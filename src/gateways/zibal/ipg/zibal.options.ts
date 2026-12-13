import * as z from 'zod';

import { PaynestValidationError } from '../../../core/errors';
import { HttpOptionsShape, type HttpOptions } from '../../../core/http';
import { fields, parseInput } from '../../../core/schema';
import {
    ZIBAL_API_URL,
    ZIBAL_GATEWAY_URL,
    ZIBAL_TEST_MERCHANT,
} from '../zibal.constants';

export interface ZibalOptions extends HttpOptions {
    merchant?: string;
    sandbox?: boolean;
    accessToken?: string;
    gatewayUrl?: string;
    apiUrl?: string;
}

export interface ResolvedZibalOptions {
    readonly merchant: string;
    readonly sandbox: boolean;
    readonly accessToken: string | undefined;
    readonly gatewayUrl: string;
    readonly apiUrl: string;
    readonly http: HttpOptions;
}

const ZibalOptionsSchema = z.strictObject({
    ...HttpOptionsShape,
    merchant: fields.Text.optional(),
    sandbox: z.boolean().optional(),
    accessToken: fields.Text.optional(),
    gatewayUrl: fields.HttpsUrl.optional(),
    apiUrl: fields.HttpsUrl.optional(),
});

export function resolveZibalOptions(
    options: ZibalOptions,
): ResolvedZibalOptions {
    const parsed = parseInput(ZibalOptionsSchema, options, 'Zibal options');
    const sandbox = parsed.sandbox ?? false;
    const merchant = sandbox ? ZIBAL_TEST_MERCHANT : parsed.merchant;

    if (!merchant) {
        throw new PaynestValidationError(
            'Zibal needs a merchant, or sandbox: true to use the test merchant',
        );
    }

    if (!sandbox && parsed.merchant === ZIBAL_TEST_MERCHANT) {
        throw new PaynestValidationError(
            'The "zibal" merchant is the test account: set sandbox: true to use it',
        );
    }

    if (sandbox && parsed.merchant && parsed.merchant !== ZIBAL_TEST_MERCHANT) {
        throw new PaynestValidationError(
            'Zibal sandbox always uses the "zibal" test merchant: drop merchant or sandbox',
        );
    }

    return {
        merchant,
        sandbox,
        accessToken: parsed.accessToken,
        gatewayUrl: parsed.gatewayUrl ?? ZIBAL_GATEWAY_URL,
        apiUrl: parsed.apiUrl ?? ZIBAL_API_URL,
        http: {
            timeout: parsed.timeout,
            retries: parsed.retries,
            retryDelay: parsed.retryDelay,
            fetch: parsed.fetch,
        },
    };
}
