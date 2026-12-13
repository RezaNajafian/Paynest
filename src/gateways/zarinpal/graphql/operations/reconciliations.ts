import * as z from 'zod';

import { fields } from '../../../../core/schema';

export const ZarinpalReconciliationFilter = {
    All: 'ALL',
    Paid: 'PAID',
} as const;

export const ZarinpalReconciliationQuerySchema = z.strictObject({
    terminalId: fields.Text,
    filter: z.enum(ZarinpalReconciliationFilter).optional(),
    id: fields.Text.optional(),
    referenceId: fields.Text.optional(),
    createdFrom: fields.DateInput.optional(),
    createdTo: fields.DateInput.optional(),
});

const ZarinpalReconciliationSchema = z
    .looseObject({
        id: z.string(),
        status: fields.OptionalText,
        amount: fields.Integer.nullish(),
        payable_at: fields.OptionalText,
        reference_id: fields.OptionalText,
        reconciled_at: fields.OptionalText,
    })
    .transform((item) => ({
        id: item.id,
        status: item.status,
        amount: item.amount ?? undefined,
        payableAt: item.payable_at,
        referenceId: item.reference_id,
        reconciledAt: item.reconciled_at,
    }));

export const ZarinpalReconciliationsResponseSchema = z
    .looseObject({ resource: z.array(ZarinpalReconciliationSchema).nullish() })
    .transform((data) => data.resource ?? []);

export const ZARINPAL_RECONCILIATIONS_DOCUMENT = `query Reconciliations($terminal_id: ID, $filter: ReconciliationStatusEnum, $id: ID, $reference_id: String, $created_from_date: DateTime, $created_to_date: DateTime) {
  resource: Reconciliation(terminal_id: $terminal_id, filter: $filter, id: $id, reference_id: $reference_id, created_from_date: $created_from_date, created_to_date: $created_to_date) {
    id status amount payable_at reference_id reconciled_at
  }
}`;

export type ZarinpalReconciliationQuery = z.input<
    typeof ZarinpalReconciliationQuerySchema
>;
export type ZarinpalReconciliation = z.output<
    typeof ZarinpalReconciliationSchema
>;
