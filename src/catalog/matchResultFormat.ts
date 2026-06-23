import type { LidRecommendation } from './lidCatalog';
import type { ShopProduct } from './shopProducts';
import {
  getLidEntryByShopProductId,
  getLidEntryBySizeCode,
  type LidSizeCode,
  type ThinLineLidEntry,
} from './thinLineLids';
import type { CircleScanResult } from '../vision/circleAnalyzer';

export type ProductSizeInfo = {
  sizeCode: LidSizeCode;
  label: string;
  diameterMm: number;
};

export function getProductSizeInfo(
  product: ShopProduct,
): ProductSizeInfo | null {
  const entry = getLidEntryByShopProductId(product.id);
  if (entry == null) {
    return null;
  }
  return {
    sizeCode: entry.sizeCode,
    label: entry.shortLabel,
    diameterMm: entry.diameterMm,
  };
}

export function formatLidSizeWithMm(entry: ThinLineLidEntry): string {
  return `${entry.shortLabel} · ${entry.diameterMm} mm`;
}

export function formatLidSizeMm(sizeCode: LidSizeCode): string | null {
  const entry = getLidEntryBySizeCode(sizeCode);
  return entry != null ? `${entry.diameterMm} mm` : null;
}

export function formatLidSku(sizeCode: LidSizeCode): string {
  return `V360-TL-${sizeCode}`;
}

/** Customer-facing match score derived from measurement delta. */
export function computeMatchPercent(
  absDeltaMm: number,
  ambiguous: boolean,
): number {
  const base = Math.round(100 - absDeltaMm * 2.8);
  const capped = Math.max(72, Math.min(99, base));
  return ambiguous ? Math.min(capped, 88) : capped;
}

export function formatProductDisplayName(title: string): string {
  return title.replace(' · ', ' – ');
}

export function matchQualityLabel(
  confidence: LidRecommendation['confidence'],
  ambiguous: boolean,
  matchPercent: number,
): string {
  if (ambiguous) {
    return 'Close call — rescan to confirm';
  }
  if (confidence === 'high' && matchPercent >= 90) {
    return 'Excellent match';
  }
  if (confidence === 'high' || confidence === 'medium') {
    return 'Good match';
  }
  return 'Try scanning again for a clearer match';
}

export type ScanSummaryRow = {
  label: string;
  value: string;
  positive?: boolean;
};

export function buildCustomerScanSummaryRows(args: {
  result: CircleScanResult;
  matchPercent: number | null;
  recommendation: LidRecommendation | null;
}): ScanSummaryRow[] {
  const { result, matchPercent, recommendation } = args;
  const lidDetected = result.isCircular && result.diameterMm != null;
  const cardUsed = result.scaleSource === 'card';

  const rows: ScanSummaryRow[] = [
    {
      label: 'Lid detected',
      value: lidDetected ? 'Yes' : 'No',
      positive: lidDetected,
    },
    {
      label: 'Reference card',
      value: cardUsed ? 'Used for accuracy' : 'Not detected',
      positive: cardUsed,
    },
  ];

  if (matchPercent != null && recommendation != null) {
    rows.push({
      label: 'Fit confidence',
      value: `${matchPercent}% · ${matchQualityLabel(
        recommendation.confidence,
        recommendation.ambiguous,
        matchPercent,
      )}`,
      positive:
        recommendation.confidence === 'high' && !recommendation.ambiguous,
    });
  }

  return rows;
}

/** @deprecated Internal / legacy — prefer buildCustomerScanSummaryRows. */
export function buildScanSummaryRows(args: {
  result: CircleScanResult;
  recommendation: LidRecommendation | null;
  matchPercent: number | null;
}): ScanSummaryRow[] {
  const { result, recommendation, matchPercent } = args;
  const lidDetected = result.isCircular && result.diameterMm != null;
  const cardUsed = result.scaleSource === 'card';

  const rows: ScanSummaryRow[] = [
    {
      label: 'Lid detected',
      value: lidDetected ? 'Yes' : 'No',
      positive: lidDetected,
    },
    {
      label: 'Reference card',
      value: cardUsed ? 'Used for accuracy' : 'Not detected',
      positive: cardUsed,
    },
  ];

  if (recommendation != null) {
    rows.push({
      label: 'Recommended size',
      value: formatLidSizeWithMm(recommendation.catalogEntry),
      positive: true,
    });
  }

  if (matchPercent != null && recommendation != null) {
    rows.push({
      label: 'Match confidence',
      value: `${matchPercent}% · ${matchQualityLabel(
        recommendation.confidence,
        recommendation.ambiguous,
        matchPercent,
      )}`,
      positive:
        recommendation.confidence === 'high' && !recommendation.ambiguous,
    });
  }

  return rows;
}

export function formatScanTip(result: CircleScanResult): string | null {
  if (result.tiltWarning) {
    return 'Hold your phone straight above the lid for the most accurate match.';
  }
  if (result.distanceWarning) {
    return result.distanceWarning;
  }
  return null;
}
