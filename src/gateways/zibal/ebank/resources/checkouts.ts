import type { CallOptions } from '../../../../core/gateway';
import { toRials } from '../../../../core/money';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import {
    type ZibalCheckout,
    type ZibalCheckoutCancelInput,
    ZibalCheckoutCancelResponseSchema,
    type ZibalCheckoutCancelResult,
    ZibalCheckoutCancelSchema,
    type ZibalCheckoutCreateInput,
    ZibalCheckoutCreateSchema,
    type ZibalCheckoutInquiryInput,
    ZibalCheckoutInquirySchema,
    type ZibalCheckoutListInput,
    ZibalCheckoutListResponseSchema,
    ZibalCheckoutListSchema,
    type ZibalCheckoutPage,
    ZibalCheckoutResponseSchema,
} from '../schemas';
import { ZIBAL_EBANK_PATHS } from '../zibal-ebank.constants';

export class ZibalCheckouts {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    create(
        input: ZibalCheckoutCreateInput,
        options?: CallOptions,
    ): Promise<ZibalCheckout> {
        const { amount, ...body } = parseInput(
            ZibalCheckoutCreateSchema,
            input,
            'Zibal checkout',
        );

        return this.#api.send(
            {
                operation: 'checkout.create',
                path: ZIBAL_EBANK_PATHS.checkoutCreate,
                schema: ZibalCheckoutResponseSchema,
                body: { ...body, amount: toRials(amount) },
                retry: false,
            },
            options,
        );
    }

    inquire(
        input: ZibalCheckoutInquiryInput,
        options?: CallOptions,
    ): Promise<ZibalCheckout> {
        return this.#api.send(
            {
                operation: 'checkout.inquire',
                path: ZIBAL_EBANK_PATHS.checkoutInquire,
                schema: ZibalCheckoutResponseSchema,
                query: parseInput(
                    ZibalCheckoutInquirySchema,
                    input,
                    'Zibal checkout inquiry',
                ),
                retry: true,
            },
            options,
        );
    }

    list(
        input: ZibalCheckoutListInput,
        options?: CallOptions,
    ): Promise<ZibalCheckoutPage> {
        return this.#api.send(
            {
                operation: 'checkout.list',
                path: ZIBAL_EBANK_PATHS.checkoutList,
                schema: ZibalCheckoutListResponseSchema,
                query: parseInput(
                    ZibalCheckoutListSchema,
                    input,
                    'Zibal checkout list',
                ),
                retry: true,
            },
            options,
        );
    }

    cancel(
        input: ZibalCheckoutCancelInput,
        options?: CallOptions,
    ): Promise<ZibalCheckoutCancelResult> {
        return this.#api.send(
            {
                operation: 'checkout.cancel',
                path: ZIBAL_EBANK_PATHS.checkoutCancel,
                schema: ZibalCheckoutCancelResponseSchema,
                body: parseInput(
                    ZibalCheckoutCancelSchema,
                    input,
                    'Zibal checkout cancel',
                ),
                retry: false,
            },
            options,
        );
    }
}
