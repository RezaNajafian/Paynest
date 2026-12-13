import * as z from 'zod';

import {
    GatewayRejectedError,
    type GatewayOperation,
} from '../../../core/errors';
import type { CallOptions } from '../../../core/gateway';
import { HttpClient, type QueryValue } from '../../../core/http';
import { parseResponse } from '../../../core/schema';
import { ZIBAL, ZIBAL_PLATFORM_SUCCESS } from '../zibal.constants';
import { describeZibalApiResult } from './zibal-api.codes';
import {
    resolveZibalApiOptions,
    type ZibalApiOptions,
} from './zibal-api.options';

export interface ZibalApiRequest<Schema extends z.ZodType> {
    readonly operation: GatewayOperation;
    readonly path: string;
    readonly schema: Schema;
    readonly body?: Readonly<Record<string, unknown>>;
    readonly query?: Readonly<Record<string, QueryValue>>;
    readonly retry: boolean;
}

const ZibalApiEnvelopeSchema = z.looseObject({
    result: z.number().optional(),
    success: z.boolean().optional(),
    message: z.string().nullish(),
});

export class ZibalApiClient {
    readonly #http: HttpClient;
    readonly #apiUrl: string;
    readonly #authorization: string;

    constructor(options: ZibalApiOptions) {
        const resolved = resolveZibalApiOptions(options);
        this.#http = new HttpClient(resolved.http);
        this.#apiUrl = resolved.apiUrl;
        this.#authorization = `Bearer ${resolved.accessToken}`;
    }

    async send<Schema extends z.ZodType>(
        request: ZibalApiRequest<Schema>,
        options: CallOptions = {},
    ): Promise<z.output<Schema>> {
        const context = { gateway: ZIBAL, operation: request.operation };
        const response = await this.#http.send({
            context,
            url: `${this.#apiUrl}${request.path}`,
            method: request.body ? 'POST' : 'GET',
            ...(request.body && { body: request.body }),
            ...(request.query && { query: request.query }),
            headers: { authorization: this.#authorization },
            retry: request.retry,
            signal: options.signal,
        });
        const envelope = parseResponse(
            ZibalApiEnvelopeSchema,
            response.body,
            context,
        );
        const failed =
            response.status >= 400 ||
            envelope.success === false ||
            (envelope.result !== undefined &&
                envelope.result !== ZIBAL_PLATFORM_SUCCESS);

        if (failed) {
            throw new GatewayRejectedError(
                context,
                describeZibalApiResult(
                    envelope.result ?? response.status,
                    envelope.message ?? undefined,
                ),
            );
        }

        return parseResponse(request.schema, response.body, context);
    }
}
