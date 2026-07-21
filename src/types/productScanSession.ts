import type { LidSizeCode } from '../catalog/thinLineLids';
import type { OpenFoodFactsProduct } from '../api/openFoodFactsApi';

/** Context carried from barcode scan through lid scan and result. */
export type ProductScanSession = {
  barcode: string;
  /** From Google Sheets inventory when found. */
  expectedSizeCode?: LidSizeCode;
  inventoryBrand?: string;
  inventoryProductName?: string;
  inventoryTabName?: string;
  /** From Open Food Facts (optional enrichment when sheet lacks brand/name). */
  openFoodFacts?: OpenFoodFactsProduct;
  /** Set after auto-register attempt on ScanResult. */
  registerAttempted?: boolean;
  registeredOk?: boolean;
  /** discovery = new barcode, lid scan required; validation = optional verify. */
  flowMode?: 'discovery' | 'validation';
  /** True when barcode was found in Google Sheets inventory. */
  inventoryFound?: boolean;
};
