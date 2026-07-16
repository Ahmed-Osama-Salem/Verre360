import type { Mat } from 'react-native-fast-opencv';
import type { CardScale } from '../cardReference';
import { resolveContourSceneProfile } from '../measurement/contourSceneProfiles';
import {
  resolveEffectiveScene,
  type SceneMode,
} from '../measurement/sceneMode';
import { runContourExtractionPass } from './contourExtractionPass';
import type { ContourExtractionPassResult } from './contourTypes';
import type { ContourToolkit } from './contourToolkit.types';
import { timeStage } from '../scanStagePerf';

export type ContourPipelineOptions = {
  sceneMode?: SceneMode;
  liveLidFillRatio?: number;
};

export function runContourExtractionPipeline(
  toolkit: ContourToolkit,
  bgr: Mat,
  roiArea: number,
  cardScale: CardScale | null,
  options?: ContourPipelineOptions,
): ContourExtractionPassResult {
  const sceneMode = options?.sceneMode ?? 'auto';
  const passOptions = {
    liveLidFillRatio: options?.liveLidFillRatio,
    cardScale,
  };

  const bootstrapScene = resolveEffectiveScene({ sceneMode });
  const bootstrapProfile = resolveContourSceneProfile(bootstrapScene);

  const bootstrapPass = timeStage(`contour.bootstrap[${bootstrapProfile.id}]`, () =>
    runContourExtractionPass(
      toolkit,
      bgr,
      roiArea,
      bootstrapProfile,
      'bootstrap',
      passOptions,
    ),
  );

  if (sceneMode !== 'auto') {
    return bootstrapPass;
  }

  const finalScene = resolveEffectiveScene({
    sceneMode: 'auto',
    rimContrastLuma:
      bootstrapPass.rimContrastLuma >= 0
        ? bootstrapPass.rimContrastLuma
        : undefined,
    reflectiveMaskUsed: bootstrapPass.reflectiveMaskUsed,
  });
  const finalProfile = resolveContourSceneProfile(finalScene);

  if (finalProfile.id === bootstrapProfile.id) {
    return bootstrapPass;
  }

  return timeStage(`contour.final[${finalProfile.id}]`, () =>
    runContourExtractionPass(
      toolkit,
      bgr,
      roiArea,
      finalProfile,
      'final',
      passOptions,
    ),
  );
}
