import type { DynamicModule } from '@nestjs/common';

import {
    ConfigurableModuleClass,
    OPTIONS_TYPE,
} from './paynest.module-definition';

export class PaynestModule extends ConfigurableModuleClass {
    static override forRoot(options: typeof OPTIONS_TYPE): DynamicModule {
        return super.forRoot({
            ...options,
            gatewayNames:
                options.gatewayNames ?? Object.keys(options.gateways ?? {}),
        });
    }
}
