import { GatewayError, type GatewayErrorContext } from './gateway.error';

export interface GatewayRejection {
    readonly code: number;
    readonly reason: string;
    readonly message: string;
}

export class GatewayRejectedError extends GatewayError {
    override readonly name: string = 'GatewayRejectedError';
    readonly code: number;
    readonly reason: string;

    constructor(context: GatewayErrorContext, rejection: GatewayRejection) {
        super(
            context,
            `Rejected with code ${rejection.code} (${rejection.reason}): ${rejection.message}`,
        );
        this.code = rejection.code;
        this.reason = rejection.reason;
    }
}
