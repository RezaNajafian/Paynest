import * as z from 'zod';

import {
    type GatewayErrorContext,
    GatewayResponseError,
    PaynestValidationError,
} from '../errors';

export function parseInput<Schema extends z.ZodType>(
    schema: Schema,
    input: unknown,
    subject: string,
): z.output<Schema> {
    const result = schema.safeParse(input);

    if (!result.success) {
        throw new PaynestValidationError(`Invalid ${subject}`, {
            detail: z.prettifyError(result.error),
            issues: result.error.issues.map((issue) => ({
                path: issue.path.map(String).join('.'),
                message: issue.message,
            })),
        });
    }

    return result.data;
}

export function parseResponse<Schema extends z.ZodType>(
    schema: Schema,
    input: unknown,
    context: GatewayErrorContext,
): z.output<Schema> {
    const result = schema.safeParse(input);

    if (!result.success) {
        throw new GatewayResponseError(
            context,
            `Unexpected response shape\n${z.prettifyError(result.error)}`,
        );
    }

    return result.data;
}
