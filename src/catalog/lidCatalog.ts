import {
  getShopProductById,
  type ShopProduct,
} from './shopProducts';
import {
  distanceForCandidate,
  effectiveMeasuredForEntry,
} from './lidMatching';
import {
  THIN_LINE_LID_CATALOG,
  getLidEntryBySizeCode,
  type LidSizeCode,
  type ThinLineLidEntry,
} from './thinLineLids';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';

export type LidRecommendation = {
  sizeCode: LidSizeCode;
  nominalMm: number;
  deltaMm: number;
  absDeltaMm: number;
  isConfirmed: boolean;
  confidence: 'high' | 'medium' | 'low';
  ambiguous: boolean;
  /** Customer copy — never includes mm. */
  title: string;
  subtitle: string;
  product: ShopProduct;
  catalogEntry: ThinLineLidEntry;
};

function customerCopy(
  _entry: ThinLineLidEntry,
  confidence: LidRecommendation['confidence'],
  ambiguous: boolean,
): { title: string; subtitle: string } {
  const productName = 'Your replacement lid';

  if (ambiguous) {
    return {
      title: productName,
      subtitle:
        'Two lids are very close — scan once more on a light flat surface if you want extra certainty.',
    };
  }

  switch (confidence) {
    case 'high':
      return {
        title: productName,
        subtitle:
          'Based on your scan, this is the replacement lid we recommend for your jar.',
      };
    case 'medium':
      return {
        title: productName,
        subtitle:
          'This is a good match for your lid. Scan again if you want to double-check.',
      };
    default:
      return {
        title: productName,
        subtitle: SCAN_GUIDE_COPY.resultRetrySurface,
      };
  }
}

export function getLidRecommendation(
  measuredMm: number | undefined,
): LidRecommendation | null {
  if (measuredMm == null || !Number.isFinite(measuredMm)) {
    return null;
  }

  const sorted = [...THIN_LINE_LID_CATALOG]
    .map(entry => {
      const effective = effectiveMeasuredForEntry(measuredMm, entry);
      return {
        entry,
        deltaMm: effective - entry.diameterMm,
        absDeltaMm: distanceForCandidate(measuredMm, entry),
      };
    })
    .sort((a, b) => a.absDeltaMm - b.absDeltaMm);

  if (sorted.length === 0) {
    return null;
  }

  const best = sorted[0];
  const second = sorted[1];
  const confidence: LidRecommendation['confidence'] =
    best.absDeltaMm <= 1.5
      ? 'high'
      : best.absDeltaMm <= 3
        ? 'medium'
        : 'low';

  const ambiguous =
    second != null && second.absDeltaMm - best.absDeltaMm <= 1;

  const product = getShopProductById(best.entry.shopProductId);
  if (product == null) {
    return null;
  }

  const { title, subtitle } = customerCopy(
    best.entry,
    confidence,
    ambiguous,
  );

  return {
    sizeCode: best.entry.sizeCode,
    nominalMm: best.entry.diameterMm,
    deltaMm: best.deltaMm,
    absDeltaMm: best.absDeltaMm,
    isConfirmed: best.entry.confirmed,
    confidence,
    ambiguous,
    title,
    subtitle,
    product,
    catalogEntry: best.entry,
  };
}

/** Direct path when inventory already knows the size — no lid measurement needed. */
export function getRecommendationForSizeCode(
  sizeCode: LidSizeCode,
): LidRecommendation | null {
  const entry = getLidEntryBySizeCode(sizeCode);
  if (entry == null) {
    return null;
  }
  const product = getShopProductById(entry.shopProductId);
  if (product == null) {
    return null;
  }
  const { title, subtitle } = customerCopy(entry, 'high', false);
  return {
    sizeCode: entry.sizeCode,
    nominalMm: entry.diameterMm,
    deltaMm: 0,
    absDeltaMm: 0,
    isConfirmed: entry.confirmed,
    confidence: 'high',
    ambiguous: false,
    title,
    subtitle: 'This is the replacement lid we recommend for your jar.',
    product,
    catalogEntry: entry,
  };
}
