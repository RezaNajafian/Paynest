import * as z from 'zod';

import { fields } from '../../../../core/schema';
import { listOf, ZibalPagingShape } from '../../shared';

export const ZibalSubMerchantCreateSchema = z.strictObject({
    bankAccount: fields.Iban,
    name: fields.Text.max(255),
    callbackUrl: fields.WebUrl.optional(),
});

export const ZibalSubMerchantEditSchema = ZibalSubMerchantCreateSchema.extend({
    id: fields.Text,
});

export const ZibalSubMerchantListSchema = z.strictObject({
    ...ZibalPagingShape,
    subMerchant: z
        .strictObject({
            id: fields.Text.optional(),
            bankAccount: fields.Iban.optional(),
        })
        .optional(),
});

export const ZibalSubMerchantSchema = z.looseObject({
    id: z.string(),
    bankAccount: fields.OptionalText,
    name: fields.OptionalText,
    status: fields.Integer.nullish(),
});

export const ZibalSubMerchantResponseSchema = z
    .looseObject({ data: ZibalSubMerchantSchema })
    .transform((response) => response.data);

export const ZibalSubMerchantListResponseSchema = z
    .looseObject({
        data: listOf(ZibalSubMerchantSchema),
        total: fields.Integer.optional(),
    })
    .transform((response) => ({
        items: response.data,
        total: response.total ?? response.data.length,
    }));

export const ZibalSubMerchantCallbackSchema = z
    .looseObject({ subMerchant: ZibalSubMerchantSchema })
    .transform((callback) => callback.subMerchant);

export type ZibalSubMerchantCreateInput = z.input<
    typeof ZibalSubMerchantCreateSchema
>;
export type ZibalSubMerchantEditInput = z.input<
    typeof ZibalSubMerchantEditSchema
>;
export type ZibalSubMerchantListInput = z.input<
    typeof ZibalSubMerchantListSchema
>;
export type ZibalSubMerchant = z.output<typeof ZibalSubMerchantSchema>;
export type ZibalSubMerchantPage = z.output<
    typeof ZibalSubMerchantListResponseSchema
>;
