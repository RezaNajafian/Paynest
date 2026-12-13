export const ZIBAL_PLATFORM_PATHS = {
    walletList: '/v1/wallet/list',
    walletBalance: '/v1/wallet/balance',
    refund: '/v1/account/refund',
    refundInquiry: '/v1/account/refund/inquiry',
    refundList: '/v1/account/refund/list',
    settlementList: '/v1/report/checkout',
    settlementQueue: '/v1/report/checkout/queue',
    settlementInquiry: '/v1/report/checkout/inquire',
    transactionReport: '/v1/gateway/report/transaction',
    subMerchantCreate: '/v1/subMerchant/create',
    subMerchantList: '/v1/subMerchant/list',
    subMerchantEdit: '/v1/subMerchant/edit',
} as const;
