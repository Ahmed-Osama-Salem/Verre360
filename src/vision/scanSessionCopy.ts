import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ScanAuraStatus } from '../hooks/useScanAura';
import type { ScanSampleRecord } from './scanSessionAggregator';
import { getLiveScanMessage, type LiveScanStatus } from './liveScanStatus';
import type { DistanceGuidanceState } from './scanCaptureReadiness';
import type {
  VerificationReason,
  VerifyScanSessionResult,
} from './scanSessionVerification';

export type ScanToastCopy = {
  title: string;
  message: string;
};

export type VerificationRescanCategory =
  | 'lowContrast'
  | 'phoneTilt'
  | 'largeSpread'
  | 'probeMismatch'
  | 'mixedVotes'
  | 'tilt'
  | 'default';

export type ScanRescanModalCopy = {
  title: string;
  subtitle: string;
  steps: readonly string[];
  category: VerificationRescanCategory;
};

function copyBlockForCategory(
  category: VerificationRescanCategory,
): Pick<ScanRescanModalCopy, 'title' | 'subtitle' | 'steps'> {
  switch (category) {
    case 'lowContrast':
      return SCAN_GUIDE_COPY.verificationRescanLowContrast;
    case 'phoneTilt':
      return SCAN_GUIDE_COPY.verificationRescanPhoneTilt;
    case 'largeSpread':
      return SCAN_GUIDE_COPY.verificationRescanLargeSpread;
    case 'probeMismatch':
      return SCAN_GUIDE_COPY.verificationRescanProbeMismatch;
    case 'mixedVotes':
      return SCAN_GUIDE_COPY.verificationRescanMixedVotes;
    case 'tilt':
      return SCAN_GUIDE_COPY.verificationRescanTilt;
    default:
      return SCAN_GUIDE_COPY.verificationRescanDefault;
  }
}

/** Map verification reasons to the most actionable rescan guidance. */
export function getVerificationRescanCategory(
  reasons: readonly VerificationReason[],
): VerificationRescanCategory {
  if (reasons.includes('LowContrast')) {
    return 'lowContrast';
  }
  if (reasons.includes('PhoneTilt')) {
    return 'phoneTilt';
  }
  if (reasons.includes('LargeSpread')) {
    return 'largeSpread';
  }
  if (reasons.includes('ProbeMismatch')) {
    return 'probeMismatch';
  }
  if (reasons.includes('NeighborSplit') || reasons.includes('WeakConsensus')) {
    return 'mixedVotes';
  }
  if (reasons.includes('Tilt')) {
    return 'tilt';
  }
  return 'default';
}

export function getVerificationRescanModalCopy(
  verification: VerifyScanSessionResult,
): ScanRescanModalCopy {
  const category = getVerificationRescanCategory(verification.reasons);
  return {
    category,
    ...copyBlockForCategory(category),
  };
}

type ScanSessionCopyArgs = {
  auraStatus: ScanAuraStatus;
  coachVisible: boolean;
  isAnalyzing: boolean;
  scanTimedOut: boolean;
  scanIdle: boolean;
};

type ScanBannerArgs = {
  coachVisible: boolean;
  isAnalyzing: boolean;
  scanTimedOut: boolean;
  scanActive: boolean;
  isActivating: boolean;
  auraStatus: ScanAuraStatus;
  liveStatus: LiveScanStatus;
  /** True once a background probe photo passed capture analysis. */
  captureValidated: boolean;
  /** Live preview sees both objects — used for verifying banner. */
  bothDetectedLive: boolean;
  /** False when accelerometer says phone is tilted toward the user. */
  phoneParallel?: boolean;
  /** Set when a probe photo fails — distance/placement nudge for the user. */
  captureGuidance?: string | null;
  /** False when the camera is moving — prompt the user to hold still. */
  steady?: boolean;
  /** Probe alignment locked steady at captureFitPercent+. */
  fitStable?: boolean;
  /** Probe passed — frozen circle + hold-still banner until analyzing. */
  isLockedCapturing?: boolean;
  /** Waiting for burst after probe — show hold-still, not capturing yet. */
  isHoldWaitingForBurst?: boolean;
  /** Live distance guidance for banner text. */
  distanceState?: DistanceGuidanceState;
};

