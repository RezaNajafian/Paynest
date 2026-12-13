import * as z from 'zod';

import { fields } from '../../../../core/schema';

export const ZarinpalSessionFilter = {
    Paid: 'PAID',
} as const;

export const ZarinpalSessionQuerySchema = z.strictObject({
    terminalId: fields.Text,
    filter: z
        .string()
        .regex(/^[A-Z][A-Z_]*$/u, 'Expected a filter such as PAID')
        .optional(),
    id: fields.Text.optional(),
    referenceId: fields.Text.optional(),
    cardPan: fields.Text.optional(),
    rrn: fields.Text.optional(),
    description: fields.Text.optional(),
    mobile: fields.Mobile.optional(),
    email: fields.Email.optional(),
});

const ZarinpalSessionTrySchema = z.looseObject({
    id: fields.OptionalIdentifier,
    payment_id: fields.OptionalIdentifier,
    payer_ip: fields.OptionalText,
    status: fields.OptionalText,
    rrn: fields.OptionalIdentifier,
    card_pan: fields.OptionalText,
    created_at: fields.OptionalText,
});

const ZarinpalSessionSchema = z
    .looseObject({
        id: z.string(),
        status: fields.OptionalText,
        amount: fields.Integer.nullish(),
        fee: fields.Integer.nullish(),
        description: fields.OptionalText,
        created_at: fields.OptionalText,
        session_tries: z.array(ZarinpalSessionTrySchema).nullish(),
    })
    .transform((session) => ({
        id: session.id,
        status: session.status,
        amount: session.amount ?? undefined,
        fee: session.fee ?? undefined,
        description: session.description,
        createdAt: session.created_at,
        tries: (session.session_tries ?? []).map((attempt) => ({
            id: attempt.id,
            paymentId: attempt.payment_id,
            payerIp: attempt.payer_ip,
            status: attempt.status,
            rrn: attempt.rrn,
            cardPan: attempt.card_pan,
            createdAt: attempt.created_at,
        })),
    }));

export const ZarinpalSessionsResponseSchema = z
    .looseObject({ Session: z.array(ZarinpalSessionSchema).nullish() })
    .transform((data) => data.Session ?? []);

export function zarinpalSessionsDocument(filter: string | undefined): string {
    const filterArgument = filter ? `, filter: ${filter}` : '';

    return `query Sessions($terminal_id: ID, $id: ID, $reference_id: String, $card_pan: String, $rrn: String, $description: String, $mobile: CellNumber, $email: String) {
  Session(terminal_id: $terminal_id, id: $id, reference_id: $reference_id, card_pan: $card_pan, rrn: $rrn, description: $description, mobile: $mobile, email: $email${filterArgument}) {
    id status amount fee description created_at
    session_tries { id payment_id payer_ip status rrn card_pan created_at }
  }
}`;
}

export type ZarinpalSessionQuery = z.input<typeof ZarinpalSessionQuerySchema>;
export type ZarinpalSession = z.output<typeof ZarinpalSessionSchema>;
