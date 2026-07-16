/**
 * Dev-only stage timing collector for analyzeCircleFromCapturedPhoto().
 * Purely additive diagnostics — never read by measurement/matching/verification
 * logic. Safe because analysis calls run synchronously and one at a time
 * (the burst loop awaits each shot's full analyze before starting the next),
 * so this module-level buffer is never touched by two calls at once.
 */

export type ScanStageTiming = { name: string; ms: number };

let stages: ScanStageTiming[] = [];

export function resetStagePerf(): void {
  if (!__DEV__) {
    return;
  }
  stages = [];
}

export function markStage(name: string, ms: number): void {
  if (!__DEV__) {
    return;
  }
  stages.push({ name, ms: Math.round(ms) });
}

/** Times a synchronous stage and records it; no-op wrapper cost outside __DEV__. */
export function timeStage<T>(name: string, fn: () => T): T {
  if (!__DEV__) {
    return fn();
  }
  const start = Date.now();
  const out = fn();
  markStage(name, Date.now() - start);
  return out;
}

export function getStagePerf(): ScanStageTiming[] {
  return stages;
}

export function formatStagePerf(): string {
  return stages.map(s => `${s.name}=${s.ms}ms`).join(' ');
}