/** Top Siri-style banner during an active scan session. */
export function getScanBannerMessage({
  coachVisible,
  isAnalyzing,
  scanTimedOut,
  scanActive,
  isActivating,
  auraStatus,
  liveStatus,
  captureValidated,
  bothDetectedLive,
  captureGuidance,
  steady = true,
  phoneParallel = true,
  fitStable: _fitStable = false,
  isLockedCapturing = false,
  isHoldWaitingForBurst = false,
  distanceState = 'waiting',
}: ScanBannerArgs): string | null {
  if (coachVisible) {
    return null;
  }
  if (isAnalyzing) {
    return SCAN_GUIDE_COPY.scanBannerAnalyzing;
  }
  if (isHoldWaitingForBurst) {
    return SCAN_GUIDE_COPY.liveHoldStillForCapture;
  }
  if (isLockedCapturing) {
    return SCAN_GUIDE_COPY.liveLockedCapturing;
  }
  if (!scanActive && !isActivating) {
    if (scanTimedOut) {
      return SCAN_GUIDE_COPY.scanBannerTimedOut;
    }
    return null;
  }
  if (isActivating) {
    return SCAN_GUIDE_COPY.scanBannerActivating;
  }
  if (distanceState === 'good' && bothDetectedLive) {
    if (!phoneParallel) {
      return SCAN_GUIDE_COPY.livePhoneTiltHint;
    }
    if (!steady) {
      return SCAN_GUIDE_COPY.liveHoldStill;
    }
    return SCAN_GUIDE_COPY.holdStillDontMove;
  }
  if (bothDetectedLive && !captureValidated) {
    if (!phoneParallel) {
      return SCAN_GUIDE_COPY.livePhoneTiltHint;
    }
    if (captureGuidance) {
      return captureGuidance;
    }
    if (!steady) {
      return SCAN_GUIDE_COPY.liveHoldStill;
    }
    return SCAN_GUIDE_COPY.liveVerifying;
  }
  if (liveStatus === 'ready') {
    return SCAN_GUIDE_COPY.liveReady;
  }
  if (
    liveStatus === 'too_far' ||
    liveStatus === 'too_close' ||
    liveStatus === 'align' ||
    liveStatus === 'card_only' ||
    liveStatus === 'lid_only'
  ) {
    return getLiveScanMessage(liveStatus);
  }
  if (liveStatus !== 'searching') {
    return getLiveScanMessage(liveStatus);
  }

  // The live preview sees nothing, but a background probe may have told us
  // exactly what's wrong (card/lid not clear). Surface that concrete hint
  // instead of a vague "searching" message so the user always gets guidance.
  if (captureGuidance && !captureValidated) {
    return captureGuidance;
  }

  switch (auraStatus) {
    case 'cardDetected':
      return SCAN_GUIDE_COPY.sessionCardFound;
    case 'lidDetected':
      return SCAN_GUIDE_COPY.sessionLidFound;
    case 'ready':
      return SCAN_GUIDE_COPY.liveReady;
    case 'capturing':
    case 'analyzing':
      return SCAN_GUIDE_COPY.scanBannerAnalyzing;
    case 'searching':
    default:
      return SCAN_GUIDE_COPY.scanBannerSearching;
  }
}

export type ScanBannerVariant = 'default' | 'ready' | 'warn';

export function getScanBannerVariant(
  liveStatus: LiveScanStatus,
  isAnalyzing: boolean,
  captureValidated = false,
  bothDetectedLive = false,
  fitStable = false,
  isLockedCapturing = false,
): ScanBannerVariant {
  if (
    isAnalyzing ||
    isLockedCapturing ||
    (captureValidated && bothDetectedLive && fitStable) ||
    (liveStatus === 'ready' && captureValidated && fitStable)
  ) {
    return 'ready';
  }
  if (liveStatus === 'too_far' || liveStatus === 'too_close') {
    return 'warn';
  }
  if (liveStatus === 'lid_only') {
    return 'warn';
  }
  return 'default';
}

export function getScanSessionCopy({
  auraStatus,
  coachVisible,
  isAnalyzing,
  scanTimedOut,
  scanIdle,
}: ScanSessionCopyArgs): string {
  if (coachVisible) {
    return 'Review the steps above on the camera screen';
  }
  if (isAnalyzing) {
    return 'Analyzing your scan…';
  }
  if (scanTimedOut && scanIdle) {
    return 'Timed out · tap to scan again';
  }
  if (scanIdle) {
    return 'Press Start scan when lid and card in frame';
  }

  switch (auraStatus) {
    case 'activating':
      return 'Starting scan...';
    case 'searching':
      return SCAN_GUIDE_COPY.sessionLookingForCard;
    case 'cardDetected':
      return SCAN_GUIDE_COPY.sessionCardFound;
    case 'lidDetected':
      return SCAN_GUIDE_COPY.sessionLidFound;
    case 'ready':
      return 'Locked in — capturing...';
    case 'capturing':
      return 'Analyzing your scan…';
    case 'analyzing':
      return 'Analyzing your scan…';
    case 'success':
      return 'Scan complete';
    default:
      return 'Press Start scan when ready';
  }
}

