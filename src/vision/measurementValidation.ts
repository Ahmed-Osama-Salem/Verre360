import {
  distanceForCandidate,
  effectiveMeasuredForEntry,
} from '../catalog/lidMatching';
import {
  CORRECTION_POOL_ENTRIES,
  scoreCorrectionPools,
} from '../catalog/correctionPoolScoring';
import { THIN_LINE_LID_CATALOG } from '../catalog/thinLineLids';
import { CAPTURE_CALIBRATION } from './captureCalibration';
import type { MeasurementClass } from './measurement/estimateMeasurementClass';
import type { LidSizeCode } from '../catalog/thinLineLids';

export type MeasurementDeltaStatus = 'pass' | 'warn' | 'fail' | 'none';

export type MeasurementDeltaResult = {
  status: MeasurementDeltaStatus;
  deltaMm: number | null;
  message: string;
};

export type LiveFillBands = {
  min: number;
  max: number;
};

/** Internal match result — use getLidRecommendation() for customer UI. */
export type ClosestLidMatch = {
  sizeCode: LidSizeCode;
  nominalMm: number;
  deltaMm: number;
  absDeltaMm: number;
  isConfirmed: boolean;
  confidence: 'high' | 'medium' | 'low';
  ambiguous: boolean;
  message: string;
};

export function getDynamicLiveFillBands(): LiveFillBands {
  return {
    min: CAPTURE_CALIBRATION.liveFillRatioMin,
    max: CAPTURE_CALIBRATION.liveFillRatioMax,
  };
}

export type ClosestLidMatchOptions = {
  measurementClass?: MeasurementClass;
  rimContrastLuma?: number;
  usePoolTiebreak?: boolean;
};

export function getClosestLidMatch(
  measuredMm: number | undefined,
  options?: ClosestLidMatchOptions,
): ClosestLidMatch | null {
  if (measuredMm == null || !Number.isFinite(measuredMm)) {
    return null;
  }

  const sorted = [...THIN_LINE_LID_CATALOG]
    .map(entry => {
      const effective = effectiveMeasuredForEntry(measuredMm, entry);
      return {
        ...entry,
        deltaMm: effective - entry.diameterMm,
        absDeltaMm: distanceForCandidate(measuredMm, entry),
      };
    })
    .sort((a, b) => a.absDeltaMm - b.absDeltaMm);

  if (sorted.length === 0) {
    return null;
  }

  let best = sorted[0];
  const second = sorted[1];
  const confidence: ClosestLidMatch['confidence'] =
    best.absDeltaMm <= 1.5
      ? 'high'
      : best.absDeltaMm <= 3
        ? 'medium'
        : 'low';

  let ambiguous =
    second != null && second.absDeltaMm - best.absDeltaMm <= 1;

  if (
    ambiguous &&
    options?.usePoolTiebreak &&
    options.measurementClass != null
  ) {
    const pools = scoreCorrectionPools({
      correctedMm: measuredMm,
      measurementClass: options.measurementClass,
      rimContrastLuma: options.rimContrastLuma,
    });
    const tied = sorted.filter(
      entry => entry.absDeltaMm - sorted[0].absDeltaMm <= 1,
    );
    let bestTied = tied[0];
    let bestCombined = -Infinity;
    for (const entry of tied) {
      const poolBoost = pools
        .filter(pool =>
          CORRECTION_POOL_ENTRIES[pool.poolId].includes(entry.sizeCode),
        )
        .reduce((max, pool) => Math.max(max, pool.score), 0);
      const fitScore = 1 / (1 + entry.absDeltaMm);
      const combined = fitScore * 0.78 + poolBoost * 0.22;
      if (combined > bestCombined) {
        bestCombined = combined;
        bestTied = entry;
      }
    }
    best = bestTied;
    ambiguous = tied.length > 1;
  }

  const message = ambiguous
    ? 'Ambiguous between nearby sizes — capture one more scan.'
    : confidence === 'high'
      ? 'Strong nearest-size match.'
      : confidence === 'medium'
        ? 'Acceptable match, consider one more scan for confidence.'
        : 'Weak match — distance/angle may be off.';

  return {
    sizeCode: best.sizeCode,
    nominalMm: best.diameterMm,
    deltaMm: best.deltaMm,
    absDeltaMm: best.absDeltaMm,
    isConfirmed: best.confirmed,
    confidence,
    ambiguous,
    message,
  };
}

export function evaluateMeasurementDelta(
  measuredMm: number | undefined,
  expectedMm: number | undefined,
  isCircular: boolean,
): MeasurementDeltaResult {
  if (expectedMm == null) {
    return { status: 'none', deltaMm: null, message: '' };
  }

  if (!isCircular || measuredMm == null) {
    return {
      status: 'fail',
      deltaMm: null,
      message: 'Could not compare — circular measurement required.',
    };
  }

  const deltaMm = measuredMm - expectedMm;
  const absDelta = Math.abs(deltaMm);
  const signed = deltaMm >= 0 ? `+${deltaMm.toFixed(1)}` : deltaMm.toFixed(1);

  if (absDelta <= CAPTURE_CALIBRATION.measurementPassDeltaMm) {
    return {
      status: 'pass',
      deltaMm,
      message: `Within ±${CAPTURE_CALIBRATION.measurementPassDeltaMm} mm (delta ${signed} mm)`,
    };
  }

  if (absDelta <= CAPTURE_CALIBRATION.measurementWarnDeltaMm) {
    return {
      status: 'warn',
      deltaMm,
      message: `Within ±${CAPTURE_CALIBRATION.measurementWarnDeltaMm} mm (delta ${signed} mm) — rounded-edge tolerance`,
    };
  }

  return {
    status: 'fail',
    deltaMm,
    message: `Outside ±${CAPTURE_CALIBRATION.measurementWarnDeltaMm} mm (delta ${signed} mm) — check distance and retune if needed`,
  };
}
