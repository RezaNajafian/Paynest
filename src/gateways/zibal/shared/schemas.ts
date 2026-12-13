import * as z from 'zod';

import { fields } from '../../../core/schema';

export const ZibalAccountSelectorShape = {
    accountId: fields.Text.max(64).optional(),
    accountNumber: fields.Text.max(64).optional(),
};

export function withAccountSelector<Shape extends z.ZodRawShape>(
    shape: Shape,
    selection: 'required' | 'optional',
) {
    return z
        .strictObject({ ...ZibalAccountSelectorShape, ...shape })
        .superRefine((input, context) => {
            const accountId =
                'accountId' in input ? input.accountId : undefined;
            const accountNumber =
                'accountNumber' in input ? input.accountNumber : undefined;

            if (accountId !== undefined && accountNumber !== undefined) {
                context.addIssue({
                    code: 'custom',
                    path: ['accountNumber'],
                    message: 'Send accountId or accountNumber, not both',
                });
            }

            if (
                selection === 'required' &&
                accountId === undefined &&
                accountNumber === undefined
            ) {
                context.addIssue({
                    code: 'custom',
                    path: ['accountId'],
                    message: 'Send accountId or accountNumber',
                });
            }
        });
}

export const ZibalDateRangeShape = {
    fromDate: fields.DateInput,
    toDate: fields.DateInput,
};

export const ZibalPagingShape = {
    page: fields.Page,
    size: fields.PageSize,
};

export const ZibalSubMerchantRefSchema = z.looseObject({
    id: fields.OptionalIdentifier,
    bankAccount: fields.OptionalText,
    name: fields.OptionalText,
    status: fields.Integer.nullish(),
});

export function listOf<Item extends z.ZodType>(item: Item) {
    return z
        .array(item)
        .nullish()
        .transform((items) => items ?? []);
}
