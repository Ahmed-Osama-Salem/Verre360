import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';
import type { Frame } from 'react-native-vision-camera';
import { SCAN_PERF } from './scanPerfProfile';
import { runLiveHeuristics } from './liveScanHeuristics';
import { applyLiveDetection } from './liveScanBridge';

const lastProcessedAtMs = createSynchronizable(0);
const photoCaptureInProgress = createSynchronizable(false);

/** Pause live frame work while a still photo is being captured/analyzed. */
export function setPhotoCaptureInProgress(active: boolean): void {
  photoCaptureInProgress.setBlocking(active);
}

/**
 * Copies and subsamples the grayscale Y-plane into a small packed buffer, runs
 * fast luminance heuristics in the worklet, and ships only primitive detection
 * results to JS (no OpenCV, no large buffer transfer).
 */
function extractGrayBuffer(frame: Frame): {
  bytes: Uint8Array;
  width: number;
  height: number;
} | null {
  'worklet';

  if (!frame.isPlanar) {
    return null;
  }
  const planes = frame.getPlanes();
  if (planes.length < 1) {
    return null;
  }
  const yPlane = planes[0];
  const width = yPlane.width;
  const height = yPlane.height;
  const bytesPerRow = yPlane.bytesPerRow;
  if (width <= 0 || height <= 0) {
    return null;
  }

  const src = new Uint8Array(yPlane.getPixelBuffer());

  const stride = Math.max(
    1,
    Math.ceil(Math.max(width, height) / SCAN_PERF.liveMaxProcessDim),
  );
  const outW = Math.floor(width / stride);
  const outH = Math.floor(height / stride);
  if (outW <= 0 || outH <= 0) {
    return null;
  }

  const packed = new Uint8Array(outW * outH);
  let dst = 0;
  for (let oy = 0; oy < outH; oy++) {
    const srcRowStart = oy * stride * bytesPerRow;
    for (let ox = 0; ox < outW; ox++) {
      packed[dst++] = src[srcRowStart + ox * stride];
    }
  }

  return { bytes: packed, width: outW, height: outH };
}

export function liveScanOnFrame(frame: Frame): void {
  'worklet';

  try {
    if (!frame.isValid || photoCaptureInProgress.getBlocking()) {
      return;
    }

    const nowMs = Date.now();
    const lastMs = lastProcessedAtMs.getBlocking();
    if (nowMs - lastMs < SCAN_PERF.liveFrameIntervalMs) {
      return;
    }
    lastProcessedAtMs.setBlocking(nowMs);

    const gray = extractGrayBuffer(frame);
    if (gray == null) {
      return;
    }

    const result = runLiveHeuristics(gray.bytes, gray.width, gray.height);
    // Ship only primitives — proven reliable across the worklet→JS boundary.
    scheduleOnRN(
      applyLiveDetection,
      result.cardFound,
      result.cardLongEdgePx,
      result.cardSide,
      result.lidFound,
      result.lidCentered,
      result.lidDiameterPx,
      result.frameMin,
      gray.width,
      gray.height,
    );
  } finally {
    frame.dispose();
  }
}
