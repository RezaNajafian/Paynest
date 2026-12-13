import * as z from 'zod';

import { fields } from '../../../../core/schema';

export const ZarinpalTerminalAddSchema = z.strictObject({
    mccId: fields.Text,
    bankAccountId: fields.Text,
    domain: fields.Text.max(255),
    supportPhone: fields.Mobile,
    name: fields.Text.max(255),
});

const ZarinpalTerminalSchema = z
    .looseObject({
        id: z.string(),
        status: fields.OptionalText,
        name: fields.OptionalText,
        domain: fields.OptionalText,
        key: fields.OptionalText,
        logo: fields.OptionalText,
        mcc_id: fields.OptionalIdentifier,
        support_phone: fields.OptionalText,
        preferred_bank_account_id: fields.OptionalIdentifier,
        created_at: fields.OptionalText,
        updated_at: fields.OptionalText,
    })
    .transform((terminal) => ({
        id: terminal.id,
        status: terminal.status,
        name: terminal.name,
        domain: terminal.domain,
        merchantId: terminal.key,
        logo: terminal.logo,
        mccId: terminal.mcc_id,
        supportPhone: terminal.support_phone,
        bankAccountId: terminal.preferred_bank_account_id,
        createdAt: terminal.created_at,
        updatedAt: terminal.updated_at,
    }));

export const ZarinpalTerminalsResponseSchema = z
    .looseObject({ Terminals: z.array(ZarinpalTerminalSchema).nullish() })
    .transform((data) => data.Terminals ?? []);

export const ZarinpalTerminalAddResponseSchema = z
    .looseObject({ TerminalAdd: ZarinpalTerminalSchema })
    .transform((data) => data.TerminalAdd);

const TERMINAL_FIELDS =
    'id status name domain key logo mcc_id support_phone preferred_bank_account_id created_at updated_at';

export const ZARINPAL_TERMINALS_DOCUMENT = `query Terminals {
  Terminals { ${TERMINAL_FIELDS} }
}`;

export const ZARINPAL_TERMINAL_ADD_DOCUMENT = `mutation TerminalAdd($mcc_id: ID!, $domain: String!, $support_phone: CellNumber!, $name: String!, $bank_account_id: ID!) {
  TerminalAdd(mcc_id: $mcc_id, domain: $domain, support_phone: $support_phone, name: $name, bank_account_id: $bank_account_id) { ${TERMINAL_FIELDS} }
}`;

export type ZarinpalTerminalAddInput = z.input<
    typeof ZarinpalTerminalAddSchema
>;
export type ZarinpalTerminal = z.output<typeof ZarinpalTerminalSchema>;
