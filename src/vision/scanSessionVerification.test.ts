import type { CircleScanResult } from './circleAnalyzer';
import type { ScanSampleRecord } from './scanSessionAggregator';
import { verifyScanSession } from './scanSessionVerification';

function mockResult(overrides: Partial<CircleScanResult> = {}): CircleScanResult {
  return {
    isCircular: true,
    circularity: 0.9,
    aspectRatio: 1,
    confidence: 95,
    scaleSource: 'card',
    rimContrastLuma: 160,
    ...overrides,
  };
}

function mockBurstSample(args: {
  index: number;
  sizeCode: string;
  measuredMm: number;
  nominalMm: number;
  rimContrastLuma?: number;
  tilted?: boolean;
}): ScanSampleRecord {
  return {
    index: args.index,
    phase: 'burst',
    filePath: `/tmp/${args.index}.jpg`,
    result: mockResult({
      diameterMm: args.measuredMm,
      rimContrastLuma: args.rimContrastLuma ?? 160,
      tiltWarning: args.tilted ? 'Card tilted' : undefined,
    }),
    measuredMm: args.measuredMm,
    accepted: true,
    skipReason: null,
    nominalMm: args.nominalMm,
    sizeCode: args.sizeCode,
    tilted: args.tilted ?? false,
    phoneTilted: false,
  };
}

function mockProbeSample(sizeCode: string, measuredMm: number, nominalMm: number): ScanSampleRecord {
  return {
    index: 0,
    phase: 'probe',
    filePath: '/tmp/probe.jpg',
    result: mockResult({ diameterMm: measuredMm }),
    measuredMm,
    accepted: true,
    skipReason: null,
    nominalMm,
    sizeCode,
    tilted: false,
    phoneTilted: false,
  };
}

