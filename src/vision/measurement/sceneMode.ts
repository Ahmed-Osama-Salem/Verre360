import { CIRCLE_THRESHOLDS } from '../circleThresholds';

/** User-selected or inferred scan scene — drives extraction + correction profiles. */
export type SceneMode = 'auto' | 'dark_lid' | 'light_lid' | 'metallic';

/** Resolved scene used by extraction and correction engines. */
export type EffectiveSceneMode = 'dark_lid' | 'light_lid' | 'metallic';

export type SceneResolveInput = {
  sceneMode: SceneMode;
  rimContrastLuma?: number;
  reflectiveMaskUsed?: boolean;
};

export function resolveEffectiveScene(input: SceneResolveInput): EffectiveSceneMode {
  if (input.sceneMode === 'dark_lid') {
    return 'dark_lid';
  }
  if (input.sceneMode === 'light_lid') {
    return 'light_lid';
  }
  if (input.sceneMode === 'metallic') {
    return 'metallic';
  }

  if (input.reflectiveMaskUsed === true) {
    return 'metallic';
  }
  if (
    input.rimContrastLuma != null &&
    input.rimContrastLuma < CIRCLE_THRESHOLDS.lowContrastSceneThreshold
  ) {
    return 'dark_lid';
  }
  return 'light_lid';
}
