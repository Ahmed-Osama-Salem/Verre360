import type { ProductScanSession } from '../types/productScanSession';

export type ProductSessionDisplay = {
  name: string;
  brand: string;
  imageUrl: string | null;
  sizeCode: ProductScanSession['expectedSizeCode'];
};

export function getProductSessionDisplay(
  session: ProductScanSession,
): ProductSessionDisplay {
  return {
    name:
      session.openFoodFacts?.productName ??
      session.inventoryProductName ??
      session.barcode,
    brand:
      session.openFoodFacts?.brands ?? session.inventoryBrand ?? '',
    imageUrl: session.openFoodFacts?.imageUrl ?? null,
    sizeCode: session.expectedSizeCode,
  };
}
