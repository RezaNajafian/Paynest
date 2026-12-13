import { fields } from '../schema';

export const PaymentRequestShape = {
    amount: fields.PositiveAmount,
    callbackUrl: fields.WebUrl,
    description: fields.Text,
    orderId: fields.Text.max(255).optional(),
    mobile: fields.Mobile.optional(),
    email: fields.Email.optional(),
};
