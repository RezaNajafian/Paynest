import type { CallOptions } from '../../../../core/gateway';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import {
    type ZibalAccountListInput,
    ZibalAccountListResponseSchema,
    ZibalAccountListSchema,
    type ZibalBalance,
    type ZibalBalanceInquiryInput,
    ZibalBalanceInquirySchema,
    ZibalBalanceResponseSchema,
    type ZibalBankAccountList,
    type ZibalStatementListInput,
    ZibalStatementListSchema,
    type ZibalStatementPage,
    ZibalStatementResponseSchema,
} from '../schemas';
import { ZIBAL_EBANK_PATHS } from '../zibal-ebank.constants';

export class ZibalAccounts {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    list(
        input: ZibalAccountListInput = {},
        options?: CallOptions,
    ): Promise<ZibalBankAccountList> {
        return this.#api.send(
            {
                operation: 'account.list',
                path: ZIBAL_EBANK_PATHS.accountList,
                schema: ZibalAccountListResponseSchema,
                query: parseInput(
                    ZibalAccountListSchema,
                    input,
                    'Zibal account list',
                ),
                retry: true,
            },
            options,
        );
    }

    balance(
        input: ZibalBalanceInquiryInput = {},
        options?: CallOptions,
    ): Promise<ZibalBalance> {
        return this.#api.send(
            {
                operation: 'account.balance',
                path: ZIBAL_EBANK_PATHS.balance,
                schema: ZibalBalanceResponseSchema,
                query: parseInput(
                    ZibalBalanceInquirySchema,
                    input,
                    'Zibal balance inquiry',
                ),
                retry: true,
            },
            options,
        );
    }

    statement(
        input: ZibalStatementListInput,
        options?: CallOptions,
    ): Promise<ZibalStatementPage> {
        return this.#api.send(
            {
                operation: 'account.statement',
                path: ZIBAL_EBANK_PATHS.statement,
                schema: ZibalStatementResponseSchema,
                query: parseInput(
                    ZibalStatementListSchema,
                    input,
                    'Zibal statement',
                ),
                retry: true,
            },
            options,
        );
    }
}
