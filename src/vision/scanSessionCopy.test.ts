import { getVerificationRescanCategory, getVerificationRescanModalCopy } from './scanSessionCopy';
import type { VerifyScanSessionResult } from './scanSessionVerification';

function makeVerification(
  reasons: VerifyScanSessionResult['reasons'],
): VerifyScanSessionResult {
  return {
    sessionClass: 'UNSTABLE',
    evidenceTier: 'LOW',
    evidenceScore: 40,
    reasons,
    decision: 'rescan',
    spreadMm: 8,
    votes: { winnerCode: 'H', histogram: [], formatted: 'H×2, A×1' },
    probeSizeCode: 'H',
    burstWinnerCode: 'H',
  };
}

describe('getVerificationRescanModalCopy', () => {
  it('prioritizes low contrast over large spread', () => {
    const copy = getVerificationRescanModalCopy(
      makeVerification(['LowContrast', 'LargeSpread']),
    );
    expect(getVerificationRescanCategory(['LowContrast', 'LargeSpread'])).toBe(
      'lowContrast',
    );
    expect(copy.category).toBe('lowContrast');
    expect(copy.title).toMatch(/edge/i);
    expect(copy.steps).toHaveLength(3);
  });

  it('maps large spread to movement guidance', () => {
    const copy = getVerificationRescanModalCopy(
      makeVerification(['LargeSpread', 'NeighborSplit']),
    );
    expect(copy.category).toBe('largeSpread');
    expect(copy.title).toMatch(/consistent/i);
  });

  it('maps probe mismatch to nearby-size guidance', () => {
    const copy = getVerificationRescanModalCopy(
      makeVerification(['ProbeMismatch', 'NeighborSplit']),
    );
    expect(copy.category).toBe('probeMismatch');
    expect(copy.title).toMatch(/close to call/i);
  });

  it('maps split votes without spread to mixed readings', () => {
    const copy = getVerificationRescanModalCopy(
      makeVerification(['NeighborSplit', 'WeakConsensus']),
    );
    expect(copy.category).toBe('mixedVotes');
    expect(copy.title).toMatch(/Mixed/i);
  });

  it('maps phone tilt to parallel-phone guidance', () => {
    const copy = getVerificationRescanModalCopy(
      makeVerification(['PhoneTilt', 'NeighborSplit']),
    );
    expect(getVerificationRescanCategory(['PhoneTilt', 'NeighborSplit'])).toBe(
      'phoneTilt',
    );
    expect(copy.category).toBe('phoneTilt');
    expect(copy.title).toMatch(/tilted/i);
  });
});
