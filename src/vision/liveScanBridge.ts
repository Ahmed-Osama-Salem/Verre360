import { LIVE_SCAN } from './captureCalibration';
import type {
  CardSide,
  LiveScanDetail,
  LiveScanStatus,
} from './liveScanStatus';

export type LiveScanUiState = {
  status: LiveScanStatus;
  detail: LiveScanDetail;
};

type LiveUiSink = (state: LiveScanUiState) => void;

let uiSink: LiveUiSink | null = null;
let processingEnabled = false;
let debug = false;
let frameCount = 0;
let readyStreak = 0;
let cardHold = 0;
let lidHold = 0;
let centeredHold = 0;
let lastValidLidDiameterPx = 0;
let lastCardSide: CardSide | null = null;
let lastStatus: LiveScanStatus = 'searching';
let lastMotionDiameterPx = 0;
let motionStreak = 0;

function cardSideFromRaw(side: number): CardSide | null {
  if (side === 0) {
    return 'left';
  }
  if (side === 1) {
    return 'right';
  }
  return null;
}

export function setLiveScanSink(sink: LiveUiSink | null): void {
  uiSink = sink;
}

export function setLiveScanDebug(enabled: boolean): void {
  debug = enabled;
}

export function setLiveScanProcessingEnabled(enabled: boolean): void {
  processingEnabled = enabled;
  if (!enabled) {
    readyStreak = 0;
    cardHold = 0;
    lidHold = 0;
    centeredHold = 0;
    lastValidLidDiameterPx = 0;
    lastCardSide = null;
    lastStatus = 'searching';
    lastMotionDiameterPx = 0;
    motionStreak = 0;
  }
}

function hold(prev: number, positive: boolean): number {
  return positive ? LIVE_SCAN.detectionHoldFrames : Math.max(0, prev - 1);
}

function publishDetection(
  cardFoundRaw: boolean,
  cardLongEdgePx: number,
  cardSideRaw: number,
  lidFoundRaw: boolean,
  lidCenteredRaw: boolean,
  lidDiameterPx: number,
  frameMin: number,
  frameW: number,
  frameH: number,
): void {
  if (!processingEnabled) {
    return;
  }

  frameCount += 1;

  cardHold = hold(cardHold, cardFoundRaw);
  lidHold = hold(lidHold, lidFoundRaw);
  centeredHold = hold(centeredHold, lidFoundRaw && lidCenteredRaw);

  const cardFound = cardHold > 0;
  const lidFound = lidHold > 0;
  const lidCentered = centeredHold > 0;

  if (cardFoundRaw) {
    const side = cardSideFromRaw(cardSideRaw);
    if (side != null) {
      lastCardSide = side;
    }
  }
  if (!cardFound) {
    lastCardSide = null;
  }

  if (!lidFound) {
    lastValidLidDiameterPx = 0;
  } else if (lidDiameterPx > 0) {
    lastValidLidDiameterPx = lidDiameterPx;
  }
  const effectiveDiameter = lidFound
    ? lidDiameterPx > 0
      ? lidDiameterPx
      : lastValidLidDiameterPx
    : 0;

  const previewWidth = frameW;
  const previewHeight = frameH;
  const cardSizeRatio =
    cardFound && frameMin > 0 && cardLongEdgePx > 0
      ? cardLongEdgePx / frameMin
      : 0;

  // Steadiness: a large frame-to-frame change in lid diameter means the camera
  // is moving. Require two consecutive jumps so a single noisy read doesn't nag.
  let steady = true;
  if (lidFoundRaw && lidDiameterPx > 0) {
    if (lastMotionDiameterPx > 0) {
      const rel =
        Math.abs(lidDiameterPx - lastMotionDiameterPx) / lastMotionDiameterPx;
      motionStreak = rel > LIVE_SCAN.steadyMaxDelta ? motionStreak + 1 : 0;
    }
    lastMotionDiameterPx = lidDiameterPx;
    steady = motionStreak < 2;
  } else {
    motionStreak = 0;
    lastMotionDiameterPx = 0;
  }
  const sizeRatio = frameMin > 0 ? effectiveDiameter / frameMin : 0;
  const sizeOk =
    sizeRatio >= LIVE_SCAN.lidMinSizeRatio &&
    sizeRatio <= LIVE_SCAN.lidMaxSizeRatio;

  // Ready = card + lid + distance (same inputs capture needs). Centering is UI
  // feedback only — colored lids often fail strict radial centering on Y-plane.
  const candidateReady = cardFound && lidFound && sizeOk;
  readyStreak = candidateReady ? readyStreak + 1 : 0;

  let status: LiveScanStatus;
  if (!cardFound && !lidFound) {
    status = 'searching';
  } else if (cardFound && !lidFound) {
    status = 'card_only';
  } else if (!cardFound && lidFound) {
    if (sizeRatio > 0 && sizeRatio < LIVE_SCAN.lidMinSizeRatio) {
      status = 'too_far';
    } else if (sizeRatio > LIVE_SCAN.lidMaxSizeRatio) {
      status = 'too_close';
    } else {
      status = 'lid_only';
    }
  } else if (sizeRatio > 0 && sizeRatio < LIVE_SCAN.lidMinSizeRatio) {
    status = 'too_far';
  } else if (sizeRatio > LIVE_SCAN.lidMaxSizeRatio) {
    status = 'too_close';
  } else if (candidateReady && readyStreak >= LIVE_SCAN.readyFrameStreak) {
    status = 'ready';
  } else {
    status = 'align';
  }

  if (debug) {
    console.log(
      `[liveScan] #${frameCount} ${frameW}x${frameH} card=${cardFoundRaw}(${cardLongEdgePx.toFixed(
        0,
      )}px) lid=${lidFoundRaw} centered=${lidCenteredRaw} dia=${lidDiameterPx.toFixed(
        0,
      )} sizeRatio=${sizeRatio.toFixed(2)} -> ${status}`,
    );
  }

  lastStatus = status;
  uiSink?.({
    status,
    detail: {
      cardFound,
      lidFound,
      lidCentered,
      cardSide: cardFound ? lastCardSide : null,
      steady,
      previewWidth,
      previewHeight,
      cardLongEdgePx: cardFound ? cardLongEdgePx : 0,
      cardSizeRatio,
      effectiveLidDiameterPx: lidFound ? effectiveDiameter : 0,
    },
  });
}

/**
 * Receives primitive detection results from the frame worklet (heuristics run
 * on the Y-plane in-worklet; no OpenCV on JS).
 */
export function applyLiveDetection(
  cardFound: boolean,
  cardLongEdgePx: number,
  cardSide: number,
  lidFound: boolean,
  lidCentered: boolean,
  lidDiameterPx: number,
  frameMin: number,
  frameW: number,
  frameH: number,
): void {
  publishDetection(
    cardFound,
    cardLongEdgePx,
    cardSide,
    lidFound,
    lidCentered,
    lidDiameterPx,
    frameMin,
    frameW,
    frameH,
  );
}

export function getLastLiveStatus(): LiveScanStatus {
  return lastStatus;
}
