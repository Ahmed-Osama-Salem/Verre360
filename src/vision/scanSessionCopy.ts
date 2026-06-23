import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ScanAuraStatus } from '../hooks/useScanAura';
import type { ScanSampleRecord } from './scanSessionAggregator';
import { getLiveScanMessage, type LiveScanStatus } from './liveScanStatus';

export type ScanToastCopy = {
  title: string;
  message: string;
};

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
  /** Set when a probe photo fails — distance/placement nudge for the user. */
  captureGuidance?: string | null;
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
}: ScanBannerArgs): string | null {
  if (coachVisible) {
    return null;
  }
  if (isAnalyzing) {
    return SCAN_GUIDE_COPY.scanBannerAnalyzing;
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
  if (bothDetectedLive && !captureValidated) {
    if (captureGuidance) {
      return captureGuidance;
    }
    return SCAN_GUIDE_COPY.liveVerifying;
  }
  if (liveStatus === 'ready' && captureValidated) {
    return SCAN_GUIDE_COPY.liveReady;
  }
  if (liveStatus === 'ready') {
    return SCAN_GUIDE_COPY.liveVerifying;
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
): ScanBannerVariant {
  if (
    isAnalyzing ||
    (captureValidated && bothDetectedLive) ||
    (liveStatus === 'ready' && captureValidated)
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
): 'card' | 'lid' | 'other' {
  if (reason == null) {
    return 'other';
  }
  const lower = reason.toLowerCase();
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
  const cardSkips = skipped.filter(
    sample => getScanFailureCategory(sample.skipReason) === 'card',
  ).length;
  const lidSkips = skipped.filter(
    sample => getScanFailureCategory(sample.skipReason) === 'lid',
  ).length;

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
    return category === 'card' || category === 'lid';
  });
}
