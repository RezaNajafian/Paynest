import { PaynestError } from './paynest.error';

export interface ValidationIssue {
    readonly path: string;
    readonly message: string;
}

export class PaynestValidationError extends PaynestError {
    override readonly name: string = 'PaynestValidationError';
    readonly issues: ReadonlyArray<ValidationIssue>;

    constructor(
        message: string,
        options: {
            issues?: ReadonlyArray<ValidationIssue>;
            detail?: string;
        } = {},
    ) {
        super(options.detail ? `${message}\n${options.detail}` : message);
        this.issues = options.issues ?? [];
    }
}
