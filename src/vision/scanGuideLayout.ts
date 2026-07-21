import { Dimensions } from 'react-native';
import type { ScanHudDensity } from '../hooks/useScanHudDensity';
import { ms } from '../theme/scale';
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
  const maxRadius = halfGuide * 0.49;

  return {
    cx: layout.centerX + normX * halfGuide,
    cy: layout.centerY + normY * halfGuide,
    radiusPx: Math.max(10, Math.min(maxRadius, radiusScreen)),
  };
}

/** Frame position metrics for HUD alignment (current window dimensions). */
export function getScanFrameMetrics() {
  const { width: screenWidth, height: screenHeight } =
    Dimensions.get('window');
  const guideSize = screenWidth * SCAN_GUIDE_WIDTH_RATIO;
  const frameTop = screenHeight / 2 - guideSize / 2;
  const frameSideInset = (screenWidth - guideSize) / 2;
  // Mirrors the card-zone math in ScanGuideOverlay (CARD_GAP/CARD_WIDTH/
  // CARD_HEIGHT) so UI consumers (e.g. onboarding ghosts) can position against
  // the same card slot without measuring or touching the overlay itself.
  const cardGap = ms(20);
  const cardWidth = guideSize * 0.5;
  const cardHeight = cardWidth / 1.585;
  return {
    screenWidth,
    screenHeight,
    guideSize,
    frameTop,
    frameSideInset,
    cardGap,
    cardWidth,
    cardHeight,
  };
}

export const SCAN_HUD_GAP_ABOVE_FRAME = ms(8);

function estimateScanHudPanelHeight(density: ScanHudDensity): number {
  switch (density) {
    case 'tight':
      return ms(78);
    case 'regular':
      return ms(96);
    default:
      return ms(86);
  }
}

/** Position progress panel just above the guide frame (header stays at top). */
export function getScanHudHostTop(
  safeAreaTop: number,
  density: ScanHudDensity,
): number {
  const { frameTop } = getScanFrameMetrics();
  const anchoredTop =
    frameTop - SCAN_HUD_GAP_ABOVE_FRAME - estimateScanHudPanelHeight(density);
  return Math.max(safeAreaTop + ms(2), anchoredTop);
}
