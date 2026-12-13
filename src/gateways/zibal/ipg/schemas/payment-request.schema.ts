import * as z from 'zod';

import { PaymentRequestShape } from '../../../../core/gateway';
import { isMoney, toRials } from '../../../../core/money';
import { fields } from '../../../../core/schema';
import { ZIBAL_CALLBACK_URL_MAX_LENGTH } from '../../zibal.constants';
import { ZibalFeeMode, ZibalPercentMode } from '../zibal.types';

const ShareSchema = z.union([fields.PositiveAmount, z.int().min(1).max(100)]);
const WagePayerSchema = z.boolean().optional();

const BeneficiarySchema = z.union([
    z.strictObject({
        bankAccount: fields.Iban,
        share: ShareSchema,
        wagePayer: WagePayerSchema,
    }),
    z.strictObject({
        subMerchantId: fields.Text.max(64),
        share: ShareSchema,
        wagePayer: WagePayerSchema,
    }),
]);

export const ZibalPaymentRequestSchema = z
    .strictObject({
        ...PaymentRequestShape,
        callbackUrl: PaymentRequestShape.callbackUrl.max(
            ZIBAL_CALLBACK_URL_MAX_LENGTH,
            `Callback URL must be at most ${ZIBAL_CALLBACK_URL_MAX_LENGTH} characters`,
        ),
        lazy: z.boolean().optional(),
        nationalCode: fields.NationalCode.optional(),
        allowedCards: z.array(fields.CardNumber).min(1).max(100).optional(),
        checkMobileWithCard: z.boolean().optional(),
        feeMode: z
            .literal([ZibalFeeMode.FromTransaction, ZibalFeeMode.FromWallet])
            .optional(),
        percentMode: z
            .literal([
                ZibalPercentMode.FixedAmount,
                ZibalPercentMode.Percentage,
            ])
            .optional(),
        multiplexingInfos: z
            .array(BeneficiarySchema)
            .min(1)
            .max(100)
            .optional(),
    })
    .superRefine((request, context) => {
        if (request.checkMobileWithCard && !request.mobile) {
            context.addIssue({
                code: 'custom',
                path: ['mobile'],
                message: 'checkMobileWithCard needs a mobile',
            });
        }

        if (!request.multiplexingInfos || !isMoney(request.amount)) {
            return;
        }

        const percentage = request.percentMode === ZibalPercentMode.Percentage;
        let sum = 0;

        for (const [index, info] of request.multiplexingInfos.entries()) {
            if (percentage !== (typeof info.share === 'number')) {
                context.addIssue({
                    code: 'custom',
                    path: ['multiplexingInfos', index, 'share'],
                    message: percentage
                        ? 'Percentage mode needs a whole percentage from 1 to 100'
                        : 'Expected an amount such as rial(1000)',
                });
                return;
            }

            sum +=
                typeof info.share === 'number'
                    ? info.share
                    : toRials(info.share);
        }

        const expected = percentage ? 100 : toRials(request.amount);

        if (sum !== expected) {
            context.addIssue({
                code: 'custom',
                path: ['multiplexingInfos'],
                message: percentage
                    ? `Percentages add up to ${sum}, expected 100`
                    : `Shares add up to ${sum} rials, expected ${expected}`,
            });
        }
    })
    .transform(({ multiplexingInfos, ...request }) => ({
        ...request,
        multiplexingInfos: multiplexingInfos?.map(({ share, ...info }) => ({
            ...info,
            amount: typeof share === 'number' ? share : toRials(share),
        })),
    }));
