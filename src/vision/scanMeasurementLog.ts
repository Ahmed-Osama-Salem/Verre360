import type { ScanSessionLogSink, ScanSessionSummary } from './scanSessionAggregator';
import type { ScanSampleRecord } from './scanSessionAggregator';
import type { VerifyScanSessionResult } from './scanSessionVerification';

/** Metro + in-session logs for Phase 3 measurement study. Filter with `[measure]`. */
export function emitMeasureLog(line: string, sink?: ScanSessionLogSink): void {
  if (__DEV__) {
    console.log(line);
  }
  sink?.(line);
}

function round1(mm: number): number {
  return Math.round(mm * 10) / 10;
}

/** max − min; returns 0 for a single value. */
export function computeRange(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  if (values.length === 1) {
    return 0;
  }
  return Math.max(...values) - Math.min(...values);
}

function formatPx(value: number | undefined): string {
  return value != null ? value.toFixed(1) : '—';
}

export function formatShotMeasureLine(sample: ScanSampleRecord): string {
  const tag = sample.phase === 'probe' ? 'PROBE' : 'BURST';
  if (!sample.accepted) {
    return `[measure] ${tag} #${sample.index} SKIP — ${sample.skipReason}`;
  }
  if (sample.phase === 'probe') {
    return `[measure] PROBE #${sample.index} OK`;
  }
  const raw = sample.result.rawDiameterMm;
  const cls = sample.result.measurementClass ?? '—';
  const corrected = sample.measuredMm!;
  const code = sample.sizeCode ?? '—';
  const rawPart = raw != null ? `raw=${raw.toFixed(1)}` : 'raw=—';
  const diaPart = `diaPx=${formatPx(sample.result.diameterPx)}`;
  const cardPart =
    sample.result.cardLongEdgePx != null
      ? `card=${sample.result.cardLongEdgePx.toFixed(0)}px`
      : 'card=—';
  const scalePart =
    sample.result.mmPerPixelUsed != null
      ? `mmPx=${sample.result.mmPerPixelUsed.toFixed(5)}`
      : 'mmPx=—';
  return (
    `[measure] BURST #${sample.index} ${rawPart} ${diaPart} ${cardPart} ` +
    `${scalePart} class=${cls} → ${corrected.toFixed(1)}mm → ${code}`
  );
}

export function formatSessionPoolLine(args: {
  rawMedianMm: number | null;
  correctedMedianMm: number;
  measurementClass: string | null;
  spreadMm: number | null;
  rawRangeMm: number | null;
  diameterPxRange: number | null;
  cardEdgePxRange: number | null;
  rawSamplesMm: number[];
  correctedSamplesMm: number[];
  votes: string;
  matchCode: string | null;
  matchNominalMm: number | null;
}): string {
  const {
    rawMedianMm,
    correctedMedianMm,
    measurementClass,
    spreadMm,
    rawRangeMm,
    diameterPxRange,
    cardEdgePxRange,
    rawSamplesMm,
    correctedSamplesMm,
    votes,
    matchCode,
    matchNominalMm,
  } = args;
  const spread =
    spreadMm != null ? `spread=${spreadMm.toFixed(1)}` : 'spread=—';
  const rawMed =
    rawMedianMm != null ? `raw_med=${rawMedianMm.toFixed(1)}` : 'raw_med=—';
  const rawRange =
    rawRangeMm != null ? `raw_range=${rawRangeMm.toFixed(1)}` : 'raw_range=—';
  const diaRange =
    diameterPxRange != null
      ? `dia_range=${diameterPxRange.toFixed(1)}px`
      : null;
  const cardRange =
    cardEdgePxRange != null
      ? `card_range=${cardEdgePxRange.toFixed(0)}px`
      : null;
  const raws =
    rawSamplesMm.length > 0
      ? `raws=[${rawSamplesMm.map(v => v.toFixed(1)).join(',')}]`
      : null;
  const corrected = `corrected=[${correctedSamplesMm.map(v => v.toFixed(1)).join(',')}]`;
  const cls = measurementClass ?? '—';
  const match =
    matchCode != null && matchNominalMm != null
      ? `match=${matchCode}(${matchNominalMm}mm)`
      : 'match=—';
  const parts = [
    '[measure] pool',
    rawMed,
    rawRange,
    `corrected_med=${correctedMedianMm.toFixed(1)}`,
    `class=${cls}`,
    spread,
    diaRange,
    cardRange,
    raws,
    corrected,
    `votes=${votes}`,
    match,
  ].filter((part): part is string => part != null);
  return parts.join(' ');
}

