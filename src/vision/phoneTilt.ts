import type { CircleScanResult } from './circleAnalyzer';
import { PHONE_TILT } from './captureCalibration';
import type { ScanSampleRecord } from './scanSessionAggregator';

/**
 * Lateral gravity fraction for camera-down scanning (portrait, back camera at table).
 * Gravity aligns with device Z when parallel; tilt toward the user adds Y.
 */
export function computeLateralGravityFraction(
  x: number,
  y: number,
  z: number,
): number {
  const total = Math.sqrt(x * x + y * y + z * z);
  if (total < 0.5) {
    return 1;
  }
  return Math.sqrt(x * x + y * y) / total;
}

export function isPhoneParallelByGravity(lateralFraction: number): boolean {
  return lateralFraction <= PHONE_TILT.maxLateralGravityFraction;
}

/** Normalized gravity in the phone screen plane (camera-down scanning pose). */
export function computeGravityTiltPlane(
  x: number,
  y: number,
  z: number,
): {
  gravityX: number;
  gravityY: number;
  lateralGravityFraction: number;
} {
  const total = Math.sqrt(x * x + y * y + z * z);
  if (total < 0.5) {
    return { gravityX: 0, gravityY: 0, lateralGravityFraction: 1 };
  }
  return {
    gravityX: x / total,
    gravityY: y / total,
    lateralGravityFraction: Math.sqrt(x * x + y * y) / total,
  };
}

/** User-facing tilt angle for the bullseye UI (small-angle approx). */
export function lateralFractionToTiltDegrees(lateralFraction: number): number {
  const clamped = Math.min(1, Math.max(0, lateralFraction));
  return (Math.asin(clamped) * 180) / Math.PI;
}

/** Phone marker offset inside the bullseye (px). Follows gravity X/Y. */
export function bullseyeDotOffsetPx(
  gravityX: number,
  gravityY: number,
  ringRadiusPx: number,
): { x: number; y: number } {
  const sensitivity = ringRadiusPx * 2.8;
  const maxTravel = ringRadiusPx * 0.72;
  let offsetX = gravityX * sensitivity;
  let offsetY = -gravityY * sensitivity;
  const magnitude = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
  if (magnitude > maxTravel && magnitude > 0) {
    const scale = maxTravel / magnitude;
    offsetX *= scale;
    offsetY *= scale;
  }
  return { x: offsetX, y: offsetY };
}

/** Rotation (deg) for a small phone glyph aligned with tilt direction. */
export function bullseyePhoneRotationDeg(
  gravityX: number,
  gravityY: number,
): number {
  if (Math.abs(gravityX) < 0.001 && Math.abs(gravityY) < 0.001) {
    return 0;
  }
  return (Math.atan2(gravityX, -gravityY) * 180) / Math.PI;
}

/** Card edge shrink or lid ellipse from a tilted camera (capture photo). */
export function detectVisionPhoneTilt(
  result: CircleScanResult,
  baselineCardLongEdgePx: number | null,
): boolean {
  if (result.tiltWarning != null) {
    return true;
  }
  if (
    result.isCircular &&
    result.aspectRatio > 0 &&
    result.aspectRatio < PHONE_TILT.minLidAspectRatio
  ) {
    return true;
  }
  if (
    baselineCardLongEdgePx != null &&
    baselineCardLongEdgePx > 0 &&
    result.cardLongEdgePx != null &&
    result.cardLongEdgePx > 0
  ) {
    const scale = result.cardLongEdgePx / baselineCardLongEdgePx;
    if (scale < PHONE_TILT.minCardScaleRatio) {
      return true;
    }
  }
  return false;
}

export function getProbeBaselineCardLongEdgePx(
  samples: ScanSampleRecord[],
): number | null {
  for (let i = samples.length - 1; i >= 0; i -= 1) {
    const sample = samples[i];
    if (
      sample.phase === 'probe' &&
      sample.accepted &&
      sample.result.cardLongEdgePx != null &&
      sample.result.cardLongEdgePx > 0
    ) {
      return sample.result.cardLongEdgePx;
    }
  }
  return null;
}

export function isLiveCardScaleOk(
  cardLongEdgePx: number,
  baselineCardLongEdgePx: number | null,
): boolean {
  if (baselineCardLongEdgePx == null || baselineCardLongEdgePx <= 0) {
    return true;
  }
  if (cardLongEdgePx <= 0) {
    return false;
  }
  return (
    cardLongEdgePx / baselineCardLongEdgePx >= PHONE_TILT.minCardScaleRatio
  );
}

/** Vision-only — gyro gates live capture; card/lid evidence flags session rescan. */
export function isSamplePhoneTilted(
  result: CircleScanResult,
  baselineCardLongEdgePx: number | null,
): boolean {
  return detectVisionPhoneTilt(result, baselineCardLongEdgePx);
}
