const IRANIAN_IBAN = /^IR\d{24}$/u;
const LETTER_OFFSET = 55;

export function isIranianIban(value: string): boolean {
    return IRANIAN_IBAN.test(value) && ibanChecksum(value) === 1;
}

function ibanChecksum(iban: string): number {
    const rearranged = iban.slice(4) + iban.slice(0, 4);
    let remainder = 0;

    for (const character of rearranged) {
        const code = character.charCodeAt(0);
        const value = code >= 65 ? String(code - LETTER_OFFSET) : character;

        for (const digit of value) {
            remainder = (remainder * 10 + Number(digit)) % 97;
        }
    }

    return remainder;
}
