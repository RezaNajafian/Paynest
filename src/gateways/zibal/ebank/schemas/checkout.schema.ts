import * as z from 'zod';

import { fields } from '../../../../core/schema';
import {
    listOf,
    withAccountSelector,
    ZibalDateRangeShape,
    ZibalPagingShape,
    ZibalSubMerchantRefSchema,
} from '../../shared';

export const ZibalCheckoutCreateSchema = withAccountSelector(
    {
        amount: fields.PositiveAmount,
        iban: fields.Iban,
        reasonCode: z.int().min(1).max(19).optional(),
        delay: z.int().min(-1).max(10_080).optional(),
        uniqueCode: fields.Text.max(128).optional(),
        description: fields.Text.max(255).optional(),
        paymentNumber: fields.Text.max(64).optional(),
        callbackUrl: fields.WebUrl.optional(),
        split: z.boolean().optional(),
    },
    'optional',
);

export const ZibalCheckoutInquirySchema = z
    .strictObject({
        uniqueCode: fields.Text.optional(),
        trackerId: fields.Text.optional(),
        accountNumber: fields.Text.optional(),
    })
    .refine(
        (input) =>
            (input.uniqueCode === undefined) !==
            (input.trackerId === undefined),
        { error: 'Send exactly one of uniqueCode or trackerId' },
    );

export const ZibalCheckoutListSchema = withAccountSelector(
    {
        ...ZibalDateRangeShape,
        ...ZibalPagingShape,
        status: z.int().optional(),
    },
    'optional',
);

export const ZibalCheckoutCancelSchema = withAccountSelector(
    { checkoutIds: z.array(fields.Text).min(1).max(100) },
    'optional',
);

const ZibalCheckoutPartSchema = z.looseObject({
    id: fields.OptionalIdentifier,
    amount: fields.RialAmount,
    status: fields.Integer,
    wage: fields.RialAmount.nullish(),
    refCode: fields.OptionalText,
    transactionType: fields.OptionalText,
    failReason: fields.Integer.nullish(),
    sentToBankAt: fields.OptionalText,
    settledAt: fields.OptionalText,
    predictedSettledAt: fields.OptionalText,
});

export const ZibalCheckoutSchema = z.looseObject({
    trackerId: z.string(),
    totalAmount: fields.RialAmount,
    totalWage: fields.RialAmount.nullish(),
    destination: fields.OptionalText,
    destinationType: fields.Integer.nullish(),
    receipt: fields.OptionalText,
    paymentNumber: fields.OptionalText,
    uniqueCode: fields.OptionalText,
    createdAt: fields.OptionalText,
    subMerchant: ZibalSubMerchantRefSchema.nullish(),
    checkouts: listOf(ZibalCheckoutPartSchema),
});

export const ZibalCheckoutResponseSchema = z
    .looseObject({ data: ZibalCheckoutSchema })
    .transform((response) => response.data);

export const ZibalCheckoutListResponseSchema = z
    .looseObject({
        data: listOf(ZibalCheckoutSchema),
        hasMore: z.boolean().optional(),
    })
    .transform((response) => ({
        items: response.data,
        hasMore: response.hasMore ?? false,
    }));

export const ZibalCheckoutCancelResponseSchema = z
    .looseObject({
        data: z.looseObject({
            cancelled_checkouts: listOf(z.string()),
            uncancellable_checkouts: listOf(z.string()),
        }),
    })
    .transform(({ data }) => ({
        cancelled: data.cancelled_checkouts,
        uncancellable: data.uncancellable_checkouts,
    }));

export type ZibalCheckoutCreateInput = z.input<
    typeof ZibalCheckoutCreateSchema
>;
export type ZibalCheckoutInquiryInput = z.input<
    typeof ZibalCheckoutInquirySchema
>;
export type ZibalCheckoutListInput = z.input<typeof ZibalCheckoutListSchema>;
export type ZibalCheckoutCancelInput = z.input<
    typeof ZibalCheckoutCancelSchema
>;
export type ZibalCheckout = z.output<typeof ZibalCheckoutSchema>;
export type ZibalCheckoutPage = z.output<
    typeof ZibalCheckoutListResponseSchema
>;
export type ZibalCheckoutCancelResult = z.output<
    typeof ZibalCheckoutCancelResponseSchema
>;
