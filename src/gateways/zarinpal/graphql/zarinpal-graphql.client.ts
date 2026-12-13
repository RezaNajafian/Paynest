import * as z from 'zod';

import { GatewayRejectedError } from '../../../core/errors';
import type { CallOptions } from '../../../core/gateway';
import {
    HttpClient,
    type HttpOptions,
    HttpOptionsShape,
} from '../../../core/http';
import { fields, parseInput, parseResponse } from '../../../core/schema';
import { ZARINPAL, ZARINPAL_GRAPHQL_URL } from '../zarinpal.constants';

export interface ZarinpalGraphqlOptions extends HttpOptions {
    accessToken: string;
    url?: string;
}

export interface ZarinpalGraphqlRequest<Schema extends z.ZodType> {
    readonly operation: string;
    readonly document: string;
    readonly variables?: Readonly<Record<string, unknown>>;
    readonly schema: Schema;
    readonly retry: boolean;
}

const ZarinpalGraphqlOptionsSchema = z.strictObject({
    ...HttpOptionsShape,
    accessToken: fields.Text,
    url: fields.HttpsUrl.optional(),
});

const ZarinpalGraphqlEnvelopeSchema = z.looseObject({
    data: z.record(z.string(), z.unknown()).nullish(),
    errors: z
        .array(
            z.looseObject({
                message: z.string().optional(),
                extensions: z
                    .looseObject({
                        code: z.union([z.string(), z.number()]).optional(),
                    })
                    .optional(),
            }),
        )
        .optional(),
});

export class ZarinpalGraphqlClient {
    readonly #http: HttpClient;
    readonly #url: string;
    readonly #authorization: string;

    constructor(options: ZarinpalGraphqlOptions) {
        const { accessToken, url, ...http } = parseInput(
            ZarinpalGraphqlOptionsSchema,
            options,
            'Zarinpal GraphQL options',
        );
        this.#http = new HttpClient(http);
        this.#url = url ?? ZARINPAL_GRAPHQL_URL;
        this.#authorization = `Bearer ${accessToken}`;
    }

    async send<Schema extends z.ZodType>(
        request: ZarinpalGraphqlRequest<Schema>,
        options: CallOptions = {},
    ): Promise<z.output<Schema>> {
        const context = { gateway: ZARINPAL, operation: request.operation };
        const response = await this.#http.send({
            context,
            url: this.#url,
            body: {
                query: request.document,
                variables: request.variables ?? null,
            },
            headers: { authorization: this.#authorization },
            retry: request.retry,
            signal: options.signal,
        });
        const envelope = parseResponse(
            ZarinpalGraphqlEnvelopeSchema,
            response.body,
            context,
        );
        const [error] = envelope.errors ?? [];

        if (error || response.status >= 400 || !envelope.data) {
            const code = error?.extensions?.code;

            throw new GatewayRejectedError(context, {
                code: typeof code === 'number' ? code : response.status,
                reason:
                    typeof code === 'string' ? code.toLowerCase() : 'rejected',
                message:
                    error?.message ?? 'Zarinpal rejected the GraphQL request',
            });
        }

        return parseResponse(request.schema, envelope.data, context);
    }
}
