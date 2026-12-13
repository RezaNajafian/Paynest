export type CallbackInput =
    | URLSearchParams
    | Readonly<Record<string, unknown>>
    | string;

export interface CallbackPayload {
    readonly gateway: string;
    readonly reference: string;
    readonly reportedSuccess: boolean;
    readonly orderId?: string;
}
