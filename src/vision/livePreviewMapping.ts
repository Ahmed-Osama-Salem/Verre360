import type { CircleScanResult } from './circleAnalyzer';
import {
  scoreLiveAlignment,
  scoreProbeAlignment,
} from './scanAlignmentScore';
import type {
  LiveScanDetail,
  LiveScanStatus,
  LidGuideSource,
  ScreenLidLock,
} from './liveScanStatus';
import type { ScanContourDebug } from './scanContourDebug';
import { mapBufferCircleToGuideScreen } from './scanGuideLayout';

/** Probe contour sits on inner lip — expand slightly for on-screen outer rim. */
const PROBE_RADIUS_SCALE = 1.08;
const PROBE_RADIUS_SCALE_LARGE = 1.14;

function probeRadiusScale(bufferW: number, bufferH: number, radiusPx: number): number {
  const bufMin = Math.min(bufferW, bufferH);
  if (bufMin <= 0 || radiusPx <= 0) {
    return PROBE_RADIUS_SCALE;
  }
  const fillRatio = (radiusPx * 2) / bufMin;
  if (fillRatio >= 0.34) {
    return PROBE_RADIUS_SCALE_LARGE;
  }
  if (fillRatio >= 0.28) {
    return 1.11;
  }
  return PROBE_RADIUS_SCALE;
}

function buildScreenLock(
  cx: number,
  cy: number,
  radiusPx: number,
  source: LidGuideSource,
  score: ReturnType<typeof scoreProbeAlignment>,
): ScreenLidLock {
  return {
    cx,
    cy,
    radiusPx: Math.max(10, radiusPx),
    fitPercent: score.fitPercent,
    fitTier: score.fitTier,
    source,
    diameterMm: score.diameterMm,
    sizePreview: score.sizePreview,
  };
}

/** Map OpenCV probe contour into the guide-aligned camera overlay. */
export function buildProbeScreenGuide(
  result: CircleScanResult,
  overlay: ScanContourDebug,
  screenW: number,
  screenH: number,
  steady: boolean,
  lidCentered: boolean,
): ScreenLidLock | null {
  if (!result.isCircular) {
    return null;
  }
  const mapped = mapBufferCircleToGuideScreen(
    overlay.chosen.cx,
    overlay.chosen.cy,
    overlay.chosen.radius,
    overlay.imageWidth,
    overlay.imageHeight,
    screenW,
    screenH,
    probeRadiusScale(
      overlay.imageWidth,
      overlay.imageHeight,
      overlay.chosen.radius,
    ),
  );
  const score = scoreProbeAlignment(result, steady, lidCentered);
  return buildScreenLock(
    mapped.cx,
    mapped.cy,
    mapped.radiusPx,
    'probe',
    score,
  );
}

/** Map live preview lid hint into the guide frame (updates every live frame). */
export function buildLiveScreenGuide(
  detail: LiveScanDetail,
  liveStatus: LiveScanStatus,
  screenW: number,
  screenH: number,
): ScreenLidLock | null {
  if (
    !detail.lidFound ||
    detail.previewWidth <= 0 ||
    detail.previewHeight <= 0 ||
    detail.effectiveLidDiameterPx <= 0
  ) {
    return null;
  }
  const mapped = mapBufferCircleToGuideScreen(
    detail.previewWidth / 2,
    detail.previewHeight / 2,
    detail.effectiveLidDiameterPx / 2,
    detail.previewWidth,
    detail.previewHeight,
    screenW,
    screenH,
    probeRadiusScale(
      detail.previewWidth,
      detail.previewHeight,
      detail.effectiveLidDiameterPx / 2,
    ),
  );
  const score = scoreLiveAlignment(detail, liveStatus);
  return buildScreenLock(
    mapped.cx,
    mapped.cy,
    mapped.radiusPx,
    'live',
    score,
  );
}

/** @deprecated Use buildProbeScreenGuide */
export function mapContourDebugToScreenLock(
  overlay: ScanContourDebug,
  screenW: number,
  screenH: number,
): ScreenLidLock {
  const mapped = mapBufferCircleToGuideScreen(
    overlay.chosen.cx,
    overlay.chosen.cy,
    overlay.chosen.radius,
    overlay.imageWidth,
    overlay.imageHeight,
    screenW,
    screenH,
    probeRadiusScale(
      overlay.imageWidth,
      overlay.imageHeight,
      overlay.chosen.radius,
    ),
  );
  return {
    cx: mapped.cx,
    cy: mapped.cy,
    radiusPx: mapped.radiusPx,
    fitPercent: 0,
    fitTier: 'poor',
    source: 'probe',
  };
}

/** Kept for tests — prefer mapBufferCircleToGuideScreen. */
export function mapPreviewPointCover(
  x: number,
  y: number,
  previewW: number,
  previewH: number,
  screenW: number,
  screenH: number,
): { x: number; y: number; scale: number } {
  if (previewW <= 0 || previewH <= 0 || screenW <= 0 || screenH <= 0) {
    return { x: screenW / 2, y: screenH / 2, scale: 1 };
  }
  const scale = Math.max(screenW / previewW, screenH / previewH);
  const offsetX = (screenW - previewW * scale) / 2;
  const offsetY = (screenH - previewH * scale) / 2;
  return {
    x: offsetX + x * scale,
    y: offsetY + y * scale,
    scale,
  };
}
