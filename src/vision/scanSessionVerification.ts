import type { LidSizeCode } from '../catalog/thinLineLids';
import { SCAN_SESSION_VERIFICATION } from './captureCalibration';
import type { ClosestLidMatch } from './measurementValidation';
import {
  getSessionMeasurementPool,
  type ScanSampleRecord,
} from './scanSessionAggregator';

export type VerificationReason =
  | 'NeighborSplit'
  | 'LargeSpread'
  | 'ProbeMismatch'
  | 'LowContrast'
  | 'Tilt'
  | 'PhoneTilt'
  | 'WeakConsensus';

export type VerificationSessionClass = 'TRUSTED' | 'UNCERTAIN' | 'UNSTABLE';

export type VerificationEvidenceTier = 'HIGH' | 'MEDIUM' | 'LOW';

export type VerificationDecision = 'show' | 'confirm_burst' | 'rescan';

export type VerificationVoteSummary = {
  winnerCode: string | null;
  histogram: ReadonlyArray<{ sizeCode: string; count: number }>;
  formatted: string;
};

export type VerifyScanSessionInput = {
  samples: ScanSampleRecord[];
  medianMm: number | null;
  closestMatch: ClosestLidMatch | null;
  isAfterConfirm?: boolean;
};

export type VerifyScanSessionResult = {
  sessionClass: VerificationSessionClass;
  evidenceTier: VerificationEvidenceTier;
  evidenceScore: number;
  reasons: VerificationReason[];
  decision: VerificationDecision;
  spreadMm: number | null;
  votes: VerificationVoteSummary;
  probeSizeCode: string | null;
  burstWinnerCode: string | null;
};

type NeighborPairConfig =
  (typeof SCAN_SESSION_VERIFICATION.neighborPairs)[number];

function getLastAcceptedProbeSizeCode(
  samples: ScanSampleRecord[],
): string | null {
  for (let i = samples.length - 1; i >= 0; i -= 1) {
    const sample = samples[i];
    if (sample.phase === 'probe' && sample.accepted && sample.sizeCode != null) {
      return sample.sizeCode;
    }
  }
  return null;
}

function isConfiguredNeighborPair(
  codeA: string | null | undefined,
  codeB: string | null | undefined,
): boolean {
  if (codeA == null || codeB == null || codeA === codeB) {
    return false;
  }
  return SCAN_SESSION_VERIFICATION.neighborPairs.some(
    ({ pair }) =>
      (pair[0] === codeA && pair[1] === codeB) ||
      (pair[0] === codeB && pair[1] === codeA),
  );
}

function medianInNeighborDisputeBand(medianMm: number): NeighborPairConfig | null {
  for (const entry of SCAN_SESSION_VERIFICATION.neighborPairs) {
    if (medianMm >= entry.disputeMinMm && medianMm <= entry.disputeMaxMm) {
      return entry;
    }
  }
  return null;
}

function buildVoteHistogram(
  pool: ScanSampleRecord[],
): VerificationVoteSummary {
  const counts = new Map<string, number>();
  for (const sample of pool) {
    if (sample.sizeCode == null) {
      continue;
    }
    counts.set(sample.sizeCode, (counts.get(sample.sizeCode) ?? 0) + 1);
  }
  const histogram = [...counts.entries()]
    .map(([sizeCode, count]) => ({ sizeCode, count }))
    .sort((a, b) => b.count - a.count);
  const winnerCode = histogram[0]?.sizeCode ?? null;
  const formatted =
    histogram.length === 0
      ? 'none'
      : histogram.map(entry => `${entry.sizeCode}×${entry.count}`).join(', ');
  return { winnerCode, histogram, formatted };
}

function computeSpreadMm(pool: ScanSampleRecord[]): number | null {
  const values = pool
    .map(sample => sample.measuredMm)
    .filter((mm): mm is number => mm != null);
  if (values.length < 2) {
    return 0;
  }
  return Math.max(...values) - Math.min(...values);
}

function scoreVotes(pool: ScanSampleRecord[], histogram: VerificationVoteSummary): {
  points: number;
  weakConsensus: boolean;
} {
  const maxWeight = SCAN_SESSION_VERIFICATION.weights.votes;
  const total = pool.length;
  if (total === 0 || histogram.histogram.length === 0) {
    return { points: 0, weakConsensus: true };
  }
  const top = histogram.histogram[0].count;
  const hasMajority = top > total / 2;
  if (!hasMajority) {
    return { points: Math.round(maxWeight * 0.25), weakConsensus: true };
  }
  const ratio = top / total;
  if (ratio >= 1) {
    return { points: maxWeight, weakConsensus: false };
  }
  if (ratio >= 2 / 3) {
    return { points: Math.round(maxWeight * 0.75), weakConsensus: false };
  }
  return { points: Math.round(maxWeight * 0.5), weakConsensus: false };
}

