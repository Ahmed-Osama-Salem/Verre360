import { LID_MEASUREMENT_CORRECTION } from '../captureCalibration';

/** Raw measurement tier — not a catalog size code. */
export type MeasurementClass = 'compact' | 'standard' | 'wide';

/**
 * Classify a (base-corrected) mm reading into compact / standard / wide.
 * Uses calibration tier boundaries only — no catalog names.
 */
export function estimateMeasurementClass(mm: number): MeasurementClass {
  if (mm < LID_MEASUREMENT_CORRECTION.mediumLidRawMmMin) {
    return 'compact';
  }
  if (mm < LID_MEASUREMENT_CORRECTION.largeLidRawMmMin) {
    return 'standard';
  }
  return 'wide';
}
