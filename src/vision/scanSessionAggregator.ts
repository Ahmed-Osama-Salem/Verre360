import type { CircleScanResult } from './circleAnalyzer';
import {
  getClosestLidMatch,
  type ClosestLidMatch,
} from './measurementValidation';
import { THIN_LINE_LID_CATALOG } from '../catalog/thinLineLids';

export type ScanSamplePhase = 'probe' | 'burst';

export type ScanSampleRecord = {
  index: number;
  phase: ScanSamplePhase;
  filePath: string;
  result: CircleScanResult;
  measuredMm: number | null;
  accepted: boolean;
  skipReason: string | null;
  nominalMm: number | null;
  sizeCode: string | null;
  /** Reference card looked tilted — measurement scale is less trustworthy. */
  tilted: boolean;
};

export type ScanSessionSummary = {
  probeAttempts: number;
  burstAttempts: number;
  acceptedCount: number;
  skippedCount: number;
  medianMm: number | null;
  closestMatch: ClosestLidMatch | null;
  samples: ScanSampleRecord[];
  logLines: string[];
};

export type ScanSessionLogSink = (line: string) => void;

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** Drop single-shot glare outliers (e.g. B → J, H → 69 mm glitch) before median. */
function robustMedian(values: number[]): number {
  if (values.length <= 2) {
    return median(values);
  }
  const initial = median(values);
  const maxDelta = initial < 66 ? 5 : 12;
  const filtered = values.filter(v => Math.abs(v - initial) <= maxDelta);
  return median(filtered.length >= 2 ? filtered : values);
}

export function hasAcceptedSample(samples: ScanSampleRecord[]): boolean {
  return samples.some(sample => sample.accepted && sample.measuredMm != null);
}

export function classifyScanSample(
  result: CircleScanResult,
): { accepted: boolean; skipReason: string | null; measuredMm: number | null } {
  if (!result.isCircular) {
    return {
      accepted: false,
      skipReason: result.failureReason ?? 'Lid circle not detected',
      measuredMm: null,
    };
  }
  if (result.scaleSource !== 'card') {
    return {
      accepted: false,
      skipReason: 'Reference card not detected in photo',
      measuredMm: result.diameterMm ?? null,
    };
  }
  if (result.diameterMm == null || !Number.isFinite(result.diameterMm)) {
    return {
      accepted: false,
      skipReason: 'Could not compute diameter in mm',
      measuredMm: null,
    };
  }
  // lowContrast is kept on the result for diagnostics/tuning only — we no longer
  // reject here; the analyzer applies a low-contrast measurement path instead.
  return {
    accepted: true,
    skipReason: null,
    measuredMm: result.diameterMm,
  };
}

export function buildSampleRecord(
  index: number,
  phase: ScanSamplePhase,
  filePath: string,
  result: CircleScanResult,
): ScanSampleRecord {
  const { accepted, skipReason, measuredMm } = classifyScanSample(result);
  const match =
    measuredMm != null
      ? getClosestLidMatch(measuredMm, {
          measurementClass: result.measurementClass,
          rimContrastLuma: result.rimContrastLuma,
          usePoolTiebreak: true,
        })
      : null;
  return {
    index,
    phase,
    filePath,
    result,
    measuredMm,
    accepted,
    skipReason,
    nominalMm: match?.nominalMm ?? null,
    sizeCode: match?.sizeCode ?? null,
    tilted: result.tiltWarning != null,
  };
}

/**
 * Choose which accepted samples drive the final measurement. Burst shots are
 * taken after the user locks in (steadier than early probes), and non-tilted
 * shots scale correctly, so we prefer those — falling back gracefully so a
 * usable measurement is never discarded.
 */
function pickMeasurementPool(
  accepted: ScanSampleRecord[],
): ScanSampleRecord[] {
  const burst = accepted.filter(s => s.phase === 'burst');
  const burstSteady = burst.filter(s => !s.tilted);
  if (burstSteady.length > 0) {
    return burstSteady;
  }
  if (burst.length > 0) {
    return burst;
  }
  const steady = accepted.filter(s => !s.tilted);
  if (steady.length > 0) {
    return steady;
  }
  return accepted;
}

export function formatSampleLogLine(sample: ScanSampleRecord): string {
  const tag = sample.phase === 'probe' ? 'PROBE' : 'BURST';
  if (!sample.accepted) {
    return `[${tag} #${sample.index}] SKIP — ${sample.skipReason}`;
  }
  const raw = sample.result.rawDiameterMm;
  const corrected = sample.measuredMm!;
  const rawNote =
    raw != null && Math.abs(raw - corrected) > 0.05
      ? ` (raw ${raw.toFixed(1)} mm)`
      : '';
  return `[${tag} #${sample.index}] OK — ${corrected.toFixed(
    1,
  )} mm${rawNote} → Size ${sample.sizeCode} (${sample.nominalMm} mm nominal)`;
}

