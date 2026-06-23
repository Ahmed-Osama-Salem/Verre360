import {
  ColorConversionCodes,
  ContourApproximationModes,
  DataTypes,
  MorphShapes,
  MorphTypes,
  ObjectType,
  OpenCV,
  RetrievalModes,
  ThresholdTypes,
} from 'react-native-fast-opencv';
import type { Mat } from 'react-native-fast-opencv';
import { CARD_REFERENCE, LIVE_SCAN } from './captureCalibration';
import { CIRCLE_THRESHOLDS } from './circleThresholds';
import { isScanLogVerbose } from './scanLogger';

export type CardScale = {
  /** Long edge of the detected card in analysis-space pixels. */
  longEdgePx: number;
  /** Short edge of the detected card in analysis-space pixels. */
  shortEdgePx: number;
  /** Detected long/short aspect ratio. */
  aspect: number;
  /** Card contour area as a fraction of the full frame. */
  areaRatio: number;
  /** Millimeters per pixel derived from the long edge. */
  mmPerPixel: number;
};

type CardCandidate = CardScale & {
  /** Higher is better: closeness to a real card (rectangularity + aspect). */
  score: number;
};

const CARD_DEBUG = () => isScanLogVerbose();

function cardLog(...args: unknown[]): void {
  if (CARD_DEBUG()) {
    console.log('[cardReference]', ...args);
  }
}

function createMat(
  rows: number,
  cols: number,
  type: DataTypes = DataTypes.CV_8UC1,
): Mat {
  return OpenCV.createObject(ObjectType.Mat, rows, cols, type);
}

/**
 * Light morphological close to bridge small gaps in the card outline WITHOUT
 * merging the card into the neighbouring lid. A small fixed kernel (3 px) keeps
 * objects that are a few pixels apart separate, unlike the lid pipeline's large
 * adaptive kernel which fused the lid + card into one ~1.95-aspect blob.
 */
function morphCloseEdges(mask: Mat, rows: number, cols: number): Mat {
  const kernelSize = 5;
  const ksize = OpenCV.createObject(ObjectType.Size, kernelSize, kernelSize);
  const kernel = OpenCV.invoke(
    'getStructuringElement',
    MorphShapes.MORPH_ELLIPSE,
    ksize,
  );
  const anchor = OpenCV.createObject(
    ObjectType.Point,
    Math.floor(kernelSize / 2),
    Math.floor(kernelSize / 2),
  );
  const closed = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'morphologyEx',
    mask,
    closed,
    MorphTypes.MORPH_CLOSE,
    kernel,
    anchor,
    1,
  );
  return closed;
}

type CardDetectThresholds = {
  minAreaRatio: number;
  maxAreaRatio: number;
  minRectangularity: number;
  aspectTolerance: number;
};

