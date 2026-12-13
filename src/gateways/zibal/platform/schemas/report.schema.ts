import * as z from 'zod';

import { fields } from '../../../../core/schema';
import {
    listOf,
    ZibalPagingShape,
    ZibalSubMerchantRefSchema,
} from '../../shared';

const SubMerchantFilterSchema = z
    .strictObject({
        id: fields.Text.optional(),
        bankAccount: fields.Iban.optional(),
    })
    .refine(
        (filter) => filter.id !== undefined || filter.bankAccount !== undefined,
        {
            error: 'Send id or bankAccount',
        },
    );

export const ZibalSettlementListSchema = z.strictObject({
    ...ZibalPagingShape,
    fromDate: fields.DateInput.optional(),
    toDate: fields.DateInput.optional(),
    subMerchants: z.array(SubMerchantFilterSchema).optional(),
    transactionTrackId: z.int().positive().optional(),
    verbose: z.boolean().optional(),
});

export const ZibalSettlementQueueSchema = z.strictObject({
    subMerchants: z.array(SubMerchantFilterSchema).optional(),
    verbose: z.boolean().optional(),
});

export const ZibalSettlementInquirySchema = z.strictObject({
    walletId: fields.Text,
    checkoutRequestId: fields.Text.optional(),
    uniqueCode: fields.Text.optional(),
});

export const ZibalTransactionReportSchema = z.strictObject({
    ...ZibalPagingShape,
    merchantId: fields.Text,
    fromDate: fields.DateInput.optional(),
    toDate: fields.DateInput.optional(),
    verbose: z.boolean().optional(),
    trackId: z.int().positive().optional(),
    status: z.int().optional(),
    orderId: fields.Text.optional(),
    mobile: fields.Mobile.optional(),
    amount: fields.PositiveAmount.optional(),
    cardNumber: fields.Text.optional(),
});

const ZibalSettlementDetailSchema = z.looseObject({
    id: fields.OptionalIdentifier,
    createdAt: fields.OptionalText,
    amount: fields.RialAmount,
    type: fields.Integer.nullish(),
    transactionId: fields.OptionalIdentifier,
    transactionOrderId: fields.OptionalIdentifier,
    subMerchant: ZibalSubMerchantRefSchema.nullish(),
    checkoutRequestId: fields.OptionalIdentifier,
    uniqueCode: fields.OptionalText,
});

export const ZibalSettlementSchema = z.looseObject({
    amount: fields.RialAmount,
    status: fields.Integer.nullish(),
    type: fields.Integer.nullish(),
    refNumber: fields.OptionalText,
    settlementDate: fields.OptionalText,
    subMerchant: ZibalSubMerchantRefSchema.nullish(),
    details: listOf(ZibalSettlementDetailSchema),
});

const ZibalQueuedSettlementSchema = z.looseObject({
    amount: fields.RialAmount,
    wage: fields.RialAmount.nullish(),
    predictedCheckoutDate: fields.OptionalText,
    subMerchant: ZibalSubMerchantRefSchema.nullish(),
    details: listOf(ZibalSettlementDetailSchema),
});

export const ZibalTransactionSchema = z.looseObject({
    trackId: fields.Integer,
    amount: fields.RialAmount,
    status: fields.Integer.nullish(),
    orderId: fields.OptionalIdentifier,
    paidAt: fields.OptionalText,
    refNumber: fields.OptionalIdentifier,
    mobile: fields.OptionalText,
    cardNumber: fields.OptionalText,
    multiplexingInfos: listOf(
        z.looseObject({
            id: fields.OptionalIdentifier,
            bankAccount: fields.OptionalText,
            amount: fields.RialAmount,
        }),
    ),
});

export const ZibalSettlementListResponseSchema = z
    .looseObject({
        data: listOf(ZibalSettlementSchema),
        total: fields.Integer.optional(),
    })
    .transform((response) => ({
        items: response.data,
        total: response.total ?? response.data.length,
    }));

export const ZibalSettlementQueueResponseSchema = z
    .looseObject({ data: listOf(ZibalQueuedSettlementSchema) })
    .transform((response) => response.data);

export const ZibalSettlementInquiryResponseSchema = z
    .looseObject({ data: z.unknown() })
    .transform((response) => response.data);

export const ZibalTransactionReportResponseSchema = z
    .looseObject({
        data: listOf(ZibalTransactionSchema),
        total: fields.Integer.optional(),
        sum: fields.RialAmount.optional(),
    })
    .transform((response) => ({
        items: response.data,
        total: response.total ?? response.data.length,
        ...(response.sum && { sum: response.sum }),
    }));

export type ZibalSettlementListInput = z.input<
    typeof ZibalSettlementListSchema
>;
export type ZibalSettlementQueueInput = z.input<
    typeof ZibalSettlementQueueSchema
>;
export type ZibalSettlementInquiryInput = z.input<
    typeof ZibalSettlementInquirySchema
>;
export type ZibalTransactionReportInput = z.input<
    typeof ZibalTransactionReportSchema
>;
export type ZibalSettlement = z.output<typeof ZibalSettlementSchema>;
export type ZibalSettlementPage = z.output<
    typeof ZibalSettlementListResponseSchema
>;
export type ZibalQueuedSettlement = z.output<
    typeof ZibalQueuedSettlementSchema
>;
export type ZibalTransaction = z.output<typeof ZibalTransactionSchema>;
export type ZibalTransactionPage = z.output<
    typeof ZibalTransactionReportResponseSchema
>;