function scoreSpread(spreadMm: number | null): number {
  const maxWeight = SCAN_SESSION_VERIFICATION.weights.spread;
  if (spreadMm == null) {
    return 0;
  }
  if (spreadMm <= SCAN_SESSION_VERIFICATION.spreadTrustedMaxMm) {
    return maxWeight;
  }
  if (spreadMm <= SCAN_SESSION_VERIFICATION.spreadUncertainMaxMm) {
    return Math.round(maxWeight * 0.5);
  }
  return 0;
}

function scoreProbe(
  probeCode: string | null,
  burstWinnerCode: string | null,
): { points: number; mismatch: boolean; neighborOnly: boolean } {
  const maxWeight = SCAN_SESSION_VERIFICATION.weights.probe;
  if (probeCode == null || burstWinnerCode == null) {
    return { points: Math.round(maxWeight * 0.5), mismatch: false, neighborOnly: false };
  }
  if (probeCode === burstWinnerCode) {
    return { points: maxWeight, mismatch: false, neighborOnly: false };
  }
  if (isConfiguredNeighborPair(probeCode, burstWinnerCode)) {
    return { points: Math.round(maxWeight * 0.5), mismatch: false, neighborOnly: true };
  }
  return { points: 0, mismatch: true, neighborOnly: false };
}

function scoreQuality(pool: ScanSampleRecord[]): {
  points: number;
  lowContrast: boolean;
  tilted: boolean;
} {
  const maxWeight = SCAN_SESSION_VERIFICATION.weights.quality;
  if (pool.length === 0) {
    return { points: 0, lowContrast: false, tilted: false };
  }
  let points = maxWeight;
  let lowContrast = false;
  let tilted = false;
  const contrasts = pool
    .map(sample => sample.result.rimContrastLuma)
    .filter((value): value is number => value != null);
  if (contrasts.length > 0) {
    const avg =
      contrasts.reduce((sum, value) => sum + value, 0) / contrasts.length;
    if (avg < SCAN_SESSION_VERIFICATION.lowContrastLumaThreshold) {
      lowContrast = true;
      points -= Math.round(maxWeight * 0.6);
    }
  }
  const tiltedCount = pool.filter(sample => sample.tilted).length;
  if (tiltedCount > 0) {
    tilted = true;
    points -= Math.round(maxWeight * 0.4 * (tiltedCount / pool.length));
  }
  return { points: Math.max(0, points), lowContrast, tilted };
}

function classifyFromScore(
  evidenceScore: number,
  forceUncertain: boolean,
  forceUnstable: boolean,
): { sessionClass: VerificationSessionClass; evidenceTier: VerificationEvidenceTier } {
  if (forceUnstable) {
    return { sessionClass: 'UNSTABLE', evidenceTier: 'LOW' };
  }
  if (forceUncertain || evidenceScore < SCAN_SESSION_VERIFICATION.trustedMin) {
    if (evidenceScore < SCAN_SESSION_VERIFICATION.uncertainMin) {
      return { sessionClass: 'UNSTABLE', evidenceTier: 'LOW' };
    }
    return { sessionClass: 'UNCERTAIN', evidenceTier: 'MEDIUM' };
  }
  return { sessionClass: 'TRUSTED', evidenceTier: 'HIGH' };
}

function shouldTrustDespiteNeighborSplit(
  voteScore: { weakConsensus: boolean },
  probeSizeCode: string | null,
  burstWinnerCode: string | null,
  spreadMm: number | null,
): boolean {
  if (!SCAN_SESSION_VERIFICATION.trustUnanimousInNeighborBand) {
    return false;
  }
  if (voteScore.weakConsensus) {
    return false;
  }
  if (probeSizeCode == null || burstWinnerCode == null) {
    return false;
  }
  if (probeSizeCode !== burstWinnerCode) {
    return false;
  }
  if (
    spreadMm == null ||
    spreadMm > SCAN_SESSION_VERIFICATION.spreadTrustedMaxMm
  ) {
    return false;
  }
  return true;
}

function decisionForClass(
  sessionClass: VerificationSessionClass,
  isAfterConfirm: boolean,
): VerificationDecision {
  if (sessionClass === 'TRUSTED') {
    return 'show';
  }
  if (sessionClass === 'UNCERTAIN' && !isAfterConfirm) {
    return 'confirm_burst';
  }
  return 'rescan';
}