function evaluateCardContour(
  contour: Mat,
  frameArea: number,
  minEdgePx: number,
  thresholds: CardDetectThresholds,
): CardCandidate | null {
  const area = OpenCV.invoke('contourArea', contour, false).value;
  const minArea = frameArea * thresholds.minAreaRatio;
  const maxArea = frameArea * thresholds.maxAreaRatio;
  const areaRatio = area / frameArea;
  if (area < minArea || area > maxArea) {
    // Only log near-miss sizes to avoid flooding with tiny noise contours.
    if (CARD_DEBUG() && area >= minArea * 0.5) {
      cardLog(
        `reject area: ratio=${areaRatio.toFixed(3)} (allowed ${
          thresholds.minAreaRatio
        }-${thresholds.maxAreaRatio})`,
      );
    }
    return null;
  }

  // Use the minimum-area rotated rectangle directly. This is robust to rounded
  // corners and small breaks in the edge (no strict 4-vertex requirement). A
  // circular lid is rejected below by rectangularity (~0.785) and aspect (~1).
  const rotatedRect = OpenCV.invoke('minAreaRect', contour);
  const { width, height } = OpenCV.toJSValue(rotatedRect);
  const longEdgePx = Math.max(width, height);
  const shortEdgePx = Math.min(width, height);
  if (shortEdgePx <= 0 || longEdgePx < minEdgePx) {
    cardLog(
      `reject size: longEdgePx=${longEdgePx.toFixed(
        1,
      )} shortEdgePx=${shortEdgePx.toFixed(1)} (minEdge ${minEdgePx.toFixed(
        0,
      )})`,
    );
    return null;
  }

  const rectArea = longEdgePx * shortEdgePx;
  const rectangularity = rectArea > 0 ? area / rectArea : 0;
  const aspect = longEdgePx / shortEdgePx;
  const aspectError = Math.abs(aspect - CARD_REFERENCE.CARD_ASPECT);

  cardLog(
    `candidate: areaRatio=${areaRatio.toFixed(
      3,
    )} longEdgePx=${longEdgePx.toFixed(1)} aspect=${aspect.toFixed(
      3,
    )} (ideal ${CARD_REFERENCE.CARD_ASPECT.toFixed(
      3,
    )}) rectangularity=${rectangularity.toFixed(3)}`,
  );

  if (rectangularity < thresholds.minRectangularity) {
    cardLog(
      `  -> reject rectangularity ${rectangularity.toFixed(3)} < ${
        thresholds.minRectangularity
      }`,
    );
    return null;
  }

  if (aspectError > thresholds.aspectTolerance) {
    cardLog(
      `  -> reject aspect error ${aspectError.toFixed(3)} > ${
        thresholds.aspectTolerance
      }`,
    );
    return null;
  }

  // Prefer clean rectangles whose aspect is closest to a real card.
  const score = rectangularity - aspectError;
  cardLog(`  -> ACCEPT card candidate score=${score.toFixed(3)}`);

  return {
    longEdgePx,
    shortEdgePx,
    aspect,
    areaRatio,
    mmPerPixel: CARD_REFERENCE.CARD_LONG_EDGE_MM / longEdgePx,
    score,
  };
}

function collectCandidates(
  mask: Mat,
  frameArea: number,
  minEdgePx: number,
  thresholds: CardDetectThresholds,
  out: CardCandidate[],
  label: string,
): void {
  const contours = OpenCV.createObject(ObjectType.MatVector);
  OpenCV.invoke(
    'findContours',
    mask,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );

  const { array } = OpenCV.toJSValue(contours);
  cardLog(`${label} mask: ${array.length} contours`);
  let accepted = 0;
  for (let i = 0; i < array.length; i++) {
    const contour = OpenCV.copyObjectFromVector(contours, i);
    const candidate = evaluateCardContour(
      contour,
      frameArea,
      minEdgePx,
      thresholds,
    );
    if (candidate != null) {
      out.push(candidate);
      accepted += 1;
    }
  }
  cardLog(`${label} mask: ${accepted} card candidate(s)`);
}

/**
 * Detects a single reference card (ISO ID-1) anywhere in the full downscaled
 * BGR frame and returns its scale. Returns null when no card-like quad is found.
 *
 * Note: does NOT call OpenCV.clearBuffers — the caller's pipeline owns buffer
 * lifecycle and clears all objects after lid analysis completes.
 */
export function detectCardScale(bgr: Mat): CardScale | null {
  const { cols, rows } = OpenCV.toJSValue(bgr);
  if (cols <= 0 || rows <= 0) {
    return null;
  }
  cardLog(`frame ${cols}x${rows} (analysis space)`);

  const gray = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('cvtColor', bgr, gray, ColorConversionCodes.COLOR_BGR2GRAY);

  return detectCardScaleFromGray(gray, cols, rows);
}

/**
 * Card detection from an already-grayscale Mat. Shared by the capture pipeline
 * (after BGR->gray) and the live preview detector (Y-plane is already gray).
 */
