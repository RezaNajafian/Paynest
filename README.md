# Paynest

[![npm](https://img.shields.io/npm/v/paynest)](https://www.npmjs.com/package/paynest)
[![CI](https://github.com/RezaNajafian/Paynest/actions/workflows/ci.yml/badge.svg)](https://github.com/RezaNajafian/Paynest/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Paynest gives every payment gateway the same typed client: request a payment, read the callback, verify it, inquire, refund or reverse it. Use one gateway, several side by side, or register them in NestJS. It ships with [Zibal](https://help.zibal.ir/IPG/API/) and [Zarinpal](https://www.zarinpal.com/docs/paymentGateway/), runs on Node 20.19+ and Bun 1.1+, and depends only on [Zod](https://zod.dev).

## Installation

```sh
bun add paynest
# or: npm install paynest
```

| Import             | Contents                                                       |
| ------------------ | -------------------------------------------------------------- |
| `paynest`          | `Paynest` registry, amounts, errors, shared types, validators  |
| `paynest/zibal`    | `ZibalGateway`, `ZibalPlatform`, `ZibalEBank`                  |
| `paynest/zarinpal` | `ZarinpalGateway`, `ZarinpalGraphql`                           |
| `paynest/nestjs`   | `PaynestModule`, `InjectGateway`, `InjectPaynest` (needs Nest) |

## One gateway

```ts
import { toman } from 'paynest';
import { ZibalGateway } from 'paynest/zibal';

const zibal = new ZibalGateway({ merchant: process.env.ZIBAL_MERCHANT });

const session = await zibal.request({
    amount: toman(150_000),
    callbackUrl: 'https://shop.example/payments/zibal/callback',
    description: 'Order 1042',
    orderId: '1042',
});
// Save session.reference with the order, then redirect to session.paymentUrl.

// In the callback route:
const callback = zibal.parseCallback(request.url.split('?')[1] ?? '');
const order = await orders.findByReference(callback.reference);
const result = await zibal.verify({
    reference: callback.reference,
    amount: order.amount,
});

if (result.status === 'verified') {
    await orders.markPaid(order.id, result.referenceNumber);
}
```

`verify` always needs the amount you expect. Paynest compares it with what the gateway reports and throws `AmountMismatchError` when they differ, so a payment for a cheaper order can never complete a more expensive one.

The result is one of three statuses:

| `status`   | Meaning                                                                |
| ---------- | ---------------------------------------------------------------------- |
| `verified` | Paid and confirmed. `alreadyVerified` is `true` on a repeated call.    |
| `failed`   | Not paid, cancelled, or rejected by the bank. `reason` says why.       |
| `pending`  | The gateway is still working on it (Zibal lazy mode). Verify it later. |

## Several gateways

```ts
import { createPaynest } from 'paynest';
import { ZarinpalGateway } from 'paynest/zarinpal';
import { ZibalGateway } from 'paynest/zibal';

const paynest = createPaynest({
    zibal: new ZibalGateway({ merchant: process.env.ZIBAL_MERCHANT }),
    zarinpal: new ZarinpalGateway({
        merchantId: process.env.ZARINPAL_MERCHANT_ID,
    }),
});

paynest.get('zarinpal'); // typed as ZarinpalGateway
paynest.resolve(order.gateway); // a name from your database, typed as PaymentGateway
paynest.names; // ['zibal', 'zarinpal']
```

Names are yours: register two Zibal merchants as `zibalShop` and `zibalDonations` if you need both.

### Letting the payer choose

Offer the gateways whose limits fit the order, store the chosen name with the order, and verify with the same gateway on its callback route:

```ts
import { toRials, type Money } from 'paynest';

function paymentOptions(amount: Money) {
    const rials = toRials(amount);

    return paynest.names.filter((name) => {
        const { minAmount, maxAmount } = paynest.get(name).limits;
        return rials >= toRials(minAmount) && rials <= toRials(maxAmount);
    });
}

async function startPayment(order: Order, choice: string) {
    const gateway = paynest.resolve(choice); // UnknownGatewayError for a name you don't have
    const session = await gateway.request({
        amount: order.amount,
        callbackUrl: `https://shop.example/payments/${choice}/callback`,
        description: `Order ${order.id}`,
        orderId: order.id,
    });

    await orders.update(order.id, {
        gateway: choice,
        reference: session.reference,
    });
    return session.paymentUrl;
}

async function handleCallback(gatewayName: string, query: string) {
    const gateway = paynest.resolve(gatewayName);
    const callback = gateway.parseCallback(query);
    const order = await orders.findByReference(gatewayName, callback.reference);
    const result = await gateway.verify({
        reference: callback.reference,
        amount: order.amount,
    });

    if (result.status === 'verified') await orders.markPaid(order.id);
}
```

Look orders up by gateway and reference together: references are only unique within one gateway. Labels such as «زیبال» belong in your UI, not in the registry.

## NestJS

```ts
import { Injectable, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Paynest } from 'paynest';
import { PaynestModule, InjectGateway, InjectPaynest } from 'paynest/nestjs';
import { ZibalGateway } from 'paynest/zibal';

@Module({
    imports: [
        PaynestModule.forRootAsync({
            isGlobal: true,
            gatewayNames: ['zibal'],
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                gateways: {
                    zibal: new ZibalGateway({
                        merchant: config.getOrThrow('ZIBAL_MERCHANT'),
                        accessToken: config.get('ZIBAL_ACCESS_TOKEN'),
                    }),
                },
            }),
        }),
    ],
})
export class AppModule {}

