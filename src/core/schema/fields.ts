import * as z from 'zod';

import { isMoney, type Money, rial } from '../money';
import {
    isCardNumber,
    isIranianIban,
    isIranianMobile,
    isNationalCode,
} from '../validators';

export const Text = z.string().trim().min(1, 'Expected non-empty text');

export const Mobile = z
    .string()
    .refine(
        isIranianMobile,
        'Expected an Iranian mobile number like 09123456789',
    );

export const Email = z.email('Expected an email address');

export const CardNumber = z
    .string()
    .refine(isCardNumber, 'Expected a valid 16-digit card number');

export const Iban = z
    .string()
    .refine(isIranianIban, 'Expected a valid Iranian IBAN like IR...');

export const NationalCode = z
    .string()
    .refine(isNationalCode, 'Expected a valid 10-digit national code');

export const WebUrl = z.url({
    protocol: /^https?$/u,
    hostname: z.regexes.hostname,
    error: 'Expected an absolute http or https URL',
});

export const HttpsUrl = z
    .url({
        protocol: /^https$/u,
        hostname: z.regexes.hostname,
        error: 'Expected an absolute https URL',
    })
    .transform((value) => value.replace(/\/+$/u, ''));

export const Amount = z.custom<Money>(
    isMoney,
    'Expected an amount such as rial(10000) or toman(1000)',
);

export const PositiveAmount = Amount.refine(
    (value) => value.amount > 0,
    'Expected an amount greater than zero',
);

export const Integer = z.union([
    z.int(),
    z
        .string()
        .regex(/^-?\d+$/u)
        .transform(Number)
        .pipe(z.int()),
]);

export const OptionalText = z
    .string()
    .nullish()
    .transform((value) => (value ? value : undefined));

export const OptionalIdentifier = z
    .union([z.string(), z.number()])
    .nullish()
    .transform((value) =>
        value === null || value === undefined || value === ''
            ? undefined
            : String(value),
    );

export const RialAmount = Integer.pipe(z.int().min(0)).transform(rial);

export const DateInput = z
    .union([
        z.date(),
        z.iso.datetime({ offset: true, local: true }),
        z.iso.date(),
    ])
    .transform((value) =>
        value instanceof Date ? value.toISOString() : value,
    );

export const Page = z.int().min(1).optional();
export const PageSize = z.int().min(1).max(1_000).optional();
