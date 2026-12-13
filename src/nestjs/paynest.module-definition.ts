import {
    ConfigurableModuleBuilder,
    type DynamicModule,
    type Provider,
} from '@nestjs/common';

import { type GatewayMap, Paynest } from '../paynest';
import { getGatewayToken } from './paynest.tokens';

export interface PaynestModuleOptions<
    Gateways extends GatewayMap = GatewayMap,
> {
    gateways: Gateways;
}

export interface PaynestModuleExtras {
    isGlobal: boolean;
    gatewayNames: ReadonlyArray<string>;
}

export const {
    ConfigurableModuleClass,
    MODULE_OPTIONS_TOKEN: PAYNEST_MODULE_OPTIONS,
    OPTIONS_TYPE,
    ASYNC_OPTIONS_TYPE,
} = new ConfigurableModuleBuilder<PaynestModuleOptions>({
    moduleName: 'Paynest',
})
    .setClassMethodName('forRoot')
    .setExtras<PaynestModuleExtras>(
        { isGlobal: false, gatewayNames: [] },
        (definition, extras) => withPaynestProviders(definition, extras),
    )
    .build();

export type PaynestModuleAsyncOptions = typeof ASYNC_OPTIONS_TYPE;

function withPaynestProviders(
    definition: DynamicModule,
    extras: PaynestModuleExtras,
): DynamicModule {
    const gatewayProviders = extras.gatewayNames.map((name): Provider => ({
        provide: getGatewayToken(name),
        useFactory: (paynest: Paynest) => paynest.resolve(name),
        inject: [Paynest],
    }));

    return {
        ...definition,
        global: extras.isGlobal,
        providers: [
            ...(definition.providers ?? []),
            {
                provide: Paynest,
                useFactory: (options: PaynestModuleOptions) =>
                    new Paynest(options.gateways),
                inject: [PAYNEST_MODULE_OPTIONS],
            },
            ...gatewayProviders,
        ],
        exports: [
            ...(definition.exports ?? []),
            Paynest,
            ...extras.gatewayNames.map(getGatewayToken),
        ],
    };
}