@Injectable()
export class CheckoutService {
    constructor(
        @InjectGateway('zibal') private readonly zibal: ZibalGateway,
        @InjectPaynest() private readonly paynest: Paynest,
    ) {}
}
```

`PaynestModule` is built with Nest's `ConfigurableModuleBuilder`, so `forRoot`, `forRootAsync` (`useFactory`, `useClass`, `useExisting`) and `isGlobal` behave like any official module. `forRoot` registers a provider for each gateway it is given; `forRootAsync` registers the names listed in `gatewayNames`, and a name with no matching gateway fails the bootstrap. `getGatewayToken(name)` returns the injection token for custom providers.

The core has no Nest dependency, and only `paynest/nestjs` imports it.

## Amounts

Amounts are explicit about their currency, so tomans and rials can't be mixed up:

```ts
import { formatMoney, rial, toman, toRials } from 'paynest';

toman(1_500); // { amount: 1500, currency: 'IRT' }
toRials(toman(1_500)); // 15000
formatMoney(rial(15_000)); // '15000 IRR'
```

Paynest sends rials to every gateway (Zarinpal with `currency: 'IRR'` set explicitly) and returns amounts in rials.

## Zibal

```ts
const zibal = new ZibalGateway({
    merchant: 'your-merchant',
    accessToken: 'token from the Zibal panel', // only for refunds
});
```

`new ZibalGateway({ sandbox: true })` uses Zibal's `zibal` test merchant. The test merchant is refused without `sandbox: true`, so it can't reach production by accident.

- `lazy: true` on `request` and `verify` uses Zibal's lazy flow; `verify` may then return `pending`.
- `nationalCode`, `allowedCards`, `checkMobileWithCard`, `feeMode` and `multiplexingInfos` are supported. Split shares are validated before sending: amounts must add up to the payment, percentages to 100.
- A `201` (already verified) answer is confirmed through inquiry before it is reported as verified.
- `zibal.refund({ reference, accountId, amount? })` refunds through the Platform API.

The Zibal [Platform](https://help.zibal.ir/platform) and [EBank](https://help.zibal.ir/ebank) APIs use the same access token:

```ts
import { ZibalEBank, ZibalPlatform } from 'paynest/zibal';

const platform = new ZibalPlatform({ accessToken });
await platform.wallets.list();
await platform.refunds.list({ status: [1] });
await platform.reports.transactions({
    merchantId: 'merchant',
    fromDate: new Date('2026-01-01'),
});
await platform.subMerchants.create({ bankAccount: 'IR…', name: 'Shop' });

const ebank = new ZibalEBank({ accessToken });
await ebank.accounts.balance({ accountId });
await ebank.checkouts.create({
    amount: toman(500_000),
    iban: 'IR…',
    uniqueCode: 'payout-17',
});
await ebank.deposits.decide({
    accountId,
    transactionId,
    status: ZibalDepositDecision.Confirm,
});
```

| Client                  | Methods                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `platform.wallets`      | `list`, `balance`                                              |
| `platform.refunds`      | `create`, `inquire`, `list`                                    |
| `platform.reports`      | `settlements`, `settlementQueue`, `settlement`, `transactions` |
| `platform.subMerchants` | `create`, `edit`, `list`, `parseCallback`                      |
| `ebank.accounts`        | `list`, `balance`, `statement`                                 |
| `ebank.checkouts`       | `create`, `inquire`, `list`, `cancel`                          |
| `ebank.deposits`        | `list`, `inquire`, `decide`                                    |

## Zarinpal

```ts
const zarinpal = new ZarinpalGateway({
    merchantId: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
});
```

`sandbox: true` switches to `sandbox.zarinpal.com`. `request` accepts `cardNumber` (card lock), `referrerId`, `autoVerify` and `cart`. Code `-50` becomes `AmountMismatchError`, `-51` a `failed` result, and `101` a verified result with `alreadyVerified: true`.

```ts
await zarinpal.reverse(authority); // within 30 minutes of payment
await zarinpal.unverified(); // paid but not yet verified
await zarinpal.calculateFee(toman(100_000));
```

The [GraphQL API](https://www.zarinpal.com/docs/apiDocs/) needs an access token from the Zarinpal panel:

```ts
import { ZarinpalGraphql, ZarinpalSessionFilter } from 'paynest/zarinpal';

const graphql = new ZarinpalGraphql({ accessToken });
await graphql.sessions({
    terminalId: '1915487',
    filter: ZarinpalSessionFilter.Paid,
});
await graphql.reconciliations({ terminalId: '1915487', filter: 'ALL' });
await graphql.bankAccounts();
await graphql.terminals();
await graphql.query(document, schema, variables); // any other operation, validated by your Zod schema
```

## Capabilities

Every gateway can request, verify, inquire and read callbacks. Refunds and reversals depend on the gateway, so they are separate interfaces with type guards:

```ts
import { canRefund, canReverse } from 'paynest';

