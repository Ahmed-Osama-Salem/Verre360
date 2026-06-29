import { LID_MEASUREMENT_CORRECTION } from '../captureCalibration';
import { CIRCLE_THRESHOLDS } from '../circleThresholds';

/** Tiered linear parallax fit — shared primitive, no catalog knowledge. */
export function parallaxCorrectedMm(rawMm: number): number {
  let slope: number = LID_MEASUREMENT_CORRECTION.slope;
  if (rawMm >= LID_MEASUREMENT_CORRECTION.largeLidRawMmMin) {
    slope = LID_MEASUREMENT_CORRECTION.largeLidSlope;
  } else if (rawMm >= LID_MEASUREMENT_CORRECTION.mediumLidRawMmMin) {
    slope = LID_MEASUREMENT_CORRECTION.mediumLidSlope;
  }
  return slope * rawMm + LID_MEASUREMENT_CORRECTION.intercept;
}

/** 0 = low rim contrast, 1 = full high-contrast parallax blend. */
export function rimContrastBlend(rimContrastLuma: number | undefined): number {
  if (rimContrastLuma == null) {
    return 0;
  }
  const threshold = CIRCLE_THRESHOLDS.lowContrastSceneThreshold;
  if (rimContrastLuma < threshold) {
    return 0;
  }
  const fullAt = threshold + 55;
  return Math.min(
    1,
    Math.max(0, (rimContrastLuma - threshold) / (fullAt - threshold)),
  );
}

export function lerpMm(current: number, target: number, t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return current + (target - current) * clamped;
}
