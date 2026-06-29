import { applyBaseCorrection } from './baseCorrection';
import { estimateMeasurementClass } from './estimateMeasurementClass';
import { applyFineCorrection } from './fineCorrection';
import { getMeasurementProfile } from './measurementProfiles';
import {
  resolveEffectiveScene,
  type SceneMode,
  type SceneResolveInput,
} from './sceneMode';

export type SceneCorrectionInput = {
  rawMm: number;
  sceneMode: SceneMode;
  rimContrastLuma?: number;
  reflectiveMaskUsed?: boolean;
};

export type SceneCorrectionResult = {
  correctedMm: number;
  baseCorrectedMm: number;
  measurementClass: ReturnType<typeof estimateMeasurementClass>;
  effectiveScene: ReturnType<typeof resolveEffectiveScene>;
};

/**
 * Full correction pipeline:
 * rawMm → base → estimateMeasurementClass → profile → fine → correctedMm
 */
export function applySceneCorrection(
  input: SceneCorrectionInput,
): SceneCorrectionResult {
  const baseCorrectedMm = applyBaseCorrection({
    rawMm: input.rawMm,
    rimContrastLuma: input.rimContrastLuma,
  });

  // Classify from raw — base shrink must not demote A (~65 mm) into compact.
  const measurementClass = estimateMeasurementClass(input.rawMm);

  const sceneInput: SceneResolveInput = {
    sceneMode: input.sceneMode,
    rimContrastLuma: input.rimContrastLuma,
    reflectiveMaskUsed: input.reflectiveMaskUsed,
  };
  const effectiveScene = resolveEffectiveScene(sceneInput);
  const profile = getMeasurementProfile(effectiveScene, measurementClass);

  const correctedMm = applyFineCorrection({
    rawMm: input.rawMm,
    baseCorrectedMm,
    measurementClass,
    effectiveScene,
    rimContrastLuma: input.rimContrastLuma,
    profile,
  });

  return {
    correctedMm,
    baseCorrectedMm,
    measurementClass,
    effectiveScene,
  };
}

export type { SceneMode, EffectiveSceneMode } from './sceneMode';
export type { MeasurementClass } from './estimateMeasurementClass';
export type { MeasurementProfile } from './measurementProfiles';
