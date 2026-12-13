import * as z from 'zod';

import { type HttpOptions, HttpOptionsShape } from '../../../core/http';
import { fields, parseInput } from '../../../core/schema';
import { ZIBAL_API_URL } from '../zibal.constants';

export interface ZibalApiOptions extends HttpOptions {
    accessToken: string;
    apiUrl?: string;
}

export interface ResolvedZibalApiOptions {
    readonly accessToken: string;
    readonly apiUrl: string;
    readonly http: HttpOptions;
}

const ZibalApiOptionsSchema = z.strictObject({
    ...HttpOptionsShape,
    accessToken: fields.Text,
    apiUrl: fields.HttpsUrl.optional(),
});

export function resolveZibalApiOptions(
    options: ZibalApiOptions,
): ResolvedZibalApiOptions {
    const { accessToken, apiUrl, ...http } = parseInput(
        ZibalApiOptionsSchema,
        options,
        'Zibal API options',
    );

    return { accessToken, apiUrl: apiUrl ?? ZIBAL_API_URL, http };
}
