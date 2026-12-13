import type { GatewayErrorContext } from '../../../core/errors';
import { GatewayResponseError, PaymentReviewError } from '../../../core/errors';
import type { InquiryResult, VerifiedPayment } from '../../../core/gateway';
import { rial } from '../../../core/money';
import { describeZibalStatus } from './codes';
import type { ZibalInquiryResponse, ZibalVerifyResponse } from './schemas';

const VERIFIED_STATUS = 1;

export function toVerifiedPayment<
    Raw extends ZibalVerifyResponse | ZibalInquiryResponse,
>(
    context: GatewayErrorContext,
    reference: string,
    response: Raw,
    alreadyVerified: boolean,
): VerifiedPayment<Raw> {
    if (response.status !== VERIFIED_STATUS) {
        throw new PaymentReviewError(
            context,
            `Zibal confirmed the payment but reported status ${String(response.status)}`,
            { reference, reason: 'unexpected-status', raw: response },
        );
    }

    if (response.amount === undefined || response.amount <= 0) {
        throw new PaymentReviewError(
            context,
            'Zibal confirmed the payment without an amount',
            { reference, reason: 'missing-amount', raw: response },
        );
    }

    return {
        gateway: context.gateway,
        reference,
        status: 'verified',
        alreadyVerified,
        amount: rial(response.amount),
        ...(response.refNumber && { referenceNumber: response.refNumber }),
        ...(response.cardNumber && { cardNumber: response.cardNumber }),
        ...(response.paidAt && { paidAt: response.paidAt }),
        raw: response,
    };
}

export function toInquiryResult(
    context: GatewayErrorContext,
    reference: string,
    response: ZibalInquiryResponse,
): InquiryResult<ZibalInquiryResponse> {
    const code = response.status ?? undefined;
    const status = code === undefined ? undefined : describeZibalStatus(code);

    if (!status) {
        throw new GatewayResponseError(
            context,
            `Unknown Zibal payment status ${String(code)}`,
        );
    }

    return {
        gateway: context.gateway,
        reference,
        status: status.status,
        reason: status.reason,
        code,
        ...(response.amount && { amount: rial(response.amount) }),
        ...(response.refNumber && { referenceNumber: response.refNumber }),
        ...(response.cardNumber && { cardNumber: response.cardNumber }),
        ...(response.paidAt && { paidAt: response.paidAt }),
        ...(response.verifiedAt && { verifiedAt: response.verifiedAt }),
        raw: response,
    };
}
