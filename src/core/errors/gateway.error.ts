import { PaynestError } from './paynest.error';

export type GatewayOperation = string;

export interface GatewayErrorContext {
    readonly gateway: string;
    readonly operation: GatewayOperation;
}

export class GatewayError extends PaynestError {
    override readonly name: string = 'GatewayError';
    readonly gateway: string;
    readonly operation: GatewayOperation;

    constructor(
        context: GatewayErrorContext,
        message: string,
        options?: ErrorOptions,
    ) {
        super(`[${context.gateway}:${context.operation}] ${message}`, options);
        this.gateway = context.gateway;
        this.operation = context.operation;
    }
}
