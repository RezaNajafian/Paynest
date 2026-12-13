import * as z from 'zod';

import { fields } from '../../../../core/schema';

const FlagSchema = z.union([
    z.boolean(),
    z.literal([0, 1]).transform(Boolean),
    z.stringbool({ truthy: ['1', 'true'], falsy: ['0', 'false'] }),
]);

export const ZibalCallbackSchema = z.looseObject({
    trackId: z.union([z.string(), z.number()]).transform(String),
    success: FlagSchema.optional().transform((value) => value === true),
    orderId: fields.OptionalIdentifier,
    status: z
        .union([fields.Integer, z.literal(''), z.null()])
        .optional()
        .transform((value) => (typeof value === 'number' ? value : undefined)),
    cardNumber: fields.OptionalText,
    hashedCardNumber: fields.OptionalText,
});
