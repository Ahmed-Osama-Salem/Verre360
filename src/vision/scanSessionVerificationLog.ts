import type { ScanSessionLogSink } from './scanSessionAggregator';
import type { VerifyScanSessionResult } from './scanSessionVerification';
import { logVerificationMeasure } from './scanMeasurementLog';

export function logVerificationResult(
  result: VerifyScanSessionResult,
  medianMm: number | null,
  log: ScanSessionLogSink,
): void {
  logVerificationMeasure(result, medianMm, log);
}
