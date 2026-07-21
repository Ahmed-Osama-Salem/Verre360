import type { LidSizeCode } from '../catalog/thinLineLids';

/** Lid sizes that have an inventory workbook in Google Sheets. */
export const INVENTORY_SIZE_CODES: readonly LidSizeCode[] = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'H',
  'I',
  'J',
] as const;

/**
 * Tab inside each inventory workbook where barcodes are stored.
 * (File title is "Inventory Size A No Product", tab is "Scan to Sheets".)
 */
export const INVENTORY_DATA_TAB_NAME = 'Scan to Sheets';

/** Google Spreadsheet file title pattern per size. */
export function inventoryWorkbookTitleForSize(sizeCode: LidSizeCode): string {
  return `Inventory Size ${sizeCode} No Product`;
}

/**
 * Spreadsheet file IDs — one workbook per lid size.
 * E not configured yet. Add when that inventory file exists.
 */
export const INVENTORY_SPREADSHEET_IDS: Partial<Record<LidSizeCode, string>> = {
  A: '1pYdpGAbxDsci4OguBtpY5QTKFFXflUc46gwWnbDw24M',
  B: '1AGraFVJ7EMeJmfur-LgsCeTET6Bh3aOG6DCfeZtBn6I',
  C: '17IqxW29JvoR9rEawbjbf9mTW-EQGj50YBBULiR37cCs',
  D: '1ojUeWl-_XcURLUqqQtr19WYuD-vZ5CjtLjXX5YFMR4U',
  H: '1K6X83s8jxvVGq4Ponv_yVD7wrUZWDr48NGwLNUgg2wQ',
  I: '18EkDR5CNsxddNg9s_i529PXhgbsHgRioXDjByY2KlkM',
  J: '104rNDbYb_8Ke3x35MY7FUsMGzeIbZpDMysdUbLkMB10',
};

/**
 * Hub web app URL — one deploy searches all size spreadsheets (A–J except E).
 * This is the working public deploy (labeled “Size B” in Apps Script).
 * Who has access must be Anyone.
 */
export const BARCODE_INVENTORY_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbw130WcKNRd4TxNXr9_nHZngs-6NDTwqDXfnxgVYmf3_gSK4-qEQfVUJXt6WJKpBsujvA/exec';

export const BARCODE_INVENTORY_API_KEY = '';

export const BARCODE_INVENTORY_FEATURE_NAME = 'Scan to Sheets';

/** @deprecated Use INVENTORY_DATA_TAB_NAME — tab is not named after size. */
export function inventoryTabNameForSize(_sizeCode: LidSizeCode): string {
  return INVENTORY_DATA_TAB_NAME;
}

/** @deprecated Use INVENTORY_SPREADSHEET_IDS.A */
export const INVENTORY_SPREADSHEET_ID =
  INVENTORY_SPREADSHEET_IDS.A ?? '';
