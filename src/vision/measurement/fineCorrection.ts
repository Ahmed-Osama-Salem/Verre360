import { LID_MEASUREMENT_CORRECTION } from '../captureCalibration';
import { CIRCLE_THRESHOLDS } from '../circleThresholds';
import type { MeasurementClass } from './estimateMeasurementClass';
import {
  MEASUREMENT_CLASS_CENTROIDS,
  type MeasurementProfile,
} from './measurementProfiles';
import { lerpMm, parallaxCorrectedMm } from './parallaxCalibration';
import type { EffectiveSceneMode } from './sceneMode';

export type FineCorrectionInput = {
  rawMm: number;
  baseCorrectedMm: number;
  measurementClass: MeasurementClass;
  effectiveScene: EffectiveSceneMode;
  rimContrastLuma?: number;
  profile: MeasurementProfile;
};

function isLowContrast(rimContrastLuma: number | undefined): boolean {
  return (
    rimContrastLuma != null &&
    rimContrastLuma < CIRCLE_THRESHOLDS.lowContrastSceneThreshold
  );
}

function minOverreadForClass(measurementClass: MeasurementClass): number {
  if (measurementClass === 'compact') {
    return 2;
  }
  return LID_MEASUREMENT_CORRECTION.minOverreadMm;
}

function dampOverread(
  currentMm: number,
  rawMm: number,
  profile: MeasurementProfile,
  measurementClass: MeasurementClass,
): number {
  const parallax = parallaxCorrectedMm(rawMm);
  const overread = rawMm - parallax;
  if (overread <= minOverreadForClass(measurementClass)) {
    return currentMm;
  }
  const strength =
    profile.snapStrength *
    profile.contrastWeight *
    Math.min(1, overread / LID_MEASUREMENT_CORRECTION.maxOverreadMm);
  return lerpMm(currentMm, parallax, strength);
}

function pullTowardCentroid(
  mm: number,
  measurementClass: MeasurementClass,
  profile: MeasurementProfile,
  rimContrastLuma: number | undefined,
): number {
  if (profile.metallicBias <= 0) {
    return mm;
  }
  // Strong rim contrast = trustworthy edge — skip centroid pull (was crushing A→H).
  if (
    rimContrastLuma != null &&
    rimContrastLuma >= CIRCLE_THRESHOLDS.lowContrastSceneThreshold
  ) {
    return mm;
  }
  const centroid = MEASUREMENT_CLASS_CENTROIDS[measurementClass];
  const excess = mm - centroid;
  if (excess <= 1.5) {
    return mm;
  }
  return mm - excess * profile.metallicBias;
}

/**
 * Phase 2 — scene/class fine tuning via profile parameters only.
 * Generic transforms — no catalog size codes or pool rules.
 */
export function applyFineCorrection(input: FineCorrectionInput): number {
  const {
    rawMm,
    baseCorrectedMm,
    measurementClass,
    effectiveScene,
    rimContrastLuma,
    profile,
  } = input;

  let mm = baseCorrectedMm;
  const lowContrast = isLowContrast(rimContrastLuma);
  const parallax = parallaxCorrectedMm(rawMm);

  if (effectiveScene === 'dark_lid') {
    if (measurementClass === 'compact') {
      mm = dampOverread(mm, rawMm, profile, measurementClass);
      mm = lerpMm(mm, parallax, profile.parallaxWeight * profile.snapStrength);
    } else if (measurementClass === 'standard') {
      mm = dampOverread(mm, rawMm, profile, measurementClass);
      mm = lerpMm(
        mm,
        parallax,
        profile.parallaxWeight * profile.contrastWeight * 0.85,
      );
    } else if (lowContrast) {
      mm = rawMm;
    }
    return pullTowardCentroid(mm, measurementClass, profile, rimContrastLuma);
  }

  if (effectiveScene === 'metallic') {
    mm = lerpMm(
      mm,
      parallax,
      profile.parallaxWeight * profile.contrastWeight,
    );
    if (mm > parallax) {
      mm = dampOverread(mm, rawMm, profile, measurementClass);
    }
    return pullTowardCentroid(mm, measurementClass, profile, rimContrastLuma);
  }

  // light_lid (and dark_lid high-contrast fallback)
  mm = lerpMm(
    mm,
    parallax,
    profile.parallaxWeight * profile.contrastWeight,
  );
  if (profile.snapStrength > 0) {
    mm = dampOverread(mm, rawMm, profile, measurementClass);
  }

  return pullTowardCentroid(mm, measurementClass, profile, rimContrastLuma);
}
