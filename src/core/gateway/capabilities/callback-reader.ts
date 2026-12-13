import type { CallbackInput, CallbackPayload } from '../types';

export interface CallbackReader<
    Payload extends CallbackPayload = CallbackPayload,
> {
    parseCallback(input: CallbackInput): Payload;
}
