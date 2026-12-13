import type { CallOptions } from '../../../../core/gateway';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import {
    type ZibalDeposit,
    type ZibalDepositDecisionInput,
    ZibalDepositDecisionResponseSchema,
    type ZibalDepositDecisionResult,
    ZibalDepositDecisionSchema,
    type ZibalDepositInquiryInput,
    ZibalDepositInquirySchema,
    type ZibalDepositListInput,
    ZibalDepositListResponseSchema,
    ZibalDepositListSchema,
    type ZibalDepositPage,
    ZibalDepositResponseSchema,
} from '../schemas';
import { ZIBAL_EBANK_PATHS } from '../zibal-ebank.constants';

export class ZibalDeposits {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    list(
        input: ZibalDepositListInput,
        options?: CallOptions,
    ): Promise<ZibalDepositPage> {
        return this.#api.send(
            {
                operation: 'deposit.list',
                path: ZIBAL_EBANK_PATHS.depositList,
                schema: ZibalDepositListResponseSchema,
                query: parseInput(
                    ZibalDepositListSchema,
                    input,
                    'Zibal deposit list',
                ),
                retry: true,
            },
            options,
        );
    }

    inquire(
        input: ZibalDepositInquiryInput,
        options?: CallOptions,
    ): Promise<ZibalDeposit[]> {
        return this.#api.send(
            {
                operation: 'deposit.inquire',
                path: ZIBAL_EBANK_PATHS.depositInquire,
                schema: ZibalDepositResponseSchema,
                query: parseInput(
                    ZibalDepositInquirySchema,
                    input,
                    'Zibal deposit inquiry',
                ),
                retry: true,
            },
            options,
        );
    }

    decide(
        input: ZibalDepositDecisionInput,
        options?: CallOptions,
    ): Promise<ZibalDepositDecisionResult> {
        return this.#api.send(
            {
                operation: 'deposit.decide',
                path: ZIBAL_EBANK_PATHS.depositDecide,
                schema: ZibalDepositDecisionResponseSchema,
                body: parseInput(
                    ZibalDepositDecisionSchema,
                    input,
                    'Zibal deposit decision',
                ),
                retry: false,
            },
            options,
        );
    }
}
