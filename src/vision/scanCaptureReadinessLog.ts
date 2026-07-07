import type { CaptureReadinessEval } from './scanCaptureReadiness';

/** Capture readiness is stable — no per-frame logs during measurement study. */
export function resetCaptureReadinessLog(): void {}

export function logCaptureReadinessProgress(
  _evalResult: CaptureReadinessEval,
): void {}

export function logCaptureReadinessBurstStarted(): void {}
