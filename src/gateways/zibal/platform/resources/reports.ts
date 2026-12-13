import type { CallOptions } from '../../../../core/gateway';
import { toRials } from '../../../../core/money';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import {
    type ZibalQueuedSettlement,
    type ZibalSettlementInquiryInput,
    ZibalSettlementInquiryResponseSchema,
    ZibalSettlementInquirySchema,
    type ZibalSettlementListInput,
    ZibalSettlementListResponseSchema,
    ZibalSettlementListSchema,
    type ZibalSettlementPage,
    type ZibalSettlementQueueInput,
    ZibalSettlementQueueResponseSchema,
    ZibalSettlementQueueSchema,
    type ZibalTransactionPage,
    type ZibalTransactionReportInput,
    ZibalTransactionReportResponseSchema,
    ZibalTransactionReportSchema,
} from '../schemas';
import { ZIBAL_PLATFORM_PATHS } from '../zibal-platform.constants';

export class ZibalReports {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    settlements(
        input: ZibalSettlementListInput = {},
        options?: CallOptions,
    ): Promise<ZibalSettlementPage> {
        return this.#api.send(
            {
                operation: 'report.settlements',
                path: ZIBAL_PLATFORM_PATHS.settlementList,
                schema: ZibalSettlementListResponseSchema,
                body: parseInput(
                    ZibalSettlementListSchema,
                    input,
                    'Zibal settlement report',
                ),
                retry: true,
            },
            options,
        );
    }

    settlementQueue(
        input: ZibalSettlementQueueInput = {},
        options?: CallOptions,
    ): Promise<ZibalQueuedSettlement[]> {
        return this.#api.send(
            {
                operation: 'report.settlementQueue',
                path: ZIBAL_PLATFORM_PATHS.settlementQueue,
                schema: ZibalSettlementQueueResponseSchema,
                body: parseInput(
                    ZibalSettlementQueueSchema,
                    input,
                    'Zibal settlement queue',
                ),
                retry: true,
            },
            options,
        );
    }

    settlement(
        input: ZibalSettlementInquiryInput,
        options?: CallOptions,
    ): Promise<unknown> {
        return this.#api.send(
            {
                operation: 'report.settlement',
                path: ZIBAL_PLATFORM_PATHS.settlementInquiry,
                schema: ZibalSettlementInquiryResponseSchema,
                body: parseInput(
                    ZibalSettlementInquirySchema,
                    input,
                    'Zibal settlement inquiry',
                ),
                retry: true,
            },
            options,
        );
    }

    transactions(
        input: ZibalTransactionReportInput,
        options?: CallOptions,
    ): Promise<ZibalTransactionPage> {
        const { amount, ...filters } = parseInput(
            ZibalTransactionReportSchema,
            input,
            'Zibal transaction report',
        );

        return this.#api.send(
            {
                operation: 'report.transactions',
                path: ZIBAL_PLATFORM_PATHS.transactionReport,
                schema: ZibalTransactionReportResponseSchema,
                body: {
                    ...filters,
                    ...(amount && { amount: toRials(amount) }),
                },
                retry: true,
            },
            options,
        );
    }
}
