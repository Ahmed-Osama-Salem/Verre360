import type { EffectiveSceneMode } from './sceneMode';

export type MaskStrategy =
  | 'standardFallback'
  | 'lowContrastPreferred'
  | 'reflectivePreferred';

export type RefineMode =
  | 'none'
  | 'standard'
  | 'lowContrastOutward'
  | 'inwardBounded';

export type ContourCapMode = 'none' | 'tight' | 'liveHint';

export type RemeasurePolicy = 'none' | 'mediumLargeLowContrast';

export type MeasurementPath = 'standard' | 'lowContrast';

/** Extraction behaviour — no catalog sizes, no correction logic. */
export type ContourSceneProfile = {
  id: EffectiveSceneMode;
  maskStrategy: MaskStrategy;
  refineMode: RefineMode;
  contourCapMode: ContourCapMode;
  remeasurePolicy: RemeasurePolicy;
  measurementPath: MeasurementPath;
  smallLidMaxExpand: number;
  /** Min radius ratio after inward refine on small lids (0.93 = max ~7% shrink). */
  smallLidMaxShrink: number;
  contourCapRimThreshold: number;
};

const PROFILES: Record<EffectiveSceneMode, ContourSceneProfile> = {
  dark_lid: {
    id: 'dark_lid',
    maskStrategy: 'lowContrastPreferred',
    refineMode: 'inwardBounded',
    contourCapMode: 'liveHint',
    remeasurePolicy: 'none',
    measurementPath: 'lowContrast',
    smallLidMaxExpand: 1.02,
    smallLidMaxShrink: 0.93,
    contourCapRimThreshold: 90,
  },
  light_lid: {
    id: 'light_lid',
    maskStrategy: 'standardFallback',
    // Inner cream lids on black: Canny locks the inner lip; walk outward to the
    // physical outer rim (same path as metallic medium/large lids).
    refineMode: 'lowContrastOutward',
    contourCapMode: 'none',
    remeasurePolicy: 'mediumLargeLowContrast',
    measurementPath: 'standard',
    smallLidMaxExpand: 1.02,
    smallLidMaxShrink: 0.93,
    contourCapRimThreshold: 90,
  },
  metallic: {
    id: 'metallic',
    maskStrategy: 'reflectivePreferred',
    refineMode: 'lowContrastOutward',
    contourCapMode: 'none',
    remeasurePolicy: 'mediumLargeLowContrast',
    measurementPath: 'standard',
    smallLidMaxExpand: 1.14,
    smallLidMaxShrink: 0.93,
    contourCapRimThreshold: 90,
  },
};

export function resolveContourSceneProfile(
  scene: EffectiveSceneMode,
): ContourSceneProfile {
  return PROFILES[scene];
}
