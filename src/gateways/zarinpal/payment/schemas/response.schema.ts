import * as z from 'zod';

import { fields } from '../../../../core/schema';

const FeeTypeSchema = z
    .string()
    .nullish()
    .transform((value) =>
        value?.toLowerCase() === 'payer'
            ? ('payer' as const)
            : ('merchant' as const),
    );

export const ZarinpalRequestDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
    authority: z.string(),
    fee_type: FeeTypeSchema,
    fee: fields.Integer.nullish(),
});

export const ZarinpalVerifyDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
    ref_id: fields.OptionalIdentifier,
    card_pan: fields.OptionalText,
    card_hash: fields.OptionalText,
    fee_type: FeeTypeSchema,
    fee: fields.Integer.nullish(),
});

export const ZarinpalInquiryDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
    status: z.string(),
});

export const ZarinpalReverseDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
});

export const ZarinpalUnverifiedDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
    authorities: z
        .array(
            z.looseObject({
                authority: z.string(),
                amount: fields.Integer,
                callback_url: fields.OptionalText,
                referer: fields.OptionalText,
                date: fields.OptionalText,
            }),
        )
        .nullish()
        .transform((value) => value ?? []),
});

export const ZarinpalFeeDataSchema = z.looseObject({
    code: fields.Integer,
    message: fields.OptionalText,
    amount: fields.Integer,
    fee: fields.Integer,
    fee_type: FeeTypeSchema,
    suggested_amount: fields.Integer.nullish(),
});

export type ZarinpalRequestData = z.output<typeof ZarinpalRequestDataSchema>;
export type ZarinpalVerifyData = z.output<typeof ZarinpalVerifyDataSchema>;
export type ZarinpalInquiryData = z.output<typeof ZarinpalInquiryDataSchema>;
export type ZarinpalReverseData = z.output<typeof ZarinpalReverseDataSchema>;
export type ZarinpalUnverifiedData = z.output<
    typeof ZarinpalUnverifiedDataSchema
>;
export type ZarinpalFeeData = z.output<typeof ZarinpalFeeDataSchema>;
