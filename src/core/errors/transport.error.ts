import { GatewayError, type GatewayErrorContext } from './gateway.error';

export type TransportFailure = 'network' | 'timeout' | 'aborted' | 'http';

export interface TransportErrorDetails {
    readonly failure: TransportFailure;
    readonly status?: number;
    readonly attempts: number;
}

export class GatewayTransportError extends GatewayError {
    override readonly name: string = 'GatewayTransportError';
    readonly failure: TransportFailure;
    readonly status: number | undefined;
    readonly attempts: number;

    constructor(
        context: GatewayErrorContext,
        message: string,
        details: TransportErrorDetails,
        options?: ErrorOptions,
    ) {
        super(context, message, options);
        this.failure = details.failure;
        this.status = details.status;
        this.attempts = details.attempts;
    }

    get retryable(): boolean {
        return (
            this.failure === 'network' ||
            this.failure === 'timeout' ||
            (this.status !== undefined && this.status >= 500)
        );
    }
}
