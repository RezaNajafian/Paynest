import { ZibalApiClient, type ZibalApiOptions } from '../shared';
import { ZibalAccounts } from './resources/accounts';
import { ZibalCheckouts } from './resources/checkouts';
import { ZibalDeposits } from './resources/deposits';

export class ZibalEBank {
    readonly accounts: ZibalAccounts;
    readonly checkouts: ZibalCheckouts;
    readonly deposits: ZibalDeposits;

    constructor(options: ZibalApiOptions | ZibalApiClient) {
        const api =
            options instanceof ZibalApiClient
                ? options
                : new ZibalApiClient(options);

        this.accounts = new ZibalAccounts(api);
        this.checkouts = new ZibalCheckouts(api);
        this.deposits = new ZibalDeposits(api);
    }
}
