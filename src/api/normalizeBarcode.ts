/** Strip non-digits so we match the barcode as stored in the sheet. */
export function normalizeBarcode(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isValidBarcode(raw: string): boolean {
  const normalized = normalizeBarcode(raw);
  return normalized.length >= 8 && normalized.length <= 14;
}
