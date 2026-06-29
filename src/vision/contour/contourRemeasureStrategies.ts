import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import type { ContourMetrics, ContourPassContext } from './contourTypes';
import type { ContourToolkit } from './contourToolkit.types';

export type RemeasureContext = ContourPassContext & {
  toolkit: ContourToolkit;
  best: ContourMetrics;
  runnerUp: ContourMetrics | null;
  maxExpand: number;
};

const REMEASURE_STRATEGIES: Record<
  ContourSceneProfile['remeasurePolicy'],
  (
    ctx: RemeasureContext,
  ) => { best: ContourMetrics; runnerUp: ContourMetrics | null; maxExpand: number } | null
> = {
  none: () => null,
  mediumLargeLowContrast: runMediumLargeLowContrastRemeasure,
};

export function executeRemeasurePolicy(
  ctx: RemeasureContext,
): {
  best: ContourMetrics;
  runnerUp: ContourMetrics | null;
  maxExpand: number;
} | null {
  if (ctx.profile.measurementPath !== 'lowContrast') {
    return null;
  }
  return REMEASURE_STRATEGIES[ctx.profile.remeasurePolicy](ctx);
}

function runMediumLargeLowContrastRemeasure(ctx: RemeasureContext): {
  best: ContourMetrics;
  runnerUp: ContourMetrics | null;
  maxExpand: number;
} | null {
  const { toolkit, blurred, rows, cols, roiArea, best } = ctx;
  const frameMin = Math.min(cols, rows);
  const fillRatio = frameMin > 0 ? best.diameterPx / frameMin : 0;
  if (toolkit.isSmallLidFill(fillRatio)) {
    return null;
  }

  const originalDiameter = best.diameterPx;
  const enhanced = toolkit.enhanceGrayForLowContrast(blurred, rows, cols);
  const enhancedMask = toolkit.buildLowContrastMask(enhanced, rows, cols);
  const remeasured = toolkit.findBestContour(enhancedMask, roiArea, cols, rows, {
    preferLargerDiameter: true,
  });

  if (
    remeasured.best == null ||
    remeasured.best.diameterPx < originalDiameter * 0.96 ||
    remeasured.best.diameterPx > originalDiameter * ctx.maxExpand ||
    (remeasured.best.diameterPx <= originalDiameter &&
      remeasured.best.score < best.score * 0.9)
  ) {
    return null;
  }

  const maxExpand = toolkit.lowContrastMaxExpandForFill(
    frameMin > 0 ? remeasured.best.diameterPx / frameMin : 0,
  );
  return {
    best: remeasured.best,
    runnerUp: remeasured.runnerUp,
    maxExpand,
  };
}
