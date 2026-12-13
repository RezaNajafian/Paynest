import { GatewayError } from './gateway.error';

export class GatewayResponseError extends GatewayError {
    override readonly name: string = 'GatewayResponseError';
}
