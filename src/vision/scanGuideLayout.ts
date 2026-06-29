import { CIRCLE_THRESHOLDS } from './circleThresholds';

/** Matches ScanGuideOverlay — lid zone is 72% of screen width, vertically centered. */
export const SCAN_GUIDE_WIDTH_RATIO = 0.72;

export type ScanGuideLayout = {
  guideSize: number;
  centerX: number;
  centerY: number;
  roiRatio: number;
};

export function getScanGuideLayout(
  screenW: number,
  screenH: number,
): ScanGuideLayout {
  const guideSize = screenW * SCAN_GUIDE_WIDTH_RATIO;
  return {
    guideSize,
    centerX: screenW / 2,
    centerY: screenH / 2,
    roiRatio: CIRCLE_THRESHOLDS.roiWidthRatio,
  };
}

/**
 * Map a circle from analysis / live buffer space into the on-screen guide ROI.
 * Radius uses diameter / frameMin (same fill ratio as live gating) so probe
 * and preview sizes stay comparable. Center offset uses the 70% ROI.
 */
export function mapBufferCircleToGuideScreen(
  centerX: number,
  centerY: number,
  radiusPx: number,
  bufferW: number,
  bufferH: number,
  screenW: number,
  screenH: number,
  radiusScale = 1,
): { cx: number; cy: number; radiusPx: number } {
  const layout = getScanGuideLayout(screenW, screenH);
  const bufMin = Math.min(bufferW, bufferH);
  if (bufMin <= 0 || radiusPx <= 0) {
    return {
      cx: layout.centerX,
      cy: layout.centerY,
      radiusPx: layout.guideSize * 0.18,
    };
  }

  const roiSide = bufMin * layout.roiRatio;
  const bufCenterX = bufferW / 2;
  const bufCenterY = bufferH / 2;
  const normX = (centerX - bufCenterX) / roiSide;
  const normY = (centerY - bufCenterY) / roiSide;
  const halfGuide = layout.guideSize / 2;

  const fillRatio = (radiusPx * 2) / bufMin;
  const radiusScreen = fillRatio * halfGuide * radiusScale;
  const maxRadius =
    fillRatio >= CIRCLE_THRESHOLDS.largeLidLowContrastFillRatio
      ? halfGuide * 0.54
      : fillRatio >= CIRCLE_THRESHOLDS.mediumLidLowContrastFillRatio
        ? halfGuide * 0.51
        : halfGuide * 0.49;

  return {
    cx: layout.centerX + normX * halfGuide,
    cy: layout.centerY + normY * halfGuide,
    radiusPx: Math.max(10, Math.min(maxRadius, radiusScreen)),
  };
}
