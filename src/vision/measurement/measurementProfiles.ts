import type { MeasurementClass } from './estimateMeasurementClass';
import type { EffectiveSceneMode } from './sceneMode';

/** Tunable parameters only — no logic, pools, or size codes. */
export type MeasurementProfile = {
  parallaxWeight: number;
  snapStrength: number;
  /** Pull over-reads toward class centroid (0–1). */
  metallicBias: number;
  contrastWeight: number;
};

/**
 * Profile lookup: (effectiveScene × measurementClass) → parameters.
 * Future tuning edits numbers here, not strategy code.
 */
export const MEASUREMENT_PROFILES: Record<
  EffectiveSceneMode,
  Record<MeasurementClass, MeasurementProfile>
> = {
  dark_lid: {
    compact: {
      parallaxWeight: 1,
      snapStrength: 0.96,
      metallicBias: 0.58,
      contrastWeight: 1,
    },
    standard: {
      parallaxWeight: 0.9,
      snapStrength: 0.45,
      metallicBias: 0.35,
      contrastWeight: 1,
    },
    wide: {
      parallaxWeight: 0,
      snapStrength: 0,
      metallicBias: 0,
      contrastWeight: 1,
    },
  },
  light_lid: {
    compact: {
      parallaxWeight: 1,
      snapStrength: 0.35,
      metallicBias: 0.2,
      contrastWeight: 1,
    },
    standard: {
      parallaxWeight: 1,
      snapStrength: 0.5,
      metallicBias: 0.32,
      contrastWeight: 1,
    },
    wide: {
      parallaxWeight: 1,
      snapStrength: 0.4,
      metallicBias: 0.38,
      contrastWeight: 1,
    },
  },
  metallic: {
    compact: {
      parallaxWeight: 1,
      snapStrength: 0.35,
      metallicBias: 0.25,
      contrastWeight: 0.9,
    },
    standard: {
      parallaxWeight: 0.95,
      snapStrength: 0.68,
      metallicBias: 0.48,
      contrastWeight: 0.9,
    },
    wide: {
      parallaxWeight: 1,
      snapStrength: 0.35,
      metallicBias: 0.42,
      contrastWeight: 1,
    },
  },
};

/** Midpoint mm per class — used for generic bias, not catalog matching. */
export const MEASUREMENT_CLASS_CENTROIDS: Record<MeasurementClass, number> = {
  compact: 50,
  standard: 72,
  wide: 85,
};

export function getMeasurementProfile(
  scene: EffectiveSceneMode,
  measurementClass: MeasurementClass,
): MeasurementProfile {
  return MEASUREMENT_PROFILES[scene][measurementClass];
}
