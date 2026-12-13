import * as z from 'zod';

import { PaymentRequestShape } from '../../../../core/gateway';
import { type Money, toRials } from '../../../../core/money';
import { fields } from '../../../../core/schema';
import { ZARINPAL_DESCRIPTION_MAX_LENGTH } from '../../zarinpal.constants';
import type { ZarinpalCart } from '../zarinpal.types';

const ZarinpalCartSchema = z.strictObject({
    items: z
        .array(
            z.strictObject({
                name: fields.Text.max(255),
                unitPrice: fields.PositiveAmount,
                count: z.number().int().positive().max(1_000_000),
            }),
        )
        .min(1)
        .max(100),
    tax: fields.PositiveAmount.optional(),
    paymentFee: fields.PositiveAmount.optional(),
    shipping: fields.PositiveAmount.optional(),
    discount: fields.PositiveAmount.optional(),
});

export const ZarinpalPaymentRequestSchema = z.strictObject({
    ...PaymentRequestShape,
    description: PaymentRequestShape.description.max(
        ZARINPAL_DESCRIPTION_MAX_LENGTH,
        `Description must be at most ${ZARINPAL_DESCRIPTION_MAX_LENGTH} characters`,
    ),
    cardNumber: fields.CardNumber.optional(),
    referrerId: fields.Text.max(64).optional(),
    autoVerify: z.boolean().optional(),
    cart: ZarinpalCartSchema.optional(),
});

function optional(value: Money | undefined): number | undefined {
    return value === undefined ? undefined : toRials(value);
}

export function toCartData(cart: ZarinpalCart): Record<string, unknown> {
    return {
        items: cart.items.map((item) => {
            const unit = toRials(item.unitPrice);

            return {
                item_name: item.name,
                item_amount: unit,
                item_count: item.count,
                item_amount_sum: unit * item.count,
            };
        }),
        added_costs: {
            tax: optional(cart.tax),
            payment: optional(cart.paymentFee),
            transport: optional(cart.shipping),
        },
        deductions: { discount: optional(cart.discount) },
    };
}
