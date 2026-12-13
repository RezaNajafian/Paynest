import * as z from 'zod';

export const ZarinpalCallbackSchema = z
    .looseObject({
        Authority: z.string().optional(),
        authority: z.string().optional(),
        Status: z.string().optional(),
        status: z.string().optional(),
    })
    .transform((callback) => ({
        authority: callback.Authority ?? callback.authority,
        status: (callback.Status ?? callback.status ?? '').toUpperCase(),
    }))
    .refine((callback) => callback.authority !== undefined, {
        error: 'Authority is missing',
        path: ['Authority'],
    });
