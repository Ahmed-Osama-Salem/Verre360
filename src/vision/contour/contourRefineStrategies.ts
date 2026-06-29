import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import type { ContourMetrics, ContourPassContext } from './contourTypes';
import type { ContourToolkit, RimRefineOptions } from './contourToolkit.types';

export type RefineStrategyContext = ContourPassContext & {
  toolkit: ContourToolkit;
  best: ContourMetrics;
};

const REFINE_STRATEGIES: Record<
  ContourSceneProfile['refineMode'],
  (ctx: RefineStrategyContext) => number
> = {
  none: () => 0,
  standard: runStandardRefine,
  lowContrastOutward: runLowContrastOutwardRefine,
  inwardBounded: runInwardBoundedRefine,
};

/** Returns refined diameter px, or input diameter if unchanged. */
export function executeRefineMode(ctx: RefineStrategyContext): number {
  if (ctx.profile.refineMode === 'none') {
    return ctx.best.diameterPx;
  }
  const contourRadius = ctx.best.diameterPx / 2;
  const refinedRadius = REFINE_STRATEGIES[ctx.profile.refineMode](ctx);
  if (refinedRadius <= 0 || contourRadius <= 0) {
    return ctx.best.diameterPx;
  }
  return refinedRadius * 2;
}

function runStandardRefine(ctx: RefineStrategyContext): number {
  const { toolkit, gray, cols, rows, best } = ctx;
  const frameMin = Math.min(cols, rows);
  const fillRatio = frameMin > 0 ? best.diameterPx / frameMin : 0;
  const smallLid = toolkit.isSmallLidFill(fillRatio);
  if (smallLid) {
    return best.diameterPx / 2;
  }
  const maxExpand = toolkit.lowContrastMaxExpandForFill(fillRatio);
  return refineWithOptions(ctx, {
    lowContrastMode: false,
    polarity: toolkit.estimateLidPolarity(
      gray,
      cols,
      rows,
      best.centerX,
      best.centerY,
      best.diameterPx / 2,
    ),
    maxExpandRatio: maxExpand,
  });
}

function runLowContrastOutwardRefine(ctx: RefineStrategyContext): number {
  const { toolkit, gray, cols, rows, best } = ctx;
  const frameMin = Math.min(cols, rows);
  const fillRatio = frameMin > 0 ? best.diameterPx / frameMin : 0;
  const smallLid = toolkit.isSmallLidFill(fillRatio);
  const maxExpand = smallLid
    ? Math.min(
        toolkit.lowContrastMaxExpandForFill(fillRatio),
        ctx.profile.smallLidMaxExpand,
      )
    : toolkit.lowContrastMaxExpandForFill(fillRatio);
  return refineWithOptions(ctx, {
    lowContrastMode: !smallLid,
    polarity: toolkit.estimateLidPolarity(
      gray,
      cols,
      rows,
      best.centerX,
      best.centerY,
      best.diameterPx / 2,
    ),
    maxExpandRatio: maxExpand,
  });
}

/**
 * Inward shrink only on small lids (E–H fill). Medium/large (A+) use outward
 * refine so A is not pulled down into the H band on dark surfaces.
 */
function runInwardBoundedRefine(ctx: RefineStrategyContext): number {
  const { toolkit, gray, cols, rows, best, profile } = ctx;
  const frameMin = Math.min(cols, rows);
  const fillRatio = frameMin > 0 ? best.diameterPx / frameMin : 0;
  if (!toolkit.isSmallLidFill(fillRatio)) {
    return runLowContrastOutwardRefine(ctx);
  }
  const maxExpand = Math.min(
    toolkit.lowContrastMaxExpandForFill(fillRatio),
    profile.smallLidMaxExpand,
  );
  return refineWithOptions(ctx, {
    lowContrastMode: true,
    allowShrink: true,
    maxShrinkRatio: profile.smallLidMaxShrink,
    polarity: toolkit.estimateLidPolarity(
      gray,
      cols,
      rows,
      best.centerX,
      best.centerY,
      best.diameterPx / 2,
    ),
    maxExpandRatio: maxExpand,
  });
}

function refineWithOptions(
  ctx: RefineStrategyContext,
  options: RimRefineOptions,
): number {
  const { toolkit, gray, cols, rows, best } = ctx;
  const contourRadius = best.diameterPx / 2;
  return toolkit.refineRadiusByGradient(
    gray,
    cols,
    rows,
    best.centerX,
    best.centerY,
    contourRadius,
    options,
  );
}
