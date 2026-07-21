import type { ProductScanSession } from '../types/productScanSession';

export type ProductSessionDisplay = {
  /** Primary title (product name, or formatted barcode when unknown). */
  name: string;
  brand: string;
  imageUrl: string | null;
  sizeCode: ProductScanSession['expectedSizeCode'];
  barcode: string;
  /** True when jar was not in inventory (discovery / new jar). */
  isUnknown: boolean;
  /** Short label above the name (e.g. "New jar"). */
  eyebrow: string | null;
  /** Secondary line under the name. */
  metaLine: string | null;
};

/** Group digits for easier reading on camera HUD. */
export function formatBarcodeDisplay(barcode: string): string {
  const digits = barcode.replace(/\D/g, '');
  if (digits.length <= 8) {
    return digits;
  }
  if (digits.length === 12) {
    return `${digits.slice(0, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)} ${digits.slice(1, 7)} ${digits.slice(7)}`;
  }
  const mid = Math.ceil(digits.length / 2);
  return `${digits.slice(0, mid)} ${digits.slice(mid)}`;
}

/** Sheet fields win; Open Food Facts fills gaps (name, brand, image). */
export function getProductSessionDisplay(
  session: ProductScanSession,
): ProductSessionDisplay {
  const barcode = session.barcode;
  const brand = session.inventoryBrand || session.openFoodFacts?.brands || '';
  const productName =
    session.inventoryProductName ||
    session.openFoodFacts?.productName ||
    '';
  const isUnknown = session.inventoryFound !== true;
  const hasProductName = productName.trim().length > 0;

  if (isUnknown) {
    return {
      name: hasProductName ? productName : formatBarcodeDisplay(barcode),
      brand,
      imageUrl: session.openFoodFacts?.imageUrl ?? null,
      sizeCode: session.expectedSizeCode,
      barcode,
      isUnknown: true,
      eyebrow: 'New jar',
      metaLine: brand
        ? `${brand} · Scan lid to find size`
        : 'Scan lid to find size',
    };
  }

  const metaParts: string[] = [];
  if (brand) {
    metaParts.push(brand);
  }
  if (session.expectedSizeCode) {
    metaParts.push(`Size ${session.expectedSizeCode}`);
  }

  return {
    name: hasProductName ? productName : formatBarcodeDisplay(barcode),
    brand,
    imageUrl: session.openFoodFacts?.imageUrl ?? null,
    sizeCode: session.expectedSizeCode,
    barcode,
    isUnknown: false,
    eyebrow: null,
    metaLine: metaParts.length > 0 ? metaParts.join(' · ') : null,
  };
}