export function formatVerificationMeasureLine(
  result: VerifyScanSessionResult,
  medianMm: number | null,
): string {
  const spread =
    result.spreadMm != null ? `${result.spreadMm.toFixed(1)}mm` : '—';
  const median = medianMm != null ? `${medianMm.toFixed(1)}mm` : '—';
  const probe = result.probeSizeCode ?? '—';
  const reasons =
    result.reasons.length > 0 ? result.reasons.join(',') : 'none';
  return (
    `[measure] verify ${result.sessionClass} ` +
    `votes=${result.votes.formatted} spread=${spread} median=${median} ` +
    `probe=${probe} reasons=${reasons} → ${result.decision}`
  );
}

export function formatSessionOutcomeLine(args: {
  outcome: 'show' | 'rescan' | 'fail';
  rawMedianMm: number | null;
  rawRangeMm: number | null;
  correctedMedianMm: number | null;
  measurementClass: string | null;
  spreadMm: number | null;
  diameterPxRange: number | null;
  cardEdgePxRange: number | null;
  matchCode: string | null;
  votes: string;
  verifyClass?: string | null;
  verifyReasons?: readonly string[];
}): string {
  const {
    outcome,
    rawMedianMm,
    rawRangeMm,
    correctedMedianMm,
    measurementClass,
    spreadMm,
    diameterPxRange,
    cardEdgePxRange,
    matchCode,
    votes,
    verifyClass,
    verifyReasons,
  } = args;
  const rawMed =
    rawMedianMm != null ? rawMedianMm.toFixed(1) : '—';
  const rawRange =
    rawRangeMm != null ? rawRangeMm.toFixed(1) : '—';
  const correctedMed =
    correctedMedianMm != null ? correctedMedianMm.toFixed(1) : '—';
  const spread =
    spreadMm != null ? spreadMm.toFixed(1) : '—';
  const diaRange =
    diameterPxRange != null ? diameterPxRange.toFixed(1) : '—';
  const cardRange =
    cardEdgePxRange != null ? cardEdgePxRange.toFixed(0) : '—';
  const cls = measurementClass ?? '—';
  const match = matchCode ?? '—';
  const verify = verifyClass ?? '—';
  const reasons =
    verifyReasons != null && verifyReasons.length > 0
      ? verifyReasons.join(',')
      : 'none';
  return (
    `[measure] OUTCOME ${outcome} ` +
    `raw_med=${rawMed} raw_range=${rawRange} corrected_med=${correctedMed} ` +
    `class=${cls} spread=${spread} dia_range=${diaRange}px ` +
    `card_range=${cardRange}px votes=${votes} match=${match} ` +
    `verify=${verify} reasons=${reasons}`
  );
}

export function logShotMeasurement(
  sample: ScanSampleRecord,
  sink?: ScanSessionLogSink,
): void {
  emitMeasureLog(formatShotMeasureLine(sample), sink);
}

export function logSessionPool(
  args: Parameters<typeof formatSessionPoolLine>[0],
  sink?: ScanSessionLogSink,
): void {
  emitMeasureLog(formatSessionPoolLine(args), sink);
}

export function logVerificationMeasure(
  result: VerifyScanSessionResult,
  medianMm: number | null,
  sink?: ScanSessionLogSink,
): void {
  emitMeasureLog(formatVerificationMeasureLine(result, medianMm), sink);
}

export function logSessionOutcome(
  args: Parameters<typeof formatSessionOutcomeLine>[0],
  sink?: ScanSessionLogSink,
): void {
  emitMeasureLog(formatSessionOutcomeLine(args), sink);
}

export function logSessionOutcomeFromSummary(
  outcome: 'show' | 'rescan' | 'fail',
  summary: ScanSessionSummary,
  verification?: VerifyScanSessionResult | null,
  sink?: ScanSessionLogSink,
): void {
  logSessionOutcome(
    {
      outcome,
      rawMedianMm: summary.rawMedianMm,
      rawRangeMm: summary.rawRangeMm,
      correctedMedianMm: summary.medianMm,
      measurementClass: summary.measurementClass,
      spreadMm: summary.spreadMm,
      diameterPxRange: summary.diameterPxRange,
      cardEdgePxRange: summary.cardEdgePxRange,
      matchCode: summary.closestMatch?.sizeCode ?? null,
      votes: summary.votesFormatted,
      verifyClass: verification?.sessionClass ?? null,
      verifyReasons: verification?.reasons,
    },
    sink,
  );
}

export { round1 };
