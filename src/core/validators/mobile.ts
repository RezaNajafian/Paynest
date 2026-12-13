const IRANIAN_MOBILE = /^09\d{9}$/u;

export function isIranianMobile(value: string): boolean {
    return IRANIAN_MOBILE.test(value);
}
