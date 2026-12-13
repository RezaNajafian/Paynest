import type { CallOptions } from '../../../../core/gateway';
import { parseInput } from '../../../../core/schema';
import type { ZibalApiClient } from '../../shared';
import {
    type ZibalSubMerchant,
    ZibalSubMerchantCallbackSchema,
    type ZibalSubMerchantCreateInput,
    ZibalSubMerchantCreateSchema,
    type ZibalSubMerchantEditInput,
    ZibalSubMerchantEditSchema,
    type ZibalSubMerchantListInput,
    ZibalSubMerchantListResponseSchema,
    ZibalSubMerchantListSchema,
    type ZibalSubMerchantPage,
    ZibalSubMerchantResponseSchema,
} from '../schemas';
import { ZIBAL_PLATFORM_PATHS } from '../zibal-platform.constants';

export class ZibalSubMerchants {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    create(
        input: ZibalSubMerchantCreateInput,
        options?: CallOptions,
    ): Promise<ZibalSubMerchant> {
        return this.#api.send(
            {
                operation: 'subMerchant.create',
                path: ZIBAL_PLATFORM_PATHS.subMerchantCreate,
                schema: ZibalSubMerchantResponseSchema,
                body: parseInput(
                    ZibalSubMerchantCreateSchema,
                    input,
                    'Zibal sub-merchant',
                ),
                retry: false,
            },
            options,
        );
    }

    edit(
        input: ZibalSubMerchantEditInput,
        options?: CallOptions,
    ): Promise<ZibalSubMerchant> {
        return this.#api.send(
            {
                operation: 'subMerchant.edit',
                path: ZIBAL_PLATFORM_PATHS.subMerchantEdit,
                schema: ZibalSubMerchantResponseSchema,
                body: parseInput(
                    ZibalSubMerchantEditSchema,
                    input,
                    'Zibal sub-merchant',
                ),
                retry: false,
            },
            options,
        );
    }

    list(
        input: ZibalSubMerchantListInput = {},
        options?: CallOptions,
    ): Promise<ZibalSubMerchantPage> {
        return this.#api.send(
            {
                operation: 'subMerchant.list',
                path: ZIBAL_PLATFORM_PATHS.subMerchantList,
                schema: ZibalSubMerchantListResponseSchema,
                body: parseInput(
                    ZibalSubMerchantListSchema,
                    input,
                    'Zibal sub-merchant list',
                ),
                retry: true,
            },
            options,
        );
    }

    parseCallback(body: unknown): ZibalSubMerchant {
        return parseInput(
            ZibalSubMerchantCallbackSchema,
            body,
            'Zibal sub-merchant callback',
        );
    }
}
