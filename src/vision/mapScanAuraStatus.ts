import type { ScanAuraStatus } from '../hooks/useScanAura';
import type { LiveScanDetail, LiveScanStatus } from './liveScanStatus';

type MapScanAuraStatusArgs = {
  liveStatus: LiveScanStatus;
  detail: LiveScanDetail;
  scanActive: boolean;
  isActivating: boolean;
  isAnalyzing: boolean;
  captureFlash: boolean;
  captureValidated?: boolean;
};

export function mapScanAuraStatus({
  liveStatus,
  detail,
  scanActive,
  isActivating,
  isAnalyzing,
  captureFlash,
  captureValidated = false,
}: MapScanAuraStatusArgs): ScanAuraStatus {
  if (isAnalyzing) {
    return 'analyzing';
  }
  if (captureFlash) {
    return 'success';
  }
  if (isActivating) {
    return 'activating';
  }
  if (!scanActive) {
    return 'idle';
  }
  if (captureValidated && detail.cardFound && detail.lidFound) {
    return 'ready';
  }
  if (liveStatus === 'ready') {
    return 'lidDetected';
  }
  if (
    detail.lidFound ||
    liveStatus === 'lid_only' ||
    liveStatus === 'align'
  ) {
    return 'lidDetected';
  }
  if (detail.cardFound || liveStatus === 'card_only') {
    return 'cardDetected';
  }
  return 'searching';
}

export function isScanAuraEnabled(args: {
  coachVisible: boolean;
  hasPermission: boolean;
  scanActive: boolean;
  isActivating: boolean;
  isAnalyzing: boolean;
  captureFlash: boolean;
}): boolean {
  return (
    !args.coachVisible &&
    args.hasPermission &&
    (args.scanActive ||
      args.isActivating ||
      args.isAnalyzing ||
      args.captureFlash)
  );
}
