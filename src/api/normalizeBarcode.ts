/** Strip non-digits and pad 12-digit UPC-A to EAN-13. */
export function normalizeBarcode(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12) {
    return `0${digits}`;
  }
  return digits;
}

export function isValidBarcode(raw: string): boolean {
  const normalized = normalizeBarcode(raw);
  return normalized.length >= 8 && normalized.length <= 14;
}
