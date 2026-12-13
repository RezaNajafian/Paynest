import type * as z from 'zod';

import type { CallOptions } from '../../../core/gateway';
import { parseInput } from '../../../core/schema';
import {
    ZARINPAL_BANK_ACCOUNT_ADD_DOCUMENT,
    ZARINPAL_BANK_ACCOUNTS_DOCUMENT,
    type ZarinpalBankAccount,
    type ZarinpalBankAccountAddInput,
    ZarinpalBankAccountAddResponseSchema,
    ZarinpalBankAccountAddSchema,
    ZarinpalBankAccountsResponseSchema,
} from './operations/bank-accounts';
import {
    ZARINPAL_RECONCILIATIONS_DOCUMENT,
    type ZarinpalReconciliation,
    type ZarinpalReconciliationQuery,
    ZarinpalReconciliationQuerySchema,
    ZarinpalReconciliationsResponseSchema,
} from './operations/reconciliations';
import {
    type ZarinpalSession,
    type ZarinpalSessionQuery,
    ZarinpalSessionQuerySchema,
    ZarinpalSessionsResponseSchema,
    zarinpalSessionsDocument,
} from './operations/sessions';
import {
    ZARINPAL_TERMINAL_ADD_DOCUMENT,
    ZARINPAL_TERMINALS_DOCUMENT,
    type ZarinpalTerminal,
    type ZarinpalTerminalAddInput,
    ZarinpalTerminalAddResponseSchema,
    ZarinpalTerminalAddSchema,
    ZarinpalTerminalsResponseSchema,
} from './operations/terminals';
import {
    ZarinpalGraphqlClient,
    type ZarinpalGraphqlOptions,
} from './zarinpal-graphql.client';

export class ZarinpalGraphql {
    readonly #client: ZarinpalGraphqlClient;

    constructor(options: ZarinpalGraphqlOptions | ZarinpalGraphqlClient) {
        this.#client =
            options instanceof ZarinpalGraphqlClient
                ? options
                : new ZarinpalGraphqlClient(options);
    }

    sessions(
        query: ZarinpalSessionQuery,
        options?: CallOptions,
    ): Promise<ZarinpalSession[]> {
        const { filter, ...input } = parseInput(
            ZarinpalSessionQuerySchema,
            query,
            'Zarinpal session query',
        );

        return this.#client.send(
            {
                operation: 'graphql.sessions',
                document: zarinpalSessionsDocument(filter),
                variables: {
                    terminal_id: input.terminalId,
                    id: input.id,
                    reference_id: input.referenceId,
                    card_pan: input.cardPan,
                    rrn: input.rrn,
                    description: input.description,
                    mobile: input.mobile,
                    email: input.email,
                },
                schema: ZarinpalSessionsResponseSchema,
                retry: true,
            },
            options,
        );
    }

    reconciliations(
        query: ZarinpalReconciliationQuery,
        options?: CallOptions,
    ): Promise<ZarinpalReconciliation[]> {
        const input = parseInput(
            ZarinpalReconciliationQuerySchema,
            query,
            'Zarinpal reconciliation query',
        );

        return this.#client.send(
            {
                operation: 'graphql.reconciliations',
                document: ZARINPAL_RECONCILIATIONS_DOCUMENT,
                variables: {
                    terminal_id: input.terminalId,
                    filter: input.filter,
                    id: input.id,
                    reference_id: input.referenceId,
                    created_from_date: input.createdFrom,
                    created_to_date: input.createdTo,
                },
                schema: ZarinpalReconciliationsResponseSchema,
                retry: true,
            },
            options,
        );
    }

    bankAccounts(options?: CallOptions): Promise<ZarinpalBankAccount[]> {
        return this.#client.send(
            {
                operation: 'graphql.bankAccounts',
                document: ZARINPAL_BANK_ACCOUNTS_DOCUMENT,
                schema: ZarinpalBankAccountsResponseSchema,
                retry: true,
            },
            options,
        );
    }

    addBankAccount(
        input: ZarinpalBankAccountAddInput,
        options?: CallOptions,
    ): Promise<ZarinpalBankAccount> {
        const account = parseInput(
            ZarinpalBankAccountAddSchema,
            input,
            'Zarinpal bank account',
        );

        return this.#client.send(
            {
                operation: 'graphql.addBankAccount',
                document: ZARINPAL_BANK_ACCOUNT_ADD_DOCUMENT,
                variables: {
                    iban: account.iban,
                    is_legal: account.isLegal,
                    type: account.type,
                },
                schema: ZarinpalBankAccountAddResponseSchema,
                retry: false,
            },
            options,
        );
    }

    terminals(options?: CallOptions): Promise<ZarinpalTerminal[]> {
        return this.#client.send(
            {
                operation: 'graphql.terminals',
                document: ZARINPAL_TERMINALS_DOCUMENT,
                schema: ZarinpalTerminalsResponseSchema,
                retry: true,
            },
            options,
        );
    }

    addTerminal(
        input: ZarinpalTerminalAddInput,
        options?: CallOptions,
    ): Promise<ZarinpalTerminal> {
        const terminal = parseInput(
            ZarinpalTerminalAddSchema,
            input,
            'Zarinpal terminal',
        );

        return this.#client.send(
            {
                operation: 'graphql.addTerminal',
                document: ZARINPAL_TERMINAL_ADD_DOCUMENT,
                variables: {
                    mcc_id: terminal.mccId,
                    bank_account_id: terminal.bankAccountId,
                    domain: terminal.domain,
                    support_phone: terminal.supportPhone,
                    name: terminal.name,
                },
                schema: ZarinpalTerminalAddResponseSchema,
                retry: false,
            },
            options,
        );
    }

    query<Schema extends z.ZodType>(
        document: string,
        schema: Schema,
        variables?: Readonly<Record<string, unknown>>,
        options?: CallOptions,
    ): Promise<z.output<Schema>> {
        return this.#client.send(
            {
                operation: 'graphql.query',
                document,
                schema,
                retry: false,
                ...(variables && { variables }),
            },
            options,
        );
    }
}
