import * as z from 'zod';

import { fields } from '../../../../core/schema';
import { listOf, ZibalPagingShape } from '../../shared';
import { ZibalSettlementSchema, ZibalTransactionSchema } from './report.schema';

const TrackIdSchema = z
    .string()
    .regex(/^[1-9]\d{0,15}$/u, 'Expected a Zibal trackId')
    .transform(Number)
    .pipe(z.int().positive());

export const ZibalRefundCreateSchema = z.strictObject({
    reference: TrackIdSchema,
    accountId: fields.Text.max(64),
    amount: fields.PositiveAmount.optional(),
    tryReverse: z.boolean().optional(),
    cardNumber: fields.CardNumber.optional(),
    description: fields.Text.max(255).optional(),
});

export const ZibalRefundInquirySchema = z
    .strictObject({
        refundId: z.int().positive().optional(),
        reference: TrackIdSchema.optional(),
    })
    .refine(
        (input) =>
            (input.refundId === undefined) !== (input.reference === undefined),
        { error: 'Send exactly one of refundId or reference' },
    );

export const ZibalRefundListSchema = z.strictObject({
    ...ZibalPagingShape,
    fromDate: fields.DateInput.optional(),
    toDate: fields.DateInput.optional(),
    status: z.array(z.int()).optional(),
    type: z.int().optional(),
});

const ZibalRefundPartSchema = z.looseObject({
    refundId: fields.OptionalIdentifier,
    amount: fields.RialAmount,
    wageAmount: fields.RialAmount.nullish(),
    predictedTime: fields.OptionalText,
});

export const ZibalRefundCreateResponseSchema = z.looseObject({
    result: fields.Integer,
    message: fields.OptionalText,
    data: z
        .looseObject({
            reversed: z.boolean().optional(),
            remaining: fields.RialAmount.nullish(),
            split: listOf(ZibalRefundPartSchema),
        })
        .nullish(),
});

export const ZibalRefundRecordSchema = z.looseObject({
    refundId: fields.OptionalIdentifier,
    status: fields.Integer.nullish(),
    statusEn: fields.OptionalText,
    statusFa: fields.OptionalText,
    wage: fields.RialAmount.nullish(),
    createdAt: fields.OptionalText,
    checkoutDetail: ZibalSettlementSchema.nullish(),
    transactionDetail: ZibalTransactionSchema.nullish(),
});

export const ZibalRefundInquiryResponseSchema = z
    .looseObject({
        data: z.union([
            z.array(ZibalRefundRecordSchema),
            z.looseObject({
                reversed: z.boolean(),
                reversedAt: fields.OptionalText,
            }),
        ]),
    })
    .transform(({ data }) =>
        Array.isArray(data)
            ? { reversed: false as const, refunds: data }
            : {
                  reversed: data.reversed,
                  reversedAt: data.reversedAt,
                  refunds: [],
              },
    );

export const ZibalRefundListResponseSchema = z
    .looseObject({
        data: listOf(ZibalRefundRecordSchema),
        total: fields.Integer.optional(),
    })
    .transform((response) => ({
        items: response.data,
        total: response.total ?? response.data.length,
    }));

export type ZibalRefundInput = z.input<typeof ZibalRefundCreateSchema>;
export type ZibalRefundCreateResponse = z.output<
    typeof ZibalRefundCreateResponseSchema
>;
export type ZibalRefundInquiryInput = z.input<typeof ZibalRefundInquirySchema>;
export type ZibalRefundListInput = z.input<typeof ZibalRefundListSchema>;
export type ZibalRefundRecord = z.output<typeof ZibalRefundRecordSchema>;
export type ZibalRefundInquiry = z.output<
    typeof ZibalRefundInquiryResponseSchema
>;
export type ZibalRefundPage = z.output<typeof ZibalRefundListResponseSchema>;
