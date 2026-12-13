export const ZIBAL_EBANK_PATHS = {
    checkoutCreate: '/ebank/v1/account/checkout/create/',
    checkoutInquire: '/ebank/v1/account/checkout/inquire/',
    checkoutList: '/ebank/v1/account/checkout/list/',
    checkoutCancel: '/ebank/v1/account/checkout/cancel/',
    statement: '/ebank/v1/account/statement/list/',
    balance: '/ebank/v1/account/balance/',
    accountList: '/ebank/v1/account/list/',
    depositList: '/ebank/v1/account/identified-payment/list/',
    depositDecide: '/ebank/v1/account/identified-payment/change-status/',
    depositInquire: '/ebank/v1/account/identified-payment/inquire/',
} as const;

export const ZibalCheckoutStatus = {
    Created: -1,
    Pending: 0,
    Succeeded: 3,
    Returned: 4,
    Failed: 5,
    Locked: 20,
} as const;

export const ZibalCheckoutFailReason = {
    Unknown: -1,
    InsufficientBalance: 1,
    WithdrawalLimit: 2,
    SourceAccountRestricted: 3,
    DestinationUnreachable: 4,
    Cancelled: 5,
} as const;
