import { LID_MEASUREMENT_CORRECTION } from '../captureCalibration';
import {
  lerpMm,
  parallaxCorrectedMm,
  rimContrastBlend,
} from './parallaxCalibration';

export type BaseCorrectionInput = {
  rawMm: number;
  rimContrastLuma?: number;
};

/**
 * Phase 1 — physical parallax blend from rim contrast.
 * No catalog, no scene profiles.
 */
export function applyBaseCorrection(input: BaseCorrectionInput): number {
  if (!LID_MEASUREMENT_CORRECTION.enabled) {
    return input.rawMm;
  }

  const parallax = parallaxCorrectedMm(input.rawMm);
  const rimBlend = rimContrastBlend(input.rimContrastLuma);
  const overread = input.rawMm - parallax;
  let overreadBlend = 0;
  if (overread > 2) {
    overreadBlend = Math.min(
      0.75,
      (overread - 2) / LID_MEASUREMENT_CORRECTION.maxOverreadMm,
    );
  }
  const blend = Math.max(rimBlend, overreadBlend);

  if (blend <= 0) {
    return input.rawMm;
  }

  return lerpMm(input.rawMm, parallax, blend);
}
