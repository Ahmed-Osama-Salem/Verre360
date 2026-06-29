import type { LidSizeCode } from '../catalog/thinLineLids';
import {
  lookupBarcodeInInventory,
  type BarcodeInventoryLookupResult,
} from './barcodeInventoryApi';
import {
  lookupOpenFoodFactsProduct,
  type OpenFoodFactsLookupResult,
} from './openFoodFactsApi';
import { normalizeBarcode } from './normalizeBarcode';
import type { ProductScanSession } from '../types/productScanSession';

export type ProductBarcodeLookupResult = {
  session: ProductScanSession;
  inventory: BarcodeInventoryLookupResult;
  openFoodFacts: OpenFoodFactsLookupResult;
};

/**
 * Resolve a scanned product barcode: inventory (size truth) + Open Food Facts (display).
 */
export async function lookupProductBarcode(
  rawBarcode: string,
): Promise<ProductBarcodeLookupResult> {
  const barcode = normalizeBarcode(rawBarcode);

  const [inventory, openFoodFacts] = await Promise.all([
    lookupBarcodeInInventory(barcode),
    lookupOpenFoodFactsProduct(barcode),
  ]);

  const session: ProductScanSession = {
    barcode,
    inventoryFound: inventory.found,
  };

  if (inventory.found) {
    session.expectedSizeCode = inventory.sizeCode;
    session.inventoryBrand = inventory.brand;
    session.inventoryProductName = inventory.productName;
    session.inventoryTabName = inventory.tabName;
  }

  if (openFoodFacts.found) {
    session.openFoodFacts = openFoodFacts.product;
  }

  return { session, inventory, openFoodFacts };
}

export function sizeCodesMatch(
  expected: LidSizeCode,
  measured: LidSizeCode,
): boolean {
  return expected === measured;
}
