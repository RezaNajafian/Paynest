import { ZibalApiClient, type ZibalApiOptions } from '../shared';
import { ZibalRefunds } from './resources/refunds';
import { ZibalReports } from './resources/reports';
import { ZibalSubMerchants } from './resources/sub-merchants';
import { ZibalWallets } from './resources/wallets';

export class ZibalPlatform {
    readonly refunds: ZibalRefunds;
    readonly reports: ZibalReports;
    readonly subMerchants: ZibalSubMerchants;
    readonly wallets: ZibalWallets;

    constructor(options: ZibalApiOptions | ZibalApiClient) {
        const api =
            options instanceof ZibalApiClient
                ? options
                : new ZibalApiClient(options);

        this.refunds = new ZibalRefunds(api);
        this.reports = new ZibalReports(api);
        this.subMerchants = new ZibalSubMerchants(api);
        this.wallets = new ZibalWallets(api);
    }
}
