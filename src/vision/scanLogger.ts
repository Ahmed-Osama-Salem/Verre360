/** Fields logged after each capture — kept local to avoid circular imports. */
export type ScanLogResult = {
  isCircular: boolean;
  circularity: number;
  aspectRatio: number;
  confidence: number;
  diameterPx?: number;
  diameterMm?: number;
  rawDiameterMm?: number;
  measurementConfidence?: number;
  failureReason?: string;
  scaleSource?: string;
  mmPerPixelUsed?: number;
  cardLongEdgePx?: number;
  cardAspect?: number;
  distanceWarning?: string;
  tiltWarning?: string;
};

let verbose = false;

/** Turn on detailed card/lid contour logs (Scan tab debug flag or analyze verbose). */
export function setScanLogVerbose(enabled: boolean): void {
  verbose = enabled;
}

export function isScanLogVerbose(): boolean {
  return verbose;
}

function scanLog(...args: unknown[]): void {
  console.log('[scan]', ...args);
}

/** One-line summary — only when verbose logging is enabled. */
export function logScanSummary(result: ScanLogResult): void {
  if (!verbose) {
    return;
  }
  if (result.isCircular && result.diameterMm != null) {
    scanLog(
      'OK',
      `lid=${result.diameterMm.toFixed(1)}mm`,
      result.rawDiameterMm != null && result.rawDiameterMm !== result.diameterMm
        ? `(raw ${result.rawDiameterMm.toFixed(1)}mm)`
        : '',
      `scale=${result.scaleSource ?? 'none'}`,
      result.cardLongEdgePx != null
        ? `cardEdge=${result.cardLongEdgePx.toFixed(0)}px`
        : 'card=NOT_FOUND',
      `confidence=${result.confidence}%`,
    );
  } else {
    scanLog(
      'FAIL',
      result.failureReason ?? 'Unknown error',
      `scale=${result.scaleSource ?? 'none'}`,
      result.cardLongEdgePx != null
        ? `cardEdge=${result.cardLongEdgePx.toFixed(0)}px (card seen, lid not)`
        : 'card=NOT_FOUND',
    );
  }
}

export function logScanDetails(result: ScanLogResult): void {
  if (!verbose) {
    return;
  }
  scanLog('details', {
    isCircular: result.isCircular,
    diameterPx: result.diameterPx,
    diameterMm: result.diameterMm,
    rawDiameterMm: result.rawDiameterMm,
    scaleSource: result.scaleSource,
    mmPerPixelUsed: result.mmPerPixelUsed,
    cardLongEdgePx: result.cardLongEdgePx,
    cardAspect: result.cardAspect,
    circularity: result.circularity,
    aspectRatio: result.aspectRatio,
    confidence: result.confidence,
    measurementConfidence: result.measurementConfidence,
    failureReason: result.failureReason,
    distanceWarning: result.distanceWarning,
    tiltWarning: result.tiltWarning,
  });
}

/** Always-on summary after a scan session finishes (Metro / Xcode / Logcat). */
export function logFinalScanMeasurement(args: {
  ok: boolean;
  finalDiameterMm: number | null;
  rawDiameterMm?: number | null;
  matchedSizeCode?: string | null;
  sampleDiametersMm?: number[];
}): void {
  if (!__DEV__) {
    return;
  }
  const outcome = args.ok ? 'show' : 'fail';
  const spread =
    args.sampleDiametersMm != null && args.sampleDiametersMm.length >= 2
      ? Math.max(...args.sampleDiametersMm) -
        Math.min(...args.sampleDiametersMm)
      : null;
  console.log(
    `[measure] OUTCOME ${outcome} raw_med=${args.rawDiameterMm?.toFixed(1) ?? '—'} ` +
      `corrected_med=${args.finalDiameterMm?.toFixed(1) ?? '—'} spread=${spread?.toFixed(1) ?? '—'} ` +
      `match=${args.matchedSizeCode ?? '—'}`,
  );
}

export function logLidDiagnostics(info: {
  strictContours: number;
  sensitiveContours: number;
  bestRejected?: {
    circularity: number;
    aspectRatio: number;
    diameterPx: number;
    centerOffsetRatio: number;
    rejectReason: string;
  };
}): void {
  if (!verbose) {
    return;
  }
  scanLog(
    'lid search',
    `strictContours=${info.strictContours}`,
    `sensitiveContours=${info.sensitiveContours}`,
  );
  if (info.bestRejected != null) {
    const b = info.bestRejected;
    scanLog(
      'lid nearest reject',
      `circularity=${b.circularity.toFixed(3)} (need ≥0.82)`,
      `aspect=${b.aspectRatio.toFixed(3)} (need ≥0.9)`,
      `diameterPx=${b.diameterPx.toFixed(1)}`,
      `centerOffset=${(b.centerOffsetRatio * 100).toFixed(0)}% (max 22%)`,
      `reason=${b.rejectReason}`,
    );
  } else if (info.strictContours === 0 && info.sensitiveContours === 0) {
    scanLog(
      'lid hint',
      'No edges found in center region — try plain surface, reduce glare, center lid in guide.',
    );
  }
}