export function detectCardScaleFromGray(
  gray: Mat,
  cols: number,
  rows: number,
  options?: { sensitive?: boolean; live?: boolean },
): CardScale | null {
  if (cols <= 0 || rows <= 0) {
    return null;
  }
  const live = options?.live ?? false;
  const sensitive = options?.sensitive ?? true;
  const frameArea = cols * rows;
  const minEdgePx = Math.max(
    live ? 20 : CARD_REFERENCE.cardMinEdgePx,
    cols * CARD_REFERENCE.cardMinEdgeRatio,
  );
  const thresholds: CardDetectThresholds = live
    ? {
        minAreaRatio: LIVE_SCAN.cardMinAreaRatio,
        maxAreaRatio: CARD_REFERENCE.cardMaxAreaRatio,
        minRectangularity: LIVE_SCAN.cardMinRectangularity,
        aspectTolerance: CARD_REFERENCE.cardAspectTolerance + 0.04,
      }
    : {
        minAreaRatio: CARD_REFERENCE.cardMinAreaRatio,
        maxAreaRatio: CARD_REFERENCE.cardMaxAreaRatio,
        minRectangularity: CARD_REFERENCE.cardMinRectangularity,
        aspectTolerance: CARD_REFERENCE.cardAspectTolerance,
      };
  const cannyLow = live ? LIVE_SCAN.cannyLow : CIRCLE_THRESHOLDS.cannyLow;
  const cannyHigh = live ? LIVE_SCAN.cannyHigh : CIRCLE_THRESHOLDS.cannyHigh;
  const cannyLowSensitive = live
    ? LIVE_SCAN.cannyLowSensitive
    : CIRCLE_THRESHOLDS.cannyLowSensitive;
  const cannyHighSensitive = live
    ? LIVE_SCAN.cannyHighSensitive
    : CIRCLE_THRESHOLDS.cannyHighSensitive;

  const blurred = createMat(rows, cols, DataTypes.CV_8UC1);
  const blurKsize = OpenCV.createObject(
    ObjectType.Size,
    CIRCLE_THRESHOLDS.blurKernelSize,
    CIRCLE_THRESHOLDS.blurKernelSize,
  );
  OpenCV.invoke('GaussianBlur', gray, blurred, blurKsize, 0);

  const candidates: CardCandidate[] = [];

  // Strict: Canny edges (clean card on contrasting surface).
  const canny = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('Canny', blurred, canny, cannyLow, cannyHigh);
  collectCandidates(
    morphCloseEdges(canny, rows, cols),
    frameArea,
    minEdgePx,
    thresholds,
    candidates,
    live ? 'live-strict' : 'strict',
  );

  // Sensitive: Otsu silhouette OR softer Canny — critical on the Y-plane preview.
  if (sensitive) {
    const otsu = createMat(rows, cols, DataTypes.CV_8UC1);
    OpenCV.invoke(
      'threshold',
      blurred,
      otsu,
      0,
      255,
      ThresholdTypes.THRESH_BINARY | ThresholdTypes.THRESH_OTSU,
    );
    const softCanny = createMat(rows, cols, DataTypes.CV_8UC1);
    OpenCV.invoke(
      'Canny',
      blurred,
      softCanny,
      cannyLowSensitive,
      cannyHighSensitive,
    );
    const merged = createMat(rows, cols, DataTypes.CV_8UC1);
    OpenCV.invoke('bitwise_or', otsu, softCanny, merged);
    collectCandidates(
      morphCloseEdges(merged, rows, cols),
      frameArea,
      minEdgePx,
      thresholds,
      candidates,
      live ? 'live-sensitive' : 'sensitive',
    );
  }

  let best: CardCandidate | null = null;
  for (const candidate of candidates) {
    if (best == null || candidate.score > best.score) {
      best = candidate;
    }
  }

  if (best == null) {
    cardLog('NO card detected → falling back to device estimate');
  } else {
    cardLog(
      `CARD detected: longEdgePx=${best.longEdgePx.toFixed(
        1,
      )} aspect=${best.aspect.toFixed(3)} mmPerPixel=${best.mmPerPixel.toFixed(
        5,
      )}`,
    );
  }

  return best;
}

/** True when the detected card aspect implies the card/phone is tilted. */
export function isCardTilted(aspect: number): boolean {
  return (
    Math.abs(aspect - CARD_REFERENCE.CARD_ASPECT) >
    CARD_REFERENCE.cardTiltAspectTolerance
  );
}
