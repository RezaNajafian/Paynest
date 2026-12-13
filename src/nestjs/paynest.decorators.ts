import { Inject } from '@nestjs/common';

import { Paynest } from '../paynest';
import { getGatewayToken } from './paynest.tokens';

export function InjectPaynest(): PropertyDecorator & ParameterDecorator {
    return Inject(Paynest);
}

export function InjectGateway(
    name: string,
): PropertyDecorator & ParameterDecorator {
    return Inject(getGatewayToken(name));
}