const gateway = paynest.resolve(order.gateway);
if (canReverse(gateway)) await gateway.reverse(order.reference);
```

## Errors

All errors extend `PaynestError`:

| Error                    | When                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| `PaynestValidationError` | Your input is invalid. `issues` lists each field.                      |
| `GatewayTransportError`  | Network failure, timeout, abort or HTTP 5xx. `retryable` says if safe. |
| `GatewayResponseError`   | The gateway answered with something Paynest can't read.                |
| `GatewayRejectedError`   | The gateway refused: `code`, `reason` and `message`.                   |
| `PaymentReviewError`     | The answers contradict each other. Check the payment by hand.          |
| `AmountMismatchError`    | The paid amount differs from the one you expected.                     |
| `UnknownGatewayError`    | No gateway is registered under that name.                              |

Merchant IDs and access tokens never appear in error messages.

## Security

- Treat callbacks as untrusted. `parseCallback` returns `reportedSuccess`, which is the payer's browser talking; only `verify` decides.
- Load the order by `reference` from your database and pass its amount to `verify`. Never take the amount from the callback.
- Verify on the server, once per order, inside the transaction that marks it paid. A second `verify` returns `alreadyVerified: true`.
- Requests time out after 15 seconds and never follow redirects. Only idempotent reads (verify, inquiry, reports) are retried, twice with backoff by default; payment requests, refunds, payouts and reversals are never retried.
- Pass `signal` in the second argument of any call to cancel it.

```ts
new ZibalGateway({ merchant, timeout: 10_000, retries: 1, retryDelay: 500 });
```

## Adding a gateway

Extend `PaymentGateway` with the types your gateway uses, then implement the protected hooks:

```ts
import { PaymentGateway, type GatewayTypes } from 'paynest';

interface AcmeTypes extends GatewayTypes {
    readonly request: AcmePaymentRequest;
    readonly session: AcmeRequestResponse;
}

export class AcmeGateway extends PaymentGateway<AcmeTypes> {
    readonly name = 'acme';
    readonly limits = { minAmount: rial(10_000), maxAmount: rial(500_000_000) };
    // createPayment, verifyPayment, inquirePayment, buildPaymentUrl, readCallback, isValidReference
}
```

The base class validates amounts against `limits`, parses references, checks the verified amount and reads callbacks, so each gateway only maps its own API.

## Development

```sh
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun test
bun run format
bun run build
bun pm pack --ignore-scripts --filename paynest.tgz
bun run test:package paynest.tgz
```

| Path                     | Responsibility                                                   |
| ------------------------ | ---------------------------------------------------------------- |
| `src/core/gateway/`      | `PaymentGateway`, capability interfaces and shared result types  |
| `src/core/http/`         | Fetch client with timeouts, retries and typed transport errors   |
| `src/core/money/`        | `rial`, `toman` and conversions                                  |
| `src/core/schema/`       | Shared Zod fields and parsing into Paynest errors                |
| `src/core/errors/`       | The error hierarchy                                              |
| `src/gateways/zibal/`    | `ipg/` payments, `platform/` and `ebank/` APIs, `shared/` client |
| `src/gateways/zarinpal/` | `payment/` gateway and `graphql/` API                            |
| `src/nestjs/`            | `PaynestModule` and its decorators                               |
| `src/paynest.ts`         | The gateway registry                                             |

The package check (`scripts/test-package.ts`) inspects the tarball, installs it into a generated app, typechecks it with `NodeNext` resolution, and runs it with every entry point and Nest injection. CI runs it on every pull request and push.

## Releasing

Releases are staged on npm from GitHub Actions with [trusted publishing](https://docs.npmjs.com/trusted-publishers) and go live only after a maintainer approves them with 2FA. No npm token is stored, and npm attaches signed [provenance](https://docs.npmjs.com/generating-provenance-statements).

One-time setup:

1. Make the GitHub repository public. Provenance is only generated for public repositories, and `repository.url` in `package.json` must match it exactly.
2. If the package does not exist on npm yet, stage its first version from your machine with `npm stage publish --access public` (npm 11.15.0 or later), then approve it on npmjs.com.
3. On npmjs.com, open the package's **Settings → Trusted publishing**, choose **GitHub Actions**, and enter the repository owner, the repository name, the workflow file `release.yml` and the environment `npm`. Leave **Allow npm publish** unchecked so every release needs approval.
4. Under **Settings → Publishing access**, choose **Require two-factor authentication and disallow tokens**.

For each release, update `version` in `package.json`, `src/version.ts` and `CHANGELOG.md`, commit, then push a matching tag:

```sh
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

The release workflow re-runs CI, stages the exact tarball CI validated, and creates a GitHub Release with it. Approve the staged version on npmjs.com with 2FA to make it live. A pre-release tag such as `v0.2.0-rc.1` is staged under the `next` dist-tag.

## License

[MIT](LICENSE)
