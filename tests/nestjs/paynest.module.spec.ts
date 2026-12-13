import { describe, expect, test } from 'bun:test';

import { Injectable, Module, type Type } from '@nestjs/common';
import { NestApplicationContextOptions } from '@nestjs/common/interfaces/nest-application-context-options.interface.js';
import { NestFactory } from '@nestjs/core';

import { Paynest, UnknownGatewayError } from '../../src';
import { ZarinpalGateway } from '../../src/gateways/zarinpal';
import { ZibalGateway } from '../../src/gateways/zibal';
import {
    getGatewayToken,
    InjectGateway,
    InjectPaynest,
    PaynestModule,
} from '../../src/nestjs';
import { SAMPLES, rejectionOf } from '../helpers/mock-fetch';

@Injectable()
class CheckoutService {
    constructor(
        @InjectPaynest() readonly paynest: Paynest,
        @InjectGateway('zibal') readonly zibal: ZibalGateway,
    ) {}
}

function createGateways() {
    return {
        zibal: new ZibalGateway({ sandbox: true }),
        zarinpal: new ZarinpalGateway({
            merchantId: SAMPLES.zarinpalMerchant,
            sandbox: true,
        }),
    };
}

async function boot(module: Type) {
    const options = new NestApplicationContextOptions();
    options.logger = false;
    options.abortOnError = false;

    return NestFactory.createApplicationContext(module, options);
}

describe('PaynestModule', () => {
    test('forRoot provides Paynest and each gateway by name', async () => {
        const gateways = createGateways();

        @Module({
            imports: [PaynestModule.forRoot({ gateways })],
            providers: [CheckoutService],
        })
        class AppModule {}

        const app = await boot(AppModule);
        const service = app.get(CheckoutService);

        expect(service.zibal).toBe(gateways.zibal);
        expect(service.paynest.get('zarinpal')).toBe(gateways.zarinpal);
        expect(app.get(getGatewayToken('zarinpal'))).toBe(gateways.zarinpal);
        await app.close();
    });

    test('forRootAsync builds gateways from a factory', async () => {
        @Module({
            imports: [
                PaynestModule.forRootAsync({
                    isGlobal: true,
                    gatewayNames: ['zibal'],
                    useFactory: async () => ({ gateways: createGateways() }),
                }),
            ],
            providers: [CheckoutService],
        })
        class AppModule {}

        const app = await boot(AppModule);

        expect(app.get(CheckoutService).zibal).toBeInstanceOf(ZibalGateway);
        await app.close();
    });

    test('fails the bootstrap for an unknown gateway name', async () => {
        @Module({
            imports: [
                PaynestModule.forRootAsync({
                    gatewayNames: ['stripe'],
                    useFactory: () => ({ gateways: createGateways() }),
                }),
            ],
        })
        class AppModule {}

        expect(await rejectionOf(boot(AppModule))).toBeInstanceOf(
            UnknownGatewayError,
        );
    });
});
