import { buildScanDebugReport } from './scanDebugReport';
import type { ScanSessionSummary } from './scanSessionAggregator';

function emptySummary(): ScanSessionSummary {
  return {
    probeAttempts: 1,
    burstAttempts: 3,
    acceptedCount: 3,
    skippedCount: 0,
    medianMm: 68.7,
    rawMedianMm: 71.7,
    rawRangeMm: 0.1,
    spreadMm: 0.1,
    diameterPxRange: 1,
    cardEdgePxRange: 1,
    measurementClass: 'standard',
    votesFormatted: 'C×3',
    closestMatch: null,
    samples: [],
    logLines: [],
  };
}

describe('buildScanDebugReport', () => {
  it('includes header, log lines, and session footer', () => {
    const report = buildScanDebugReport({
      logLines: ['[measure] OUTCOME show raw_med=71.7 corrected_med=68.7'],
      summary: emptySummary(),
      outcome: 'show',
      result: {
        isCircular: true,
        circularity: 0.9,
        aspectRatio: 0.95,
        confidence: 90,
        diameterMm: 68.7,
        rawDiameterMm: 71.7,
        scaleSource: 'card',
        cardLongEdgePx: 169,
        mmPerPixelUsed: 0.506,
      },
    });

    expect(report).toContain('=== Verre360 scan debug ===');
    expect(report).toContain('[measure] OUTCOME show');
    expect(report).toContain('outcome: show');
    expect(report).toContain('votes=C×3');
    expect(report).toContain('scale: card');
    expect(report).toContain('cardEdge: 169px');
  });
});