function verifyWithEvidence(input: VerifyScanSessionInput): VerifyScanSessionResult {
  const pool = getSessionMeasurementPool(input.samples);
  const probeSizeCode = getLastAcceptedProbeSizeCode(input.samples);
  const votes = buildVoteHistogram(pool);
  const spreadMm = computeSpreadMm(pool);
  const voteScore = scoreVotes(pool, votes);
  const spreadPoints = scoreSpread(spreadMm);
  const probeScore = scoreProbe(probeSizeCode, votes.winnerCode);
  const qualityScore = scoreQuality(pool);

  const reasons: VerificationReason[] = [];
  const medianMm = input.medianMm;

  if (voteScore.weakConsensus) {
    reasons.push('WeakConsensus');
  }
  if (medianMm != null && medianInNeighborDisputeBand(medianMm) != null) {
    reasons.push('NeighborSplit');
  } else if (votes.histogram.length >= 2) {
    const first = votes.histogram[0]?.sizeCode;
    const second = votes.histogram[1]?.sizeCode;
    if (isConfiguredNeighborPair(first, second)) {
      reasons.push('NeighborSplit');
    }
  }
  if (spreadMm != null && spreadMm > SCAN_SESSION_VERIFICATION.spreadUncertainMaxMm) {
    reasons.push('LargeSpread');
  }
  if (probeScore.mismatch) {
    reasons.push('ProbeMismatch');
  }
  if (qualityScore.lowContrast) {
    reasons.push('LowContrast');
  }
  if (qualityScore.tilted) {
    reasons.push('Tilt');
  }
  if (input.samples.some(sample => sample.accepted && sample.phoneTilted)) {
    reasons.push('PhoneTilt');
  }

  const evidenceScore =
    voteScore.points +
    spreadPoints +
    probeScore.points +
    qualityScore.points;

  const neighborSplit =
    reasons.includes('NeighborSplit') &&
    !shouldTrustDespiteNeighborSplit(
      voteScore,
      probeSizeCode,
      votes.winnerCode,
      spreadMm,
    );

  const forceUncertain =
    neighborSplit || reasons.includes('WeakConsensus');
  const forceUnstable =
    reasons.includes('LargeSpread') ||
    reasons.includes('PhoneTilt') ||
    (input.isAfterConfirm === true &&
      reasons.includes('ProbeMismatch') &&
      !probeScore.neighborOnly);

  const { sessionClass, evidenceTier } = classifyFromScore(
    evidenceScore,
    forceUncertain,
    forceUnstable,
  );

  return {
    sessionClass,
    evidenceTier,
    evidenceScore,
    reasons,
    decision: decisionForClass(sessionClass, input.isAfterConfirm === true),
    spreadMm,
    votes,
    probeSizeCode,
    burstWinnerCode: votes.winnerCode,
  };
}

function verifyLegacy(input: VerifyScanSessionInput): VerifyScanSessionResult {
  const pool = getSessionMeasurementPool(input.samples);
  const votes = buildVoteHistogram(pool);
  const probeSizeCode = getLastAcceptedProbeSizeCode(input.samples);
  const closest = input.closestMatch;
  const needsConfirm =
    input.medianMm != null &&
    closest != null &&
    (closest.ambiguous || closest.confidence === 'low');

  if (needsConfirm && !input.isAfterConfirm) {
    return {
      sessionClass: 'UNCERTAIN',
      evidenceTier: 'MEDIUM',
      evidenceScore: 70,
      reasons: closest.ambiguous ? ['WeakConsensus'] : [],
      decision: 'confirm_burst',
      spreadMm: computeSpreadMm(pool),
      votes,
      probeSizeCode,
      burstWinnerCode: votes.winnerCode,
    };
  }

  if (needsConfirm && input.isAfterConfirm) {
    return {
      sessionClass: 'UNSTABLE',
      evidenceTier: 'LOW',
      evidenceScore: 40,
      reasons: ['WeakConsensus'],
      decision: 'rescan',
      spreadMm: computeSpreadMm(pool),
      votes,
      probeSizeCode,
      burstWinnerCode: votes.winnerCode,
    };
  }

  return {
    sessionClass: 'TRUSTED',
    evidenceTier: 'HIGH',
    evidenceScore: 95,
    reasons: [],
    decision: 'show',
    spreadMm: computeSpreadMm(pool),
    votes,
    probeSizeCode,
    burstWinnerCode: votes.winnerCode,
  };
}

/** Session trust check — measurement-agnostic evidence only. */
export function verifyScanSession(
  input: VerifyScanSessionInput,
): VerifyScanSessionResult {
  const pool = getSessionMeasurementPool(input.samples);
  if (pool.length === 0 || input.medianMm == null) {
    return {
      sessionClass: 'UNSTABLE',
      evidenceTier: 'LOW',
      evidenceScore: 0,
      reasons: ['WeakConsensus'],
      decision: 'rescan',
      spreadMm: null,
      votes: buildVoteHistogram(pool),
      probeSizeCode: getLastAcceptedProbeSizeCode(input.samples),
      burstWinnerCode: null,
    };
  }

  if (!SCAN_SESSION_VERIFICATION.enabled) {
    return verifyLegacy(input);
  }

  return verifyWithEvidence(input);
}

export function isNeighborSizeCode(
  a: LidSizeCode | string | null | undefined,
  b: LidSizeCode | string | null | undefined,
): boolean {
  return isConfiguredNeighborPair(a, b);
}
