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
 * Add B, C, … when those inventory files exist.
 */
export const INVENTORY_SPREADSHEET_IDS: Partial<Record<LidSizeCode, string>> = {
  A: '1pYdpGAbxDsci4OguBtpY5QTKFFXflUc46gwWnbDw24M',
};

export const BARCODE_INVENTORY_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbziz8PSxXkHP6pyJUWBuVgUBWMBZ4hWwJO6zsaX-awv4tW03GTdF7F9p-GgpT2VovllYg/exec';

export const BARCODE_INVENTORY_API_KEY = '';

export const BARCODE_INVENTORY_FEATURE_NAME = 'Scan to Sheets';

/** @deprecated Use INVENTORY_DATA_TAB_NAME — tab is not named after size. */
export function inventoryTabNameForSize(_sizeCode: LidSizeCode): string {
  return INVENTORY_DATA_TAB_NAME;
}

/** @deprecated Use INVENTORY_SPREADSHEET_IDS.A */
export const INVENTORY_SPREADSHEET_ID =
  INVENTORY_SPREADSHEET_IDS.A ?? '';
