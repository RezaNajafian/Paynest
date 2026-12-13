import * as z from 'zod';

import { fields } from '../../../../core/schema';
import {
    listOf,
    withAccountSelector,
    ZibalDateRangeShape,
    ZibalPagingShape,
} from '../../shared';

export const ZibalDepositDecision = {
    Confirm: 2,
    Reject: 3,
} as const;

export type ZibalDepositDecision =
    (typeof ZibalDepositDecision)[keyof typeof ZibalDepositDecision];

export const ZibalDepositListSchema = withAccountSelector(
    {
        ...ZibalDateRangeShape,
        ...ZibalPagingShape,
        status: z.int().optional(),
    },
    'required',
);

export const ZibalDepositInquirySchema = withAccountSelector(
    { transactionId: fields.Text },
    'required',
);

export const ZibalDepositDecisionSchema = withAccountSelector(
    {
        transactionId: fields.Text,
        status: z.literal([
            ZibalDepositDecision.Confirm,
            ZibalDepositDecision.Reject,
        ]),
    },
    'required',
);

const ZibalDepositSchema = z.looseObject({
    id: z.string(),
    verifyStatus: fields.Integer,
    amount: fields.RialAmount,
    paymentId: fields.OptionalText,
    sourceIban: fields.OptionalText,
    sourceCard: fields.OptionalText,
    sourceName: fields.OptionalText,
    refCode: fields.OptionalText,
    createdAt: fields.OptionalText,
    verifiedAt: fields.OptionalText,
    rejectedAt: fields.OptionalText,
});

export const ZibalDepositListResponseSchema = z
    .looseObject({
        data: listOf(ZibalDepositSchema),
        hasMore: z.boolean().optional(),
    })
    .transform((response) => ({
        items: response.data,
        hasMore: response.hasMore ?? false,
    }));

export const ZibalDepositResponseSchema = z
    .looseObject({
        data: z.union([ZibalDepositSchema, z.array(ZibalDepositSchema)]),
    })
    .transform(({ data }) => (Array.isArray(data) ? data : [data]));

export const ZibalDepositDecisionResponseSchema = z
    .looseObject({
        data: z
            .looseObject({ refundRequestTrackerId: fields.OptionalText })
            .nullish(),
    })
    .transform(({ data }) => ({
        ...(data?.refundRequestTrackerId && {
            refundTrackerId: data.refundRequestTrackerId,
        }),
    }));

export type ZibalDepositListInput = z.input<typeof ZibalDepositListSchema>;
export type ZibalDepositInquiryInput = z.input<
    typeof ZibalDepositInquirySchema
>;
export type ZibalDepositDecisionInput = z.input<
    typeof ZibalDepositDecisionSchema
>;
export type ZibalDeposit = z.output<typeof ZibalDepositSchema>;
export type ZibalDepositPage = z.output<typeof ZibalDepositListResponseSchema>;
export type ZibalDepositDecisionResult = z.output<
    typeof ZibalDepositDecisionResponseSchema
>;
