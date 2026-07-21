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

/** Call OFF when the sheet has no usable brand/name (or jar not in sheet). */
function needsOpenFoodFactsEnrichment(
  inventory: BarcodeInventoryLookupResult,
): boolean {
  if (!inventory.found) {
    return true;
  }
  return (
    inventory.brand.trim().length === 0 ||
    inventory.productName.trim().length === 0
  );
}

/**
 * Resolve a scanned product barcode.
 * Sheet inventory is the source of truth (size + known jar).
 * Open Food Facts fills in name/brand/image when the sheet row lacks them.
 */
export async function lookupProductBarcode(
  rawBarcode: string,
): Promise<ProductBarcodeLookupResult> {
  const barcode = normalizeBarcode(rawBarcode);

  const inventory = await lookupBarcodeInInventory(barcode);

  let openFoodFacts: OpenFoodFactsLookupResult = {
    found: false,
    barcode,
  };

  if (needsOpenFoodFactsEnrichment(inventory)) {
    openFoodFacts = await lookupOpenFoodFactsProduct(barcode);
  }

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
