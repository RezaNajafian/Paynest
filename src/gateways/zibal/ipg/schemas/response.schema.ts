import * as z from 'zod';

import { fields } from '../../../../core/schema';

const AmountSchema = fields.Integer.optional();

export const ZibalRequestResponseSchema = z.looseObject({
    result: fields.Integer,
    message: fields.OptionalText,
    trackId: fields.Integer.optional(),
});

export const ZibalVerifyResponseSchema = z.looseObject({
    result: fields.Integer,
    message: fields.OptionalText,
    status: fields.Integer.nullish(),
    amount: AmountSchema,
    refNumber: fields.OptionalIdentifier,
    cardNumber: fields.OptionalText,
    paidAt: fields.OptionalText,
    orderId: fields.OptionalIdentifier,
    description: fields.OptionalText,
    multiplexingInfos: z.array(z.unknown()).nullish(),
});

export const ZibalInquiryResponseSchema = ZibalVerifyResponseSchema.extend({
    createdAt: fields.OptionalText,
    verifiedAt: fields.OptionalText,
    wage: AmountSchema.nullish(),
});

export type ZibalRequestResponse = z.output<typeof ZibalRequestResponseSchema>;
export type ZibalVerifyResponse = z.output<typeof ZibalVerifyResponseSchema>;
export type ZibalInquiryResponse = z.output<typeof ZibalInquiryResponseSchema>;
