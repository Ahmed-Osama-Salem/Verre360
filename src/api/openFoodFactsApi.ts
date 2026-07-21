const OFF_BASE = 'https://world.openfoodfacts.org/api/v2/product';
const OFF_USER_AGENT = 'Verre360/1.0 (lid scanner; contact@verre360.com)';

export type OpenFoodFactsProduct = {
  barcode: string;
  productName: string;
  brands: string;
  quantity: string;
  categories: string;
  imageUrl: string | null;
  imageUrlSmall: string | null;
};

export type OpenFoodFactsLookupResult =
  | { found: true; product: OpenFoodFactsProduct }
  | { found: false; barcode: string; status?: number };

/**
 * Optional product metadata from Open Food Facts.
 * Used only when the sheet row is missing brand/name — never for lid size.
 */
export async function lookupOpenFoodFactsProduct(
  barcode: string,
): Promise<OpenFoodFactsLookupResult> {
  const fields = [
    'code',
    'product_name',
    'brands',
    'quantity',
    'categories',
    'image_front_url',
    'image_front_small_url',
  ].join(',');

  const url = `${OFF_BASE}/${encodeURIComponent(barcode)}.json?fields=${fields}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': OFF_USER_AGENT,
    },
  });

  if (!response.ok) {
    return { found: false, barcode, status: response.status };
  }

  const data = (await response.json()) as {
    status?: number;
    product?: Record<string, unknown>;
  };

  if (data.status !== 1 || data.product == null) {
    return { found: false, barcode, status: data.status };
  }

  const p = data.product;
  const imageFront =
    typeof p.image_front_url === 'string' ? p.image_front_url : null;
  const imageSmall =
    typeof p.image_front_small_url === 'string'
      ? p.image_front_small_url
      : null;
  return {
    found: true,
    product: {
      barcode: String(p.code ?? barcode),
      productName: String(p.product_name ?? '').trim(),
      brands: String(p.brands ?? '').trim(),
      quantity: String(p.quantity ?? '').trim(),
      categories: String(p.categories ?? '').trim(),
      imageUrl: imageFront ?? imageSmall,
      imageUrlSmall: imageSmall,
    },
  };
}
