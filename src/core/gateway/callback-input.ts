import { PaynestValidationError } from '../errors';
import type { CallbackInput } from './types';

export function readCallbackInput(
    input: CallbackInput,
): Record<string, unknown> {
    if (typeof input === 'string') {
        return fromSearchParams(
            URL.canParse(input)
                ? new URL(input).searchParams
                : new URLSearchParams(input),
        );
    }

    if (input instanceof URLSearchParams) {
        return fromSearchParams(input);
    }

    if (typeof input !== 'object' || input === null) {
        throw new PaynestValidationError(
            'Expected callback parameters as an object, URLSearchParams or query string',
        );
    }

    return { ...input };
}

function fromSearchParams(params: URLSearchParams): Record<string, unknown> {
    const record: Record<string, unknown> = {};

    for (const [key, value] of params) {
        if (Object.hasOwn(record, key)) {
            throw new PaynestValidationError(
                `Callback parameter "${key}" appears more than once`,
            );
        }

        record[key] = value;
    }

    return record;
}
