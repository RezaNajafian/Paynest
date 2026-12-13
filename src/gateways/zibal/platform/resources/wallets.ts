import { PaynestValidationError } from '../../../../core/errors';
import type { CallOptions } from '../../../../core/gateway';
import type { ZibalApiClient } from '../../shared';
import { type ZibalWallet, ZibalWalletListResponseSchema } from '../schemas';
import { ZIBAL_PLATFORM_PATHS } from '../zibal-platform.constants';

export class ZibalWallets {
    readonly #api: ZibalApiClient;

    constructor(api: ZibalApiClient) {
        this.#api = api;
    }

    list(options?: CallOptions): Promise<ZibalWallet[]> {
        return this.#api.send(
            {
                operation: 'wallet.list',
                path: ZIBAL_PLATFORM_PATHS.walletList,
                schema: ZibalWalletListResponseSchema,
                retry: true,
            },
            options,
        );
    }

    async balance(id: number, options?: CallOptions): Promise<ZibalWallet> {
        if (!Number.isSafeInteger(id) || id <= 0) {
            throw new PaynestValidationError('Expected a positive wallet id');
        }

        const [wallet] = await this.#api.send(
            {
                operation: 'wallet.balance',
                path: ZIBAL_PLATFORM_PATHS.walletBalance,
                schema: ZibalWalletListResponseSchema,
                body: { id },
                retry: true,
            },
            options,
        );

        if (!wallet) {
            throw new PaynestValidationError(`Zibal has no wallet ${id}`);
        }

        return wallet;
    }
}
