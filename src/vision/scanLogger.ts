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
  diameterPx?: number;
  scaleSource?: string;
  matchedSizeCode?: string | null;
  matchedNominalMm?: number | null;
  confidence?: string | null;
  rimContrastLuma?: number | null;
  sampleDiametersMm?: number[];
  skipReasons?: string[];
}): void {
  const {
    ok,
    finalDiameterMm,
    rawDiameterMm,
    diameterPx,
    scaleSource,
    matchedSizeCode,
    matchedNominalMm,
    confidence,
    rimContrastLuma,
    sampleDiametersMm,
    skipReasons,
  } = args;

  if (!ok || finalDiameterMm == null) {
    const failParts = [
      'FINAL',
      'FAIL',
      sampleDiametersMm?.length
        ? `samples_mm=[${sampleDiametersMm.map(d => d.toFixed(1)).join(', ')}]`
        : 'no valid samples',
      skipReasons?.length
        ? `skips=[${skipReasons.join(' | ')}]`
        : null,
    ].filter((part): part is string => part != null);
    scanLog(...failParts);
    return;
  }

  const parts = [
    'FINAL',
    `diameter=${finalDiameterMm.toFixed(1)}mm`,
    rawDiameterMm != null && rawDiameterMm !== finalDiameterMm
      ? `raw=${rawDiameterMm.toFixed(1)}mm`
      : null,
    diameterPx != null ? `diameter_px=${diameterPx.toFixed(1)}` : null,
    scaleSource != null ? `scale=${scaleSource}` : null,
    matchedSizeCode != null ? `match=${matchedSizeCode}` : null,
    matchedNominalMm != null ? `nominal=${matchedNominalMm}mm` : null,
    confidence != null ? `confidence=${confidence}` : null,
    rimContrastLuma != null ? `rimContrast=${rimContrastLuma.toFixed(1)}` : null,
    sampleDiametersMm?.length
      ? `samples_mm=[${sampleDiametersMm.map(d => d.toFixed(1)).join(', ')}]`
      : null,
  ].filter((part): part is string => part != null);

  scanLog(...parts);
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
