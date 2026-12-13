import * as z from 'zod';

import { fields } from '../../../../core/schema';

export const ZarinpalBankAccountType = {
    Personal: 'PERSONAL',
    Share: 'SHARE',
} as const;

export const ZarinpalBankAccountAddSchema = z.strictObject({
    iban: fields.Iban,
    isLegal: z.boolean(),
    type: z.enum(ZarinpalBankAccountType).optional(),
});

const ZarinpalBankAccountSchema = z
    .looseObject({
        id: z.string(),
        iban: fields.OptionalText,
        name: fields.OptionalText,
        status: fields.OptionalText,
        type: fields.OptionalText,
        is_legal: z.boolean().nullish(),
        holder_name: fields.OptionalText,
        issuing_bank: z
            .looseObject({
                name: fields.OptionalText,
                slug: fields.OptionalText,
            })
            .nullish(),
    })
    .transform((account) => ({
        id: account.id,
        iban: account.iban,
        name: account.name,
        status: account.status,
        type: account.type,
        isLegal: account.is_legal ?? undefined,
        holderName: account.holder_name,
        bank: account.issuing_bank?.slug ?? account.issuing_bank?.name,
    }));

export const ZarinpalBankAccountsResponseSchema = z
    .looseObject({ resource: z.array(ZarinpalBankAccountSchema).nullish() })
    .transform((data) => data.resource ?? []);

export const ZarinpalBankAccountAddResponseSchema = z
    .looseObject({ BankAccountAdd: ZarinpalBankAccountSchema })
    .transform((data) => data.BankAccountAdd);

const BANK_ACCOUNT_FIELDS =
    'id iban name status type is_legal holder_name issuing_bank { name slug }';

export const ZARINPAL_BANK_ACCOUNTS_DOCUMENT = `query BankAccounts {
  resource: BankAccounts { ${BANK_ACCOUNT_FIELDS} }
}`;

export const ZARINPAL_BANK_ACCOUNT_ADD_DOCUMENT = `mutation BankAccountAdd($iban: String!, $is_legal: Boolean!, $type: BankAccountTypeEnum) {
  BankAccountAdd(iban: $iban, is_legal: $is_legal, type: $type) { ${BANK_ACCOUNT_FIELDS} }
}`;

export type ZarinpalBankAccountAddInput = z.input<
    typeof ZarinpalBankAccountAddSchema
>;
export type ZarinpalBankAccount = z.output<typeof ZarinpalBankAccountSchema>;