export function aggregateScanSession(
  samples: ScanSampleRecord[],
  log: ScanSessionLogSink,
): ScanSessionSummary {
  const probeAttempts = samples.filter(s => s.phase === 'probe').length;
  const burstAttempts = samples.filter(s => s.phase === 'burst').length;
  const accepted = samples.filter(s => s.accepted && s.measuredMm != null);
  const skippedCount = samples.length - accepted.length;

  log('── Aggregate ──');
  log(
    `Total shots: ${samples.length} (${probeAttempts} probes, ${burstAttempts} burst)`,
  );
  log(`Accepted: ${accepted.length} · Skipped: ${skippedCount}`);

  if (accepted.length === 0) {
    log('No valid measurements — cannot suggest a lid');
    return {
      probeAttempts,
      burstAttempts,
      acceptedCount: 0,
      skippedCount,
      medianMm: null,
      closestMatch: null,
      samples,
      logLines: [],
    };
  }

  const pool = pickMeasurementPool(accepted);
  const diameters = pool.map(s => s.measuredMm!);
  const medianMm = Math.round(robustMedian(diameters) * 10) / 10;
  const referenceSample = pool.find(s => s.result.measurementClass != null);
  const closestMatch = getClosestLidMatch(medianMm, {
    measurementClass: referenceSample?.result.measurementClass,
    rimContrastLuma: referenceSample?.result.rimContrastLuma,
    usePoolTiebreak: true,
  });

  log(
    `Measurement pool: ${pool.length} of ${accepted.length} accepted shots (${pool[0].phase}-based${pool.some(s => s.tilted) ? '' : ', steady'})`,
  );
  log(`Diameter samples (mm): ${diameters.map(d => d.toFixed(1)).join(', ')}`);
  log(`Median diameter: ${medianMm.toFixed(1)} mm`);
  if (closestMatch != null) {
    log(
      `Suggested lid: Size ${closestMatch.sizeCode} (${closestMatch.nominalMm} mm nominal, ${closestMatch.confidence} confidence)`,
    );
    log(`Match note: ${closestMatch.message}`);
  }

  const nominalCounts = new Map<number, number>();
  for (const sample of pool) {
    if (sample.nominalMm != null) {
      nominalCounts.set(
        sample.nominalMm,
        (nominalCounts.get(sample.nominalMm) ?? 0) + 1,
      );
    }
  }
  if (nominalCounts.size > 0) {
    const votes = [...nominalCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([mm, count]) => {
        const entry = THIN_LINE_LID_CATALOG.find(e => e.diameterMm === mm);
        const label = entry?.shortLabel ?? `${mm}mm`;
        return `${label}×${count}`;
      })
      .join(', ');
    log(`Per-shot nearest votes: ${votes}`);
  }

  return {
    probeAttempts,
    burstAttempts,
    acceptedCount: accepted.length,
    skippedCount,
    medianMm,
    closestMatch,
    samples,
    logLines: [],
  };
}

/** Pick the accepted sample closest to the session median for preview metadata. */
export function pickRepresentativeSample(
  samples: ScanSampleRecord[],
  medianMm: number,
): ScanSampleRecord | null {
  const accepted = samples.filter(s => s.accepted && s.measuredMm != null);
  if (accepted.length === 0) {
    return null;
  }
  const pool = pickMeasurementPool(accepted);
  let best = pool[0];
  let bestDist = Math.abs(best.measuredMm! - medianMm);
  for (let i = 1; i < pool.length; i++) {
    const dist = Math.abs(pool[i].measuredMm! - medianMm);
    if (dist < bestDist) {
      best = pool[i];
      bestDist = dist;
    }
  }
  return best;
}

export function buildAggregatedResult(
  representative: ScanSampleRecord,
  medianMm: number,
  summary: ScanSessionSummary,
): CircleScanResult {
  return {
    ...representative.result,
    diameterMm: medianMm,
    measurementConfidence:
      summary.closestMatch?.confidence === 'high'
        ? 90
        : summary.closestMatch?.confidence === 'medium'
          ? 72
          : 55,
  };
}

export function buildFailureResult(
  lastResult: CircleScanResult | null,
  message: string,
): CircleScanResult {
  if (lastResult != null && !lastResult.isCircular) {
    return lastResult;
  }
  return {
    isCircular: false,
    circularity: 0,
    aspectRatio: 0,
    confidence: 0,
    failureReason: message,
    scaleSource: lastResult?.scaleSource,
  };
}
