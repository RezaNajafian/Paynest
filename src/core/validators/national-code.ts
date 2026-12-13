const NATIONAL_CODE = /^\d{10}$/u;
const REPEATED_DIGITS = /^(\d)\1{9}$/u;

export function isNationalCode(value: string): boolean {
    if (!NATIONAL_CODE.test(value) || REPEATED_DIGITS.test(value)) {
        return false;
    }

    const digits = Array.from(value, Number);
    const check = digits[9];
    let sum = 0;

    for (let index = 0; index < 9; index += 1) {
        sum += (digits[index] ?? 0) * (10 - index);
    }

    const remainder = sum % 11;
    return remainder < 2 ? check === remainder : check === 11 - remainder;
}
