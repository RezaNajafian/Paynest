import type { CallOptions, RefundResult } from '../../../../core/gateway';
import { type Money, rial, toRials } from '../../../../core/money';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import { ZIBAL } from '../../zibal.constants';
import {
    type ZibalRefundCreateResponse,
    ZibalRefundCreateResponseSchema,
    ZibalRefundCreateSchema,
    type ZibalRefundInput,
    type ZibalRefundInquiry,
    type ZibalRefundInquiryInput,
    ZibalRefundInquiryResponseSchema,
    ZibalRefundInquirySchema,
    type ZibalRefundListInput,
    ZibalRefundListResponseSchema,
    ZibalRefundListSchema,
    type ZibalRefundPage,
} from '../schemas';
import { ZIBAL_PLATFORM_PATHS } from '../zibal-platform.constants';

export interface ZibalRefundPart {
    readonly refundId: string;
    readonly amount: Money;
    readonly fee: Money;
    readonly predictedAt?: string;
}

export interface ZibalRefundResult extends RefundResult<ZibalRefundCreateResponse> {
    readonly remaining?: Money;
    readonly parts: ReadonlyArray<ZibalRefundPart>;
}

export class ZibalRefunds {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    async create(
        input: ZibalRefundInput,
        options?: CallOptions,
    ): Promise<ZibalRefundResult> {
        const { reference, amount, ...rest } = parseInput(
            ZibalRefundCreateSchema,
            input,
            'Zibal refund',
        );
        const response = await this.#api.send(
            {
                operation: 'refund',
                path: ZIBAL_PLATFORM_PATHS.refund,
                schema: ZibalRefundCreateResponseSchema,
                body: {
                    ...rest,
                    trackId: reference,
                    ...(amount && { amount: toRials(amount) }),
                },
                retry: false,
            },
            options,
        );
        const data = response.data;

        return {
            gateway: ZIBAL,
            reference: String(reference),
            reversed: data?.reversed ?? false,
            ...(data?.remaining && { remaining: data.remaining }),
            parts: (data?.split ?? []).map((part) => ({
                refundId: part.refundId ?? '',
                amount: part.amount,
                fee: part.wageAmount ?? rial(0),
                predictedAt: part.predictedTime,
            })),
            raw: response,
        };
    }

    inquire(
        input: ZibalRefundInquiryInput,
        options?: CallOptions,
    ): Promise<ZibalRefundInquiry> {
        const { refundId, reference } = parseInput(
            ZibalRefundInquirySchema,
            input,
            'Zibal refund inquiry',
        );

        return this.#api.send(
            {
                operation: 'refund.inquire',
                path: ZIBAL_PLATFORM_PATHS.refundInquiry,
                schema: ZibalRefundInquiryResponseSchema,
                body: { refundId, transactionTrackId: reference },
                retry: true,
            },
            options,
        );
    }

    list(
        input: ZibalRefundListInput = {},
        options?: CallOptions,
    ): Promise<ZibalRefundPage> {
        return this.#api.send(
            {
                operation: 'refund.list',
                path: ZIBAL_PLATFORM_PATHS.refundList,
                schema: ZibalRefundListResponseSchema,
                body: parseInput(
                    ZibalRefundListSchema,
                    input,
                    'Zibal refund list',
                ),
                retry: true,
            },
            options,
        );
    }
}
