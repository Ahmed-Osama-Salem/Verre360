import type { LidSizeCode } from '../catalog/thinLineLids';
import { THIN_LINE_LID_CATALOG } from '../catalog/thinLineLids';
import { distanceForCandidate } from '../catalog/lidMatching';
import type { MeasurementClass } from '../vision/measurement/estimateMeasurementClass';

export type CorrectionPoolId =
  | 'compact_primary'
  | 'compact_secondary'
  | 'standard_band'
  | 'wide_band';

/** Catalog owns pool → entry mapping. Correction layer never imports this. */
export const CORRECTION_POOL_ENTRIES: Record<CorrectionPoolId, LidSizeCode[]> = {
  compact_primary: ['E'],
  compact_secondary: ['I', 'H'],
  standard_band: ['C', 'D'],
  wide_band: ['B', 'J'],
};

const POOLS_BY_CLASS: Record<MeasurementClass, CorrectionPoolId[]> = {
  compact: ['compact_primary', 'compact_secondary'],
  standard: ['standard_band', 'wide_band'],
  wide: ['wide_band', 'standard_band'],
};

export type ScoredPool = {
  poolId: CorrectionPoolId;
  score: number;
};

export type PoolScoreInput = {
  correctedMm: number;
  measurementClass: MeasurementClass;
  rimContrastLuma?: number;
};

/**
 * Score candidate pools for ambiguous matching — not used in correction.
 * Higher score = better lip-aware fit to pool entries.
 */
export function scoreCorrectionPools(input: PoolScoreInput): ScoredPool[] {
  const poolIds = POOLS_BY_CLASS[input.measurementClass];
  const rimFactor =
    input.rimContrastLuma != null
      ? Math.min(1, input.rimContrastLuma / 120)
      : 0.5;

  return poolIds
    .map(poolId => {
      const codes = CORRECTION_POOL_ENTRIES[poolId];
      const entries = THIN_LINE_LID_CATALOG.filter(e =>
        codes.includes(e.sizeCode),
      );
      if (entries.length === 0) {
        return { poolId, score: 0 };
      }
      let bestDist = Infinity;
      for (const entry of entries) {
        const dist = distanceForCandidate(input.correctedMm, entry);
        if (dist < bestDist) {
          bestDist = dist;
        }
      }
      const fitScore = 1 / (1 + bestDist);
      return { poolId, score: fitScore * (0.85 + rimFactor * 0.15) };
    })
    .sort((a, b) => b.score - a.score);
}

export function entriesForPool(poolId: CorrectionPoolId) {
  const codes = CORRECTION_POOL_ENTRIES[poolId];
  return THIN_LINE_LID_CATALOG.filter(e => codes.includes(e.sizeCode));
}
