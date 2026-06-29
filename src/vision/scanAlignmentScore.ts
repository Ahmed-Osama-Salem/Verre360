import type { CircleScanResult } from './circleAnalyzer';
import { getClosestLidMatch } from './measurementValidation';
import type { LiveScanDetail, LiveScanStatus } from './liveScanStatus';
import { LIVE_SCAN, SCAN_ALIGNMENT } from './captureCalibration';

export type AlignmentTier = 'poor' | 'ok' | 'good';

export type AlignmentScore = {
  fitPercent: number;
  fitTier: AlignmentTier;
  diameterMm?: number;
  sizePreview?: string;
};

function tierForPercent(percent: number): AlignmentTier {
  if (percent >= SCAN_ALIGNMENT.goodFitPercent) {
    return 'good';
  }
  if (percent >= 60) {
    return 'ok';
  }
  return 'poor';
}

/** OpenCV probe — authoritative alignment + measurement preview. */
export function scoreProbeAlignment(
  result: CircleScanResult,
  steady: boolean,
  lidCentered: boolean,
): AlignmentScore {
  if (!result.isCircular) {
    return { fitPercent: 0, fitTier: 'poor' };
  }

  let fit = Math.min(100, result.confidence);

  if (result.scaleSource === 'card') {
    fit += 8;
  } else {
    fit -= 12;
  }

  if (result.rimContrastLuma != null) {
    if (result.rimContrastLuma >= 90) {
      fit += 6;
    } else if (result.rimContrastLuma < 50) {
      // Dark lids on black surfaces — low rim gap is expected, not misalignment.
      fit += 4;
    } else {
      fit -= 4;
    }
  }

  if (result.tiltWarning != null) {
    fit -= 10;
  }

  if (steady) {
    fit += 5;
  }
  if (lidCentered) {
    fit += 4;
  }

  fit = Math.round(Math.min(100, Math.max(0, fit)));

  let diameterMm: number | undefined;
  let sizePreview: string | undefined;
  if (result.diameterMm != null && result.scaleSource === 'card') {
    diameterMm = result.diameterMm;
    const match = getClosestLidMatch(result.diameterMm);
    if (match != null && match.confidence !== 'low') {
      sizePreview = `Size ${match.sizeCode}`;
    }
  }

  return {
    fitPercent: fit,
    fitTier: tierForPercent(fit),
    diameterMm,
    sizePreview,
  };
}

/** Live Y-plane — capped below probe; drives smooth circle between probes. */
export function scoreLiveAlignment(
  detail: LiveScanDetail,
  liveStatus: LiveScanStatus,
): AlignmentScore {
  if (!detail.lidFound || detail.previewWidth <= 0) {
    return { fitPercent: 0, fitTier: 'poor' };
  }

  const sizeRatio =
    detail.previewHeight > 0
      ? detail.effectiveLidDiameterPx / Math.min(detail.previewWidth, detail.previewHeight)
      : 0;
  const sizeOk =
    sizeRatio >= LIVE_SCAN.lidMinSizeRatio &&
    sizeRatio <= LIVE_SCAN.lidMaxSizeRatio;

  let fit = 28;
  if (detail.cardFound) {
    fit += 18;
  }
  if (sizeOk) {
    fit += 16;
  }
  if (detail.lidCentered) {
    fit += 12;
  }
  if (detail.steady) {
    fit += 10;
  }
  if (liveStatus === 'ready' || liveStatus === 'align') {
    fit += 8;
  }

  fit = Math.round(
    Math.min(SCAN_ALIGNMENT.liveFitCap, Math.max(0, fit)),
  );

  return {
    fitPercent: fit,
    fitTier: tierForPercent(fit),
  };
}
