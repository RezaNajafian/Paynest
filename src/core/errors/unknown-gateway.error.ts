import { PaynestError } from './paynest.error';

export class UnknownGatewayError extends PaynestError {
    override readonly name: string = 'UnknownGatewayError';

    constructor(
        readonly gateway: string,
        available: ReadonlyArray<string>,
    ) {
        super(
            `No gateway named "${gateway}". Registered: ${available.join(', ') || 'none'}`,
        );
    }
}
