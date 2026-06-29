import type { Mat } from 'react-native-fast-opencv';
import { CIRCLE_THRESHOLDS } from '../circleThresholds';
import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import type {
  ContourMetrics,
  ContourPassContext,
  MaskKind,
} from './contourTypes';
import type {
  ContourToolkit,
  MaskStrategyContext,
  MaskStrategyResult,
} from './contourToolkit.types';

const MASK_STRATEGIES: Record<
  ContourSceneProfile['maskStrategy'],
  (ctx: MaskStrategyContext) => MaskStrategyResult
> = {
  standardFallback: runStandardFallback,
  lowContrastPreferred: runLowContrastPreferred,
  reflectivePreferred: runReflectivePreferred,
};

export function executeMaskStrategy(
  ctx: MaskStrategyContext,
): MaskStrategyResult {
  return MASK_STRATEGIES[ctx.profile.maskStrategy](ctx);
}

function runStandardFallback(ctx: MaskStrategyContext): MaskStrategyResult {
  const { toolkit, blurred, rows, cols, roiArea } = ctx;
  const strictMask = toolkit.buildStrictMask(blurred, rows, cols);
  const strictContourCount = toolkit.countContours(strictMask);
  let { best, runnerUp } = toolkit.findBestContour(
    strictMask,
    roiArea,
    cols,
    rows,
  );
  let maskKind: MaskKind = 'strict';

  let sensitiveMask: Mat | null = null;
  let sensitiveContourCount = 0;
  if (best == null) {
    sensitiveMask = toolkit.buildSensitiveMask(blurred, rows, cols);
    sensitiveContourCount = toolkit.countContours(sensitiveMask);
    const sensitive = toolkit.findBestContour(
      sensitiveMask,
      roiArea,
      cols,
      rows,
    );
    best = sensitive.best;
    runnerUp = sensitive.runnerUp;
    maskKind = 'sensitive';
  }

  let lowContrastMask: Mat | null = null;
  if (best == null) {
    lowContrastMask = toolkit.buildLowContrastMask(blurred, rows, cols);
    const rescued = toolkit.findBestContour(
      lowContrastMask,
      roiArea,
      cols,
      rows,
    );
    best = rescued.best;
    runnerUp = rescued.runnerUp;
    maskKind = 'lowContrast';
  }

  if (best == null && sensitiveMask != null) {
    const relaxedSensitive = toolkit.findBestContour(
      sensitiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (relaxedSensitive.best != null) {
      best = relaxedSensitive.best;
      runnerUp = relaxedSensitive.runnerUp;
      maskKind = 'sensitive';
    }
  }

  let reflectiveMaskUsed = false;
  if (best == null) {
    const reflectiveMask = toolkit.buildReflectiveMask(blurred, rows, cols);
    const reflective = toolkit.findBestContour(
      reflectiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (reflective.best != null) {
      reflectiveMaskUsed = true;
      best = reflective.best;
      runnerUp = reflective.runnerUp;
      maskKind = 'reflective';
    }
  }

  return {
    best,
    runnerUp,
    maskKind,
    reflectiveMaskUsed,
    strictContourCount,
    sensitiveContourCount,
    lowContrastMask,
    sensitiveMask,
    strictMask,
  };
}

function runLowContrastPreferred(ctx: MaskStrategyContext): MaskStrategyResult {
  const { toolkit, blurred, rows, cols, roiArea } = ctx;
  const strictMask = toolkit.buildStrictMask(blurred, rows, cols);
  const strictContourCount = toolkit.countContours(strictMask);
  const strict = toolkit.findBestContour(strictMask, roiArea, cols, rows);

  const lowContrastMask = toolkit.buildLowContrastMask(blurred, rows, cols);
  const lowContrast = toolkit.findBestContour(
    lowContrastMask,
    roiArea,
    cols,
    rows,
  );

  let best = toolkit.mergePreferTighter(strict.best, lowContrast.best);
  let runnerUp = strict.runnerUp ?? lowContrast.runnerUp;
  let maskKind: MaskKind =
    best === lowContrast.best && lowContrast.best != null
      ? 'lowContrast'
      : 'strict';

  let sensitiveMask: Mat | null = null;
  let sensitiveContourCount = 0;
  if (best == null) {
    sensitiveMask = toolkit.buildSensitiveMask(blurred, rows, cols);
    sensitiveContourCount = toolkit.countContours(sensitiveMask);
    const sensitive = toolkit.findBestContour(
      sensitiveMask,
      roiArea,
      cols,
      rows,
    );
    best = sensitive.best;
    runnerUp = sensitive.runnerUp;
    maskKind = 'sensitive';
  }

  if (best == null && sensitiveMask != null) {
    const relaxedSensitive = toolkit.findBestContour(
      sensitiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (relaxedSensitive.best != null) {
      best = relaxedSensitive.best;
      runnerUp = relaxedSensitive.runnerUp;
      maskKind = 'sensitive';
    }
  }

  let reflectiveMaskUsed = false;
  if (best == null) {
    const reflectiveMask = toolkit.buildReflectiveMask(blurred, rows, cols);
    const reflective = toolkit.findBestContour(
      reflectiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (reflective.best != null) {
      reflectiveMaskUsed = true;
      best = reflective.best;
      runnerUp = reflective.runnerUp;
      maskKind = 'reflective';
    }
  }

  return {
    best,
    runnerUp,
    maskKind,
    reflectiveMaskUsed,
    strictContourCount,
    sensitiveContourCount,
    lowContrastMask,
    sensitiveMask,
    strictMask,
  };
}

function runReflectivePreferred(ctx: MaskStrategyContext): MaskStrategyResult {
  const { toolkit, blurred, rows, cols, roiArea } = ctx;
  const strictMask = toolkit.buildStrictMask(blurred, rows, cols);
  const strictContourCount = toolkit.countContours(strictMask);
  let { best, runnerUp } = toolkit.findBestContour(
    strictMask,
    roiArea,
    cols,
    rows,
  );
  let maskKind: MaskKind = 'strict';
  let reflectiveMaskUsed = false;

  if (best == null) {
    const reflectiveMask = toolkit.buildReflectiveMask(blurred, rows, cols);
    const reflective = toolkit.findBestContour(
      reflectiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (reflective.best != null) {
      reflectiveMaskUsed = true;
      best = reflective.best;
      runnerUp = reflective.runnerUp;
      maskKind = 'reflective';
    }
  }

  let sensitiveMask: Mat | null = null;
  let sensitiveContourCount = 0;
  if (best == null) {
    sensitiveMask = toolkit.buildSensitiveMask(blurred, rows, cols);
    sensitiveContourCount = toolkit.countContours(sensitiveMask);
    const sensitive = toolkit.findBestContour(
      sensitiveMask,
      roiArea,
      cols,
      rows,
      { relaxedShape: true },
    );
    if (sensitive.best != null) {
      best = sensitive.best;
      runnerUp = sensitive.runnerUp;
      maskKind = 'sensitive';
    }
  }

  let lowContrastMask: Mat | null = null;
  if (best == null) {
    lowContrastMask = toolkit.buildLowContrastMask(blurred, rows, cols);
    const rescued = toolkit.findBestContour(
      lowContrastMask,
      roiArea,
      cols,
      rows,
    );
    best = rescued.best;
    runnerUp = rescued.runnerUp;
    maskKind = 'lowContrast';
  }

  return {
    best,
    runnerUp,
    maskKind,
    reflectiveMaskUsed,
    strictContourCount,
    sensitiveContourCount,
    lowContrastMask,
    sensitiveMask,
    strictMask,
  };
}

// Re-export merge helper for toolkit implementation
export function mergePreferTighterContours(
  toolkit: ContourToolkit,
  primary: ContourMetrics | null,
  secondary: ContourMetrics | null,
): ContourMetrics | null {
  if (primary == null) {
    return secondary;
  }
  if (secondary == null) {
    return primary;
  }
  const scoreFloor = scoreFloorForMerge();
  const tighterRatio = secondary.diameterPx / primary.diameterPx;
  // Prefer modest halo trim (2–10% smaller). Deeper cuts often under-segment to I.
  if (
    tighterRatio < 0.98 &&
    tighterRatio >= 0.9 &&
    secondary.score >= primary.score * scoreFloor
  ) {
    return secondary;
  }
  return primary.score >= secondary.score ? primary : secondary;
}

export function scoreFloorForMerge(): number {
  return CIRCLE_THRESHOLDS.preferLargerScoreRatio;
}
