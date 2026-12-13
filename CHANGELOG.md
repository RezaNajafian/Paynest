# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-13

### Added

- README guide for letting the payer choose a gateway at checkout.

### Changed

- Releases are staged on npm through trusted publishing and go live after 2FA approval.

## [0.1.0] - 2026-12-13

### Added

- `PaymentGateway` base class with request, verify, inquire, payment URL and callback parsing, typed per gateway through `GatewayTypes`.
- Capability interfaces `PaymentInitiator`, `PaymentVerifier`, `PaymentInquirer`, `CallbackReader`, `PaymentRefunder` and `PaymentReverser`, with the `canRefund` and `canReverse` guards.
- `Paynest` registry and `createPaynest` for one or more named gateways.
- `rial`, `toman` and conversions; verification throws `AmountMismatchError` on any amount difference.
- Fetch-based HTTP client with timeouts, abort signals, no redirects, and retries limited to idempotent reads.
- Zibal: payment gateway (standard and lazy, split payments, refunds), Platform API (wallets, refunds, settlement and transaction reports, sub-merchants) and EBank API (accounts, statements, payouts, deposits).
- Zarinpal: payment gateway (cart, card lock, auto verify, reverse, unverified list, fee calculation) and GraphQL API (sessions, reconciliations, bank accounts, terminals).
- `paynest/nestjs`: `PaynestModule.forRoot` / `forRootAsync` built on `ConfigurableModuleBuilder`, with `InjectGateway`, `InjectPaynest` and `getGatewayToken`.
