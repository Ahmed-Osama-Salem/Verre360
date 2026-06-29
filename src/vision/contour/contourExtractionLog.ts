import { isScanLogVerbose } from '../scanLogger';
import type {
  ContourExtractionDiagnostics,
  ExtractionPhase,
} from './contourTypes';

function signedPxDelta(delta: number): string {
  if (Math.abs(delta) < 0.05) {
    return '0';
  }
  return delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
}

/** One-line contour pipeline stages — shared by console and session logs. */
export function formatContourExtractionLine(
  diagnostics: ContourExtractionDiagnostics,
  pipelinePhase: ExtractionPhase,
): string {
  const p = diagnostics.profile;
  const refineDelta =
    diagnostics.refineDiameterPx - diagnostics.initialDiameterPx;
  const capDelta = diagnostics.capDiameterPx - diagnostics.refineDiameterPx;
  return (
    `profile=${p.id} mask=${diagnostics.maskKind} refineMode=${p.refineMode} ` +
    `initialPx=${diagnostics.initialDiameterPx.toFixed(1)} ` +
    `refinePx=${diagnostics.refineDiameterPx.toFixed(1)} (${signedPxDelta(refineDelta)}) ` +
    `capPx=${diagnostics.capDiameterPx.toFixed(1)} (${signedPxDelta(capDelta)}) ` +
    `rawMm=${diagnostics.rawMm?.toFixed(1) ?? '—'} ` +
    `rimContrast=${diagnostics.rimContrastLuma.toFixed(1)} ` +
    `pipeline=${pipelinePhase}`
  );
}

export function logContourExtraction(
  diagnostics: ContourExtractionDiagnostics,
  phase: ExtractionPhase,
): void {
  if (!isScanLogVerbose()) {
    return;
  }
  console.log(`[scan] extraction ${formatContourExtractionLine(diagnostics, phase)}`);
}
