import type { LidSizeCode } from '../catalog/thinLineLids';
import {
  BARCODE_INVENTORY_API_KEY,
  BARCODE_INVENTORY_WEB_APP_URL,
} from '../config/barcodeSheetConfig';
import { isValidBarcode, normalizeBarcode } from './normalizeBarcode';

export type BarcodeInventoryHit = {
  found: true;
  sizeCode: LidSizeCode;
  barcode: string;
  brand: string;
  productName: string;
  tabName?: string;
};

export type BarcodeInventoryMiss = {
  found: false;
  barcode?: string;
  error?: string;
};

export type BarcodeInventoryLookupResult =
  | BarcodeInventoryHit
  | BarcodeInventoryMiss;

export type BarcodeInventoryRegisterArgs = {
  barcode: string;
  sizeCode: LidSizeCode;
  brand?: string;
  productName?: string;
};

export type BarcodeInventoryRegisterResult = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  sizeCode?: LidSizeCode;
  barcode?: string;
  tabName?: string;
  error?: string;
};

function isConfigured(): boolean {
  return BARCODE_INVENTORY_WEB_APP_URL.trim().length > 0;
}

function appendAuth(url: URL): void {
  if (BARCODE_INVENTORY_API_KEY.trim().length > 0) {
    url.searchParams.set('key', BARCODE_INVENTORY_API_KEY.trim());
  }
}

function parseSizeCode(value: unknown): LidSizeCode | null {
  const code = String(value ?? '').toUpperCase();
  if (['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J'].includes(code)) {
    return code as LidSizeCode;
  }
  return null;
}

/** Clear scrape placeholders so OFF can fill gaps. */
function cleanInventoryText(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text) {
    return '';
  }
  const lower = text.toLowerCase();
  if (
    lower.startsWith('api error') ||
    lower === 'error' ||
    lower === 'not found'
  ) {
    return '';
  }
  return text;
}

/**
 * Look up a barcode across all "Inventory Size X No Product" tabs via Apps Script.
 */
export async function lookupBarcodeInInventory(
  rawBarcode: string,
): Promise<BarcodeInventoryLookupResult> {
  const barcode = normalizeBarcode(rawBarcode);
  if (!isValidBarcode(barcode)) {
    return { found: false, barcode, error: 'invalid_barcode' };
  }
  if (!isConfigured()) {
    return { found: false, barcode, error: 'inventory_api_not_configured' };
  }

  const url = new URL(BARCODE_INVENTORY_WEB_APP_URL);
  url.searchParams.set('barcode', barcode);
  appendAuth(url);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    return { found: false, barcode, error: `http_${response.status}` };
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (data.found === true) {
    const sizeCode = parseSizeCode(data.sizeCode);
    if (sizeCode == null) {
      return { found: false, barcode, error: 'invalid_size_in_response' };
    }
    return {
      found: true,
      sizeCode,
      barcode: String(data.barcode ?? barcode),
      brand: cleanInventoryText(data.brand),
      productName: cleanInventoryText(data.productName),
      tabName:
        typeof data.tabName === 'string' ? data.tabName : undefined,
    };
  }

  return {
    found: false,
    barcode: String(data.barcode ?? barcode),
    error: typeof data.error === 'string' ? data.error : undefined,
  };
}

/**
 * Register a new barcode → size mapping (append row to the size tab).
 * Uses GET ?action=register for compatibility with Apps Script web apps.
 */
export async function registerBarcodeInInventory(
  args: BarcodeInventoryRegisterArgs,
): Promise<BarcodeInventoryRegisterResult> {
  const barcode = normalizeBarcode(args.barcode);
  if (!isValidBarcode(barcode)) {
    return { ok: false, error: 'invalid_barcode' };
  }
  if (!isConfigured()) {
    return { ok: false, error: 'inventory_api_not_configured' };
  }

  const url = new URL(BARCODE_INVENTORY_WEB_APP_URL);
  url.searchParams.set('action', 'register');
  url.searchParams.set('barcode', barcode);
  url.searchParams.set('sizeCode', args.sizeCode);
  if (args.brand) {
    url.searchParams.set('brand', args.brand);
  }
  if (args.productName) {
    url.searchParams.set('productName', args.productName);
  }
  appendAuth(url);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    return { ok: false, error: `http_${response.status}` };
  }

  const data = (await response.json()) as Record<string, unknown>;
  const sizeCode = parseSizeCode(data.sizeCode);
  return {
    ok: data.ok === true,
    skipped: data.skipped === true,
    reason: typeof data.reason === 'string' ? data.reason : undefined,
    sizeCode: sizeCode ?? undefined,
    barcode: typeof data.barcode === 'string' ? data.barcode : barcode,
    tabName: typeof data.tabName === 'string' ? data.tabName : undefined,
    error: typeof data.error === 'string' ? data.error : undefined,
  };
}
