import * as z from 'zod';

import { fields } from '../../../../core/schema';
import { listOf } from '../../shared';

export const ZibalWalletSchema = z.looseObject({
    id: fields.Integer,
    name: fields.OptionalText,
    balance: fields.RialAmount,
    withdrawableBalance: fields.RialAmount,
});

export const ZibalWalletListResponseSchema = z
    .looseObject({ data: listOf(ZibalWalletSchema) })
    .transform((response) => response.data);

export type ZibalWallet = z.output<typeof ZibalWalletSchema>;