describe('verifyScanSession', () => {
  it('flags B scanned as D at median 76.8 as UNCERTAIN with NeighborSplit', () => {
    const samples = [
      mockProbeSample('B', 79.5, 80),
      mockBurstSample({ index: 1, sizeCode: 'D', measuredMm: 77.9, nominalMm: 75 }),
      mockBurstSample({ index: 2, sizeCode: 'D', measuredMm: 76.7, nominalMm: 75 }),
      mockBurstSample({ index: 3, sizeCode: 'D', measuredMm: 77.0, nominalMm: 75 }),
      mockBurstSample({ index: 4, sizeCode: 'D', measuredMm: 76.8, nominalMm: 75 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 76.8,
      closestMatch: {
        sizeCode: 'D',
        nominalMm: 75,
        deltaMm: 1.8,
        absDeltaMm: 1.8,
        isConfirmed: true,
        confidence: 'medium',
        ambiguous: false,
        message: '',
      },
    });

    expect(result.sessionClass).toBe('UNCERTAIN');
    expect(result.reasons).toContain('NeighborSplit');
    expect(result.decision).toBe('confirm_burst');
  });

  it('trusts unanimous B reads away from neighbor band', () => {
    const samples = [
      mockProbeSample('B', 80.1, 80),
      mockBurstSample({ index: 1, sizeCode: 'B', measuredMm: 80.1, nominalMm: 80 }),
      mockBurstSample({ index: 2, sizeCode: 'B', measuredMm: 80.3, nominalMm: 80 }),
      mockBurstSample({ index: 3, sizeCode: 'B', measuredMm: 80.2, nominalMm: 80 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 80.2,
      closestMatch: {
        sizeCode: 'B',
        nominalMm: 80,
        deltaMm: 0.2,
        absDeltaMm: 0.2,
        isConfirmed: true,
        confidence: 'high',
        ambiguous: false,
        message: '',
      },
    });

    expect(result.sessionClass).toBe('TRUSTED');
    expect(result.decision).toBe('show');
    expect(result.reasons).not.toContain('NeighborSplit');
  });

  it('marks split votes without majority as UNCERTAIN with WeakConsensus', () => {
    const samples = [
      mockProbeSample('B', 79, 80),
      mockBurstSample({ index: 1, sizeCode: 'B', measuredMm: 79.5, nominalMm: 80 }),
      mockBurstSample({ index: 2, sizeCode: 'B', measuredMm: 79.8, nominalMm: 80 }),
      mockBurstSample({ index: 3, sizeCode: 'D', measuredMm: 76.5, nominalMm: 75 }),
      mockBurstSample({ index: 4, sizeCode: 'D', measuredMm: 76.8, nominalMm: 75 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 78.1,
      closestMatch: null,
    });

    expect(result.sessionClass).toBe('UNCERTAIN');
    expect(result.reasons).toContain('WeakConsensus');
    expect(result.decision).toBe('confirm_burst');
  });

  it('marks large spread as UNSTABLE', () => {
    const samples = [
      mockProbeSample('B', 80, 80),
      mockBurstSample({ index: 1, sizeCode: 'B', measuredMm: 80.0, nominalMm: 80 }),
      mockBurstSample({ index: 2, sizeCode: 'B', measuredMm: 75.0, nominalMm: 75 }),
      mockBurstSample({ index: 3, sizeCode: 'B', measuredMm: 82.0, nominalMm: 80 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 80,
      closestMatch: null,
    });

    expect(result.sessionClass).toBe('UNSTABLE');
    expect(result.reasons).toContain('LargeSpread');
    expect(result.decision).toBe('rescan');
  });

  it('rescans after confirm when still in neighbor dispute band with probe mismatch', () => {
    const samples = [
      mockProbeSample('B', 79.5, 80),
      mockBurstSample({ index: 1, sizeCode: 'D', measuredMm: 76.8, nominalMm: 75 }),
      mockBurstSample({ index: 2, sizeCode: 'D', measuredMm: 77.0, nominalMm: 75 }),
      mockBurstSample({ index: 3, sizeCode: 'D', measuredMm: 76.9, nominalMm: 75 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 76.9,
      closestMatch: null,
      isAfterConfirm: true,
    });

    expect(result.sessionClass).toBe('UNCERTAIN');
    expect(result.reasons).toContain('NeighborSplit');
    expect(result.decision).toBe('rescan');
  });

  it('trusts unanimous H in I/H neighbor band when probe agrees', () => {
    const samples = [
      mockProbeSample('H', 55.3, 55),
      mockBurstSample({ index: 1, sizeCode: 'H', measuredMm: 55.5, nominalMm: 55 }),
      mockBurstSample({ index: 2, sizeCode: 'H', measuredMm: 55.3, nominalMm: 55 }),
      mockBurstSample({ index: 3, sizeCode: 'H', measuredMm: 55.4, nominalMm: 55 }),
      mockBurstSample({ index: 4, sizeCode: 'H', measuredMm: 55.1, nominalMm: 55 }),
      mockBurstSample({ index: 5, sizeCode: 'H', measuredMm: 55.2, nominalMm: 55 }),
      mockBurstSample({ index: 6, sizeCode: 'H', measuredMm: 54.9, nominalMm: 55 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 55.3,
      closestMatch: null,
      isAfterConfirm: true,
    });

    expect(result.sessionClass).toBe('TRUSTED');
    expect(result.reasons).toContain('NeighborSplit');
    expect(result.decision).toBe('show');
  });

  it('trusts unanimous D in D/B band when probe agrees', () => {
    const samples = [
      mockProbeSample('D', 77.1, 75),
      mockBurstSample({ index: 1, sizeCode: 'D', measuredMm: 77.2, nominalMm: 75 }),
      mockBurstSample({ index: 2, sizeCode: 'D', measuredMm: 77.1, nominalMm: 75 }),
      mockBurstSample({ index: 3, sizeCode: 'D', measuredMm: 77.2, nominalMm: 75 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 77.2,
      closestMatch: null,
    });

    expect(result.sessionClass).toBe('TRUSTED');
    expect(result.reasons).toContain('NeighborSplit');
    expect(result.decision).toBe('show');
  });

  it('keeps D in neighbor band uncertain when probe disagrees', () => {
    const samples = [
      mockProbeSample('B', 79.5, 80),
      mockBurstSample({ index: 1, sizeCode: 'D', measuredMm: 77.2, nominalMm: 75 }),
      mockBurstSample({ index: 2, sizeCode: 'D', measuredMm: 77.1, nominalMm: 75 }),
      mockBurstSample({ index: 3, sizeCode: 'D', measuredMm: 77.2, nominalMm: 75 }),
      mockBurstSample({ index: 4, sizeCode: 'D', measuredMm: 76.5, nominalMm: 75 }),
      mockBurstSample({ index: 5, sizeCode: 'D', measuredMm: 76.9, nominalMm: 75 }),
      mockBurstSample({ index: 6, sizeCode: 'D', measuredMm: 77.2, nominalMm: 75 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 77.2,
      closestMatch: null,
      isAfterConfirm: true,
    });

    expect(result.sessionClass).toBe('UNCERTAIN');
    expect(result.reasons).toContain('NeighborSplit');
    expect(result.decision).toBe('rescan');
  });

  it('forces rescan when any burst sample has phone tilt', () => {
    const samples = [
      mockProbeSample('C', 70.1, 70),
      mockBurstSample({ index: 1, sizeCode: 'C', measuredMm: 70.0, nominalMm: 70 }),
      {
        ...mockBurstSample({ index: 2, sizeCode: 'C', measuredMm: 70.2, nominalMm: 70 }),
        phoneTilted: true,
      },
      mockBurstSample({ index: 3, sizeCode: 'C', measuredMm: 70.1, nominalMm: 70 }),
    ];

    const result = verifyScanSession({
      samples,
      medianMm: 70.1,
      closestMatch: {
        sizeCode: 'C',
        nominalMm: 70,
        deltaMm: 0.1,
        absDeltaMm: 0.1,
        isConfirmed: true,
        confidence: 'high',
        ambiguous: false,
        message: '',
      },
      isAfterConfirm: true,
    });

    expect(result.reasons).toContain('PhoneTilt');
    expect(result.decision).toBe('rescan');
  });
});
