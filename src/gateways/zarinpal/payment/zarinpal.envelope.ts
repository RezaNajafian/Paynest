import {
    type GatewayErrorContext,
    GatewayResponseError,
} from '../../../core/errors';

export interface ZarinpalFailure {
    readonly ok: false;
    readonly code: number;
    readonly message?: string;
}

export type ZarinpalOutcome =
    | { readonly ok: true; readonly data: Record<string, unknown> }
    | ZarinpalFailure;

const NUMERIC = /^-?\d+$/u;

export function readEnvelope(
    body: unknown,
    context: GatewayErrorContext,
): ZarinpalOutcome {
    if (!isRecord(body)) {
        throw new GatewayResponseError(context, 'Expected a JSON object');
    }

    if (hasErrors(body.errors)) {
        const code = findCode(body.errors);

        if (code === undefined) {
            throw new GatewayResponseError(
                context,
                'Zarinpal returned errors without a code',
            );
        }

        return {
            ok: false,
            code,
            ...messageOf(body.errors, body.message),
        };
    }

    if (!isRecord(body.data)) {
        throw new GatewayResponseError(context, 'Zarinpal returned no data');
    }

    return { ok: true, data: body.data };
}

function hasErrors(errors: unknown): boolean {
    if (Array.isArray(errors)) return errors.length > 0;
    return isRecord(errors) && Object.keys(errors).length > 0;
}

function findCode(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isInteger(value)) {
        return value;
    }

    if (typeof value === 'string') {
        return NUMERIC.test(value) ? Number(value) : undefined;
    }

    if (isRecord(value) && 'code' in value) {
        const code = findCode(value.code);
        if (code !== undefined) return code;
    }

    const children = Array.isArray(value)
        ? value
        : isRecord(value)
          ? Object.values(value)
          : [];

    for (const child of children) {
        if (typeof child === 'object' && child !== null) {
            const code = findCode(child);
            if (code !== undefined) return code;
        } else if (typeof child === 'string' && NUMERIC.test(child)) {
            return Number(child);
        }
    }

    return undefined;
}

function messageOf(errors: unknown, fallback: unknown): { message?: string } {
    if (isRecord(errors) && typeof errors.message === 'string') {
        return { message: errors.message };
    }

    return typeof fallback === 'string' ? { message: fallback } : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
