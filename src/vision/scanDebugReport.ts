import { Dimensions, Platform } from 'react-native';
import type { CircleScanResult } from './circleAnalyzer';
import type { ScanSessionSummary } from './scanSessionAggregator';
import type { VerifyScanSessionResult } from './scanSessionVerification';

const APP_VERSION = '1.0.0';

export type ScanDebugOutcome = 'show' | 'rescan' | 'fail';

export type BuildScanDebugReportInput = {
  logLines: readonly string[];
  summary: ScanSessionSummary;
  verification?: VerifyScanSessionResult | null;
  result?: CircleScanResult | null;
  outcome: ScanDebugOutcome;
};

function formatMm(value: number | null | undefined): string {
  return value != null ? value.toFixed(1) : '—';
}

function formatResultFooter(result: CircleScanResult | null | undefined): string[] {
  if (result == null) {
    return ['result: —'];
  }
  const match =
    result.diameterMm != null
      ? `${result.diameterMm.toFixed(1)}mm`
      : '—';
  const raw =
    result.rawDiameterMm != null
      ? `${result.rawDiameterMm.toFixed(1)}mm`
      : '—';
  const scale = result.scaleSource ?? '—';
  const card =
    result.cardLongEdgePx != null
      ? `${result.cardLongEdgePx.toFixed(0)}px`
      : '—';
  const mmPx =
    result.mmPerPixelUsed != null
      ? result.mmPerPixelUsed.toFixed(5)
      : '—';
  const cls = result.measurementClass ?? '—';
  const scene = result.effectiveScene ?? '—';
  return [
    `shown_diameter: ${match} | raw: ${raw}`,
    `scale: ${scale} | cardEdge: ${card} | mmPx: ${mmPx}`,
    `class: ${cls} | scene: ${scene}`,
    `circular: ${result.isCircular} | confidence: ${result.confidence}`,
  ];
}

/** Plain-text report for TestFlight testers — paste into Upwork/support. */
export function buildScanDebugReport(input: BuildScanDebugReportInput): string {
  const { logLines, summary, verification, result, outcome } = input;
  const { width, height } = Dimensions.get('window');
  const lines: string[] = [
    '=== Verre360 scan debug ===',
    `timestamp: ${new Date().toISOString()}`,
    `app: ${APP_VERSION}`,
    `platform: ${Platform.OS} ${Platform.Version}`,
    `screen: ${Math.round(width)}x${Math.round(height)}`,
    `outcome: ${outcome}`,
    '---',
  ];

  if (logLines.length > 0) {
    lines.push(...logLines);
  } else {
    lines.push('[measure] (no session log lines)');
  }

  lines.push('---');
  lines.push(
    `session: probes=${summary.probeAttempts} bursts=${summary.burstAttempts} ` +
      `accepted=${summary.acceptedCount} skipped=${summary.skippedCount}`,
  );
  lines.push(
    `pool: raw_med=${formatMm(summary.rawMedianMm)} raw_range=${formatMm(summary.rawRangeMm)} ` +
      `corrected_med=${formatMm(summary.medianMm)} spread=${formatMm(summary.spreadMm)}`,
  );
  lines.push(
    `pool: class=${summary.measurementClass ?? '—'} votes=${summary.votesFormatted} ` +
      `match=${summary.closestMatch?.sizeCode ?? '—'}`,
  );
  lines.push(
    `pool: dia_range=${summary.diameterPxRange?.toFixed(1) ?? '—'}px ` +
      `card_range=${summary.cardEdgePxRange?.toFixed(0) ?? '—'}px`,
  );

  const tiltedSamples = summary.samples.filter(
    sample => sample.accepted && sample.phoneTilted,
  );
  if (tiltedSamples.length > 0) {
    lines.push(
      `phoneTilt: ${tiltedSamples
        .map(
          sample =>
            `#${sample.index}(${sample.phase}) card=${sample.result.cardLongEdgePx?.toFixed(0) ?? '—'}px`,
        )
        .join(' ')}`,
    );
  }

  if (verification != null) {
    lines.push(
      `verify: ${verification.sessionClass} decision=${verification.decision} ` +
        `probe=${verification.probeSizeCode ?? '—'} ` +
        `reasons=${verification.reasons.length > 0 ? verification.reasons.join(',') : 'none'}`,
    );
  }

  lines.push('---');
  lines.push(...formatResultFooter(result));

  return lines.join('\n');
}
