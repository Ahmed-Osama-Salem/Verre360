import type { ScanSampleRecord } from './scanSessionAggregator';
import {
  computeRange,
  formatSessionOutcomeLine,
  formatSessionPoolLine,
  formatShotMeasureLine,
  formatVerificationMeasureLine,
} from './scanMeasurementLog';

function burstSample(
  index: number,
  raw: number,
  corrected: number,
  sizeCode: string,
  measurementClass: 'standard' | 'compact' | 'wide' = 'standard',
  diameterPx = 150,
  cardLongEdgePx = 158,
  mmPerPixelUsed = 0.54,
): ScanSampleRecord {
  return {
    index,
    phase: 'burst',
    filePath: '/tmp.jpg',
    accepted: true,
    skipReason: null,
    measuredMm: corrected,
    nominalMm: 75,
    sizeCode,
    tilted: false,
    phoneTilted: false,
    result: {
      isCircular: true,
      circularity: 0.95,
      aspectRatio: 0.98,
      confidence: 90,
      diameterPx,
      diameterMm: corrected,
      rawDiameterMm: raw,
      measurementClass,
      scaleSource: 'card',
      cardLongEdgePx,
      mmPerPixelUsed,
    },
  };
}

describe('scanMeasurementLog', () => {
  it('computes range for burst stability tagging', () => {
    expect(computeRange([80.3, 80.5, 80.4])).toBeCloseTo(0.2, 5);
    expect(computeRange([81.5, 84.0])).toBeCloseTo(2.5, 5);
  });

  it('formats burst shot with scale and contour diagnostics', () => {
    const line = formatShotMeasureLine(
      burstSample(4, 82.1, 80.0, 'B', 'wide', 149.7, 156, 0.54872),
    );
    expect(line).toBe(
      '[measure] BURST #4 raw=82.1 diaPx=149.7 card=156px mmPx=0.54872 class=wide → 80.0mm → B',
    );
  });

  it('formats pool summary with raw_range and px ranges', () => {
    const line = formatSessionPoolLine({
      rawMedianMm: 80.5,
      correctedMedianMm: 77.1,
      measurementClass: 'standard',
      spreadMm: 0.6,
      rawRangeMm: 0.4,
      diameterPxRange: 2.1,
      cardEdgePxRange: 3,
      rawSamplesMm: [80.4, 80.5, 80.6],
      correctedSamplesMm: [77.0, 77.1, 77.2],
      votes: 'D×3',
      matchCode: 'D',
      matchNominalMm: 75,
    });
    expect(line).toContain('raw_med=80.5');
    expect(line).toContain('raw_range=0.4');
    expect(line).toContain('dia_range=2.1px');
    expect(line).toContain('card_range=3px');
    expect(line).toContain('match=D(75mm)');
  });

  it('formats verification on one line', () => {
    const line = formatVerificationMeasureLine(
      {
        sessionClass: 'UNCERTAIN',
        evidenceTier: 'MEDIUM',
        evidenceScore: 100,
        reasons: ['NeighborSplit'],
        decision: 'confirm_burst',
        spreadMm: 0.6,
        votes: { winnerCode: 'D', histogram: [], formatted: 'D×6' },
        probeSizeCode: 'D',
        burstWinnerCode: 'D',
      },
      77.2,
    );
    expect(line).toBe(
      '[measure] verify UNCERTAIN votes=D×6 spread=0.6mm median=77.2mm probe=D reasons=NeighborSplit → confirm_burst',
    );
  });

  it('formats final outcome row with stability fields', () => {
    const line = formatSessionOutcomeLine({
      outcome: 'rescan',
      rawMedianMm: 80.5,
      rawRangeMm: 0.6,
      correctedMedianMm: 77.1,
      measurementClass: 'standard',
      spreadMm: 0.6,
      diameterPxRange: 4.8,
      cardEdgePxRange: 5,
      matchCode: 'D',
      votes: 'D×6',
      verifyClass: 'UNCERTAIN',
      verifyReasons: ['NeighborSplit'],
    });
    expect(line).toBe(
      '[measure] OUTCOME rescan raw_med=80.5 raw_range=0.6 corrected_med=77.1 class=standard spread=0.6 dia_range=4.8px card_range=5px votes=D×6 match=D verify=UNCERTAIN reasons=NeighborSplit',
    );
  });
});
