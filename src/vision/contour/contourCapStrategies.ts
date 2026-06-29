import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import type { ContourPassContext } from './contourTypes';
import type { ContourToolkit } from './contourToolkit.types';

export type CapStrategyContext = ContourPassContext & {
  toolkit: ContourToolkit;
  diameterPx: number;
  rimContrast: number;
};

const CAP_STRATEGIES: Record<
  ContourSceneProfile['contourCapMode'],
  (ctx: CapStrategyContext) => number
> = {
  none: ctx => ctx.diameterPx,
  tight: ctx => capWithLiveHint(ctx, false),
  liveHint: ctx => capWithLiveHint(ctx, true),
};

export function executeContourCapMode(ctx: CapStrategyContext): number {
  return CAP_STRATEGIES[ctx.profile.contourCapMode](ctx);
}

function capWithLiveHint(ctx: CapStrategyContext, useLiveHint: boolean): number {
  const { profile, rimContrast } = ctx;
  if (profile.measurementPath !== 'lowContrast') {
    return ctx.diameterPx;
  }
  if (rimContrast >= profile.contourCapRimThreshold) {
    return ctx.diameterPx;
  }
  return ctx.toolkit.applyContourCap(
    ctx.diameterPx,
    ctx,
    rimContrast,
    useLiveHint,
  );
}
