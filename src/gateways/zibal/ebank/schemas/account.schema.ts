import * as z from 'zod';

import { fields } from '../../../../core/schema';
import {
    listOf,
    withAccountSelector,
    ZibalDateRangeShape,
    ZibalPagingShape,
} from '../../shared';

export const ZibalAccountListSchema = z.strictObject({
    activeAccounts: z.boolean().optional(),
});

export const ZibalBalanceInquirySchema = withAccountSelector(
    { update: z.boolean().optional() },
    'optional',
);

export const ZibalStatementListSchema = withAccountSelector(
    {
        ...ZibalDateRangeShape,
        ...ZibalPagingShape,
        update: z.boolean().optional(),
    },
    'required',
);

const ZibalBankAccountSchema = z.looseObject({
    accountId: z.string(),
    accountName: fields.OptionalText,
    accountNumber: fields.OptionalText,
    accountIban: fields.OptionalText,
    status: fields.Integer.nullish(),
});

export const ZibalAccountListResponseSchema = z
    .looseObject({
        data: listOf(ZibalBankAccountSchema),
        total: fields.Integer.optional(),
    })
    .transform((response) => ({
        items: response.data,
        total: response.total ?? response.data.length,
    }));

export const ZibalBalanceResponseSchema = z
    .looseObject({
        balance: fields.RialAmount,
        balanceUpdatedAt: fields.OptionalText,
    })
    .transform((response) => ({
        balance: response.balance,
        updatedAt: response.balanceUpdatedAt,
    }));

const ZibalStatementEntrySchema = z.looseObject({
    side: fields.Integer,
    amount: fields.RialAmount,
    balance: fields.Integer,
    type: fields.Integer,
    date: fields.OptionalText,
    relatedIban: fields.OptionalText,
    relatedCard: fields.OptionalText,
    paymentId: fields.OptionalText,
    rawDescription: fields.OptionalText,
    recordNumber: fields.OptionalIdentifier,
});

export const ZibalStatementResponseSchema = z
    .looseObject({
        data: listOf(ZibalStatementEntrySchema),
        hasMore: z.boolean().optional(),
    })
    .transform((response) => ({
        items: response.data,
        hasMore: response.hasMore ?? false,
    }));

export type ZibalAccountListInput = z.input<typeof ZibalAccountListSchema>;
export type ZibalBalanceInquiryInput = z.input<
    typeof ZibalBalanceInquirySchema
>;
export type ZibalStatementListInput = z.input<typeof ZibalStatementListSchema>;
export type ZibalBankAccountList = z.output<
    typeof ZibalAccountListResponseSchema
>;
export type ZibalBalance = z.output<typeof ZibalBalanceResponseSchema>;
export type ZibalStatementPage = z.output<typeof ZibalStatementResponseSchema>;