export function getScanFailureCategory(
  reason: string | null,
): 'card' | 'lid' | 'contrast' | 'other' {
  if (reason == null) {
    return 'other';
  }
  const lower = reason.toLowerCase();
  if (lower.includes('contrast')) {
    return 'contrast';
  }
  if (lower.includes('card')) {
    return 'card';
  }
  if (
    lower.includes('lid') ||
    lower.includes('circle') ||
    lower.includes('frame') ||
    lower.includes('contour')
  ) {
    return 'lid';
  }
  return 'other';
}

/** User-facing toast when a scan session ends without a measurement. */
export function getScanFailureToast(
  samples: ScanSampleRecord[],
): ScanToastCopy {
  if (samples.length === 0) {
    return {
      title: 'Scan stopped',
      message: SCAN_GUIDE_COPY.failureStopped,
    };
  }

  const skipped = samples.filter(sample => !sample.accepted);
  const contrastSkips = skipped.filter(
    sample => getScanFailureCategory(sample.skipReason) === 'contrast',
  ).length;
  const cardSkips = skipped.filter(
    sample => getScanFailureCategory(sample.skipReason) === 'card',
  ).length;
  const lidSkips = skipped.filter(
    sample => getScanFailureCategory(sample.skipReason) === 'lid',
  ).length;

  // Low contrast is the actionable root cause (wrong surface) — lead with it.
  if (contrastSkips > 0) {
    return {
      title: 'Hard to see the lid edge',
      message: SCAN_GUIDE_COPY.failureLowContrast,
    };
  }

  if (cardSkips > 0 && lidSkips === 0) {
    return {
      title: 'Card not detected',
      message: SCAN_GUIDE_COPY.failureCard,
    };
  }

  if (lidSkips > 0 && cardSkips === 0) {
    return {
      title: 'Lid not detected',
      message: SCAN_GUIDE_COPY.failureLid,
    };
  }

  if (cardSkips > 0 && lidSkips > 0) {
    return {
      title: 'Could not measure',
      message: SCAN_GUIDE_COPY.failureBoth,
    };
  }

  return {
    title: 'Could not measure',
    message: SCAN_GUIDE_COPY.failureGeneric,
  };
}

export function getScanTimeoutToast(): ScanToastCopy {
  return {
    title: 'Scan timed out',
    message: SCAN_GUIDE_COPY.failureTimeout,
  };
}

/** Re-open the setup coach when placement errors are likely. */
export function shouldReopenCoachOnFailure(
  samples: ScanSampleRecord[],
): boolean {
  if (samples.length === 0) {
    return true;
  }

  const skipped = samples.filter(sample => !sample.accepted);
  return skipped.some(sample => {
    const category = getScanFailureCategory(sample.skipReason);
    return (
      category === 'card' || category === 'lid' || category === 'contrast'
    );
  });
}

export type ScanFailureCategory = 'card' | 'lid' | 'contrast' | 'other';

/**
 * The single most actionable failure category for a session, using the same
 * priority as the failure toast (contrast → card-only → lid-only → mixed).
 * Used to detect repeated same-type failures for progressive coaching.
 */
export function getDominantFailureCategory(
  samples: ScanSampleRecord[],
): ScanFailureCategory {
  const skipped = samples.filter(sample => !sample.accepted);
  const contrast = skipped.filter(
    s => getScanFailureCategory(s.skipReason) === 'contrast',
  ).length;
  const card = skipped.filter(
    s => getScanFailureCategory(s.skipReason) === 'card',
  ).length;
  const lid = skipped.filter(
    s => getScanFailureCategory(s.skipReason) === 'lid',
  ).length;

  if (contrast > 0) {
    return 'contrast';
  }
  if (card > 0 && lid === 0) {
    return 'card';
  }
  if (lid > 0 && card === 0) {
    return 'lid';
  }
  return 'other';
}

/**
 * Escalated, more specific guidance shown when the same failure category
 * repeats (>= 2 sessions in a row), pointing the user at the setup guide.
 */
export function getProgressiveFailureToast(
  category: ScanFailureCategory,
): ScanToastCopy {
  switch (category) {
    case 'contrast':
      return {
        title: 'Try a different surface',
        message: SCAN_GUIDE_COPY.failureContrastRepeat,
      };
    case 'card':
      return {
        title: 'Still no card',
        message: SCAN_GUIDE_COPY.failureCardRepeat,
      };
    case 'lid':
      return {
        title: 'Still can’t read the lid',
        message: SCAN_GUIDE_COPY.failureLidRepeat,
      };
    default:
      return {
        title: 'Let’s reset the setup',
        message: SCAN_GUIDE_COPY.failureGenericRepeat,
      };
  }
}
