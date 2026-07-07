import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';

/**
 * Live (preview) scan status driven by real card + lid detection, replacing the
 * old fill-ratio distance hint. The capture button is gated on `ready`.
 */
export type LiveScanStatus =
  | 'searching'
  | 'card_only'
  | 'lid_only'
  | 'align'
  | 'too_far'
  | 'too_close'
  | 'ready';

export type CardSide = 'left' | 'right';

/** Accurate lid circle in full-screen overlay coordinates. */
export type LidGuideSource = 'live' | 'probe';

export type ScreenLidLock = {
  cx: number;
  cy: number;
  radiusPx: number;
  fitPercent: number;
  fitTier: 'poor' | 'ok' | 'good';
  source: LidGuideSource;
  /** Live Y-plane edge and OpenCV probe radii agree (0.90–1.10). */
  liveProbeAgree?: boolean;
  diameterMm?: number;
  sizePreview?: string;
};

export type LiveScanDetail = {
  cardFound: boolean;
  lidFound: boolean;
  lidCentered: boolean;
  cardSide: CardSide | null;
  /** False when the lid is jumping frame-to-frame (camera moving / not held still). */
  steady: boolean;
  /** Subsampled live preview size (for mapping live circle). */
  previewWidth: number;
  previewHeight: number;
  /** Card long edge in subsampled preview pixels. */
  cardLongEdgePx: number;
  /** Card long edge / min(previewW, previewH); 0 when no card. */
  cardSizeRatio: number;
  effectiveLidDiameterPx: number;
};

export function getLiveScanMessage(status: LiveScanStatus): string {
  switch (status) {
    case 'ready':
      return SCAN_GUIDE_COPY.liveReady;
    case 'card_only':
      return SCAN_GUIDE_COPY.liveCardOnly;
    case 'lid_only':
      return SCAN_GUIDE_COPY.liveLidOnly;
    case 'align':
      return SCAN_GUIDE_COPY.liveAlign;
    case 'too_far':
      return SCAN_GUIDE_COPY.liveTooFar;
    case 'too_close':
      return SCAN_GUIDE_COPY.liveTooClose;
    case 'searching':
    default:
      return SCAN_GUIDE_COPY.liveSearching;
  }
}

export function isReady(status: LiveScanStatus): boolean {
  return status === 'ready';
}
