import { ImageSourcePropType } from 'react-native';
import type { LidSizeCode } from './thinLineLids';

export type ShopCategoryId = 'all' | 'jars' | 'sets';

export type ShopCategory = {
  id: ShopCategoryId;
  label: string;
};

export type ShopProduct = {
  id: string;
  name: string;
  price: number;
  category: ShopCategoryId;
  image: ImageSourcePropType;
  /** Show ECO badge on product image */
  eco?: boolean;
  description?: string;
  /** Thin-line lid size letter — internal matching only, not shown in browse. */
  lidSizeCode?: LidSizeCode;
};

export const SHOP_CATEGORIES: ShopCategory[] = [
  { id: 'all', label: 'All' },
  { id: 'jars', label: 'Jars' },
  { id: 'sets', label: 'Sets' },
];

/** Product photography in src/Assets/images */
const productImages = {
  glassLid: require('../Assets/images/PlaygroundImage1.jpeg'),
  storageTins: require('../Assets/images/PlaygroundImage2.jpeg'),
  lidCollection: require('../Assets/images/PlaygroundImage3.jpeg'),
  jarSet: require('../Assets/images/PlaygroundImage4.jpeg'),
  artisanTins: require('../Assets/images/PlaygroundImage5.jpeg'),
  travelSet: require('../Assets/images/PlaygroundImage.jpeg'),
} as const;

const LID_FALLBACK_IMAGE = productImages.lidCollection;

/** Client size-letter product photos (internal / post-scan design flow). */
const LID_SIZE_IMAGES: Partial<Record<LidSizeCode, ImageSourcePropType>> = {
  A: require('../Assets/images/A.png'),
  B: require('../Assets/images/B.png'),
  C: require('../Assets/images/C.png'),
  D: require('../Assets/images/D.png'),
  E: require('../Assets/images/E.png'),
  H: require('../Assets/images/H.png'),
  I: require('../Assets/images/I.png'),
  J: require('../Assets/images/J.png'),
};

export function getLidProductImage(sizeCode: LidSizeCode): ImageSourcePropType {
  return LID_SIZE_IMAGES[sizeCode] ?? LID_FALLBACK_IMAGE;
}

/** Internal lid products — matched after scan, not listed in Shop browse. */
const LID_PRODUCTS: ShopProduct[] = [
  {
    id: 'thin-line-lid-e',
    name: 'Custom Thin-Line Replacement Lid',
    price: 9,
    category: 'sets',
    image: getLidProductImage('E'),
    eco: true,
    lidSizeCode: 'E',
    description: 'Precision-fit thin-line replacement lid.',
  },
  {
    id: 'thin-line-lid-i',
    name: 'Custom Thin-Line Replacement Lid',
    price: 10,
    category: 'sets',
    image: getLidProductImage('I'),
    eco: true,
    lidSizeCode: 'I',
    description: 'Thin-line replacement lid for compact storage jars.',
  },
  {
    id: 'thin-line-lid-h',
    name: 'Custom Thin-Line Replacement Lid',
    price: 10,
    category: 'sets',
    image: getLidProductImage('H'),
    eco: true,
    lidSizeCode: 'H',
    description: 'Thin-line replacement lid for small pantry jars.',
  },
  {
    id: 'thin-line-lid-a',
    name: 'Custom Thin-Line Replacement Lid',
    price: 12,
    category: 'sets',
    image: getLidProductImage('A'),
    lidSizeCode: 'A',
    description: 'Thin-line replacement lid for everyday jars.',
  },
  {
    id: 'thin-line-lid-c',
    name: 'Custom Thin-Line Replacement Lid',
    price: 12,
    category: 'sets',
    image: getLidProductImage('C'),
    lidSizeCode: 'C',
    description: 'Thin-line replacement lid for medium storage jars.',
  },
  {
    id: 'thin-line-lid-d',
    name: 'Custom Thin-Line Replacement Lid',
    price: 13,
    category: 'sets',
    image: getLidProductImage('D'),
    lidSizeCode: 'D',
    description: 'Thin-line replacement lid for larger everyday jars.',
  },
  {
    id: 'thin-line-lid-b',
    name: 'Custom Thin-Line Replacement Lid',
    price: 13,
    category: 'sets',
    image: getLidProductImage('B'),
    lidSizeCode: 'B',
    description: 'Thin-line replacement lid for wide-mouth storage jars.',
  },
  {
    id: 'thin-line-lid-j',
    name: 'Custom Thin-Line Replacement Lid',
    price: 15,
    category: 'sets',
    image: getLidProductImage('J'),
    lidSizeCode: 'J',
    description: 'Thin-line replacement lid for our largest jar format.',
  },
];

/** Customer-browsable products only — lids are scan → design, not showcased. */
const BROWSE_PRODUCTS: ShopProduct[] = [
  {
    id: 'bamboo-seal-jar',
    name: 'Bamboo Seal Jar',
    price: 28,
    category: 'jars',
    image: productImages.storageTins,
    eco: true,
    description: 'Airtight glass jar with bamboo lid and silicone seal.',
  },
  {
    id: 'pantry-storage-jar',
    name: 'Pantry Storage Jar',
    price: 22,
    category: 'jars',
    image: productImages.jarSet,
    description: 'Stackable clear jar for dry goods.',
  },
  {
    id: '360-carafe',
    name: 'The 360 Carafe',
    price: 45,
    category: 'sets',
    image: productImages.artisanTins,
    eco: true,
    description: 'Signature Verre 360 carafe with matching lid.',
  },
  {
    id: 'starter-lid-bundle',
    name: 'Starter Jar Set',
    price: 38,
    category: 'sets',
    image: productImages.travelSet,
    eco: true,
    description: 'Curated jar set to get started with Verre 360.',
  },
];

export const SHOP_PRODUCTS: ShopProduct[] = [...LID_PRODUCTS, ...BROWSE_PRODUCTS];

export function getBrowseProducts(): ShopProduct[] {
  return BROWSE_PRODUCTS;
}

export function isLidProduct(product: ShopProduct): boolean {
  return product.lidSizeCode != null;
}

export function getShopProductById(id: string): ShopProduct | undefined {
  return SHOP_PRODUCTS.find(product => product.id === id);
}

export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function filterShopProducts(
  products: ShopProduct[],
  category: ShopCategoryId,
  query: string,
): ShopProduct[] {
  const normalizedQuery = query.trim().toLowerCase();

  return products.filter(product => {
    const matchesCategory =
      category === 'all' || product.category === category;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.description?.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });
}
