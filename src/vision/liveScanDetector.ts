import {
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
import { detectCardScaleFromGray } from './cardReference';
import { LIVE_SCAN } from './captureCalibration';
import { CIRCLE_THRESHOLDS } from './circleThresholds';

export type LiveDetection = {
  cardFound: boolean;
  cardLongEdgePx: number;
  lidFound: boolean;
  lidCentered: boolean;
  lidDiameterPx: number;
  /** min(width, height) of the preview frame, for size-ratio gating. */
  frameMin: number;
};

const EMPTY: LiveDetection = {
  cardFound: false,
  cardLongEdgePx: 0,
  lidFound: false,
  lidCentered: false,
  lidDiameterPx: 0,
  frameMin: 0,
};

function createGray(rows: number, cols: number): Mat {
  return OpenCV.createObject(ObjectType.Mat, rows, cols, DataTypes.CV_8UC1);
}

function morphClose(mask: Mat, rows: number, cols: number): Mat {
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
  const closed = createGray(rows, cols);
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

function buildStrictMask(blurred: Mat, rows: number, cols: number): Mat {
  const canny = createGray(rows, cols);
  OpenCV.invoke(
    'Canny',
    blurred,
    canny,
    LIVE_SCAN.cannyLow,
    LIVE_SCAN.cannyHigh,
  );
  return morphClose(canny, rows, cols);
}

function buildSensitiveMask(blurred: Mat, rows: number, cols: number): Mat {
  const otsu = createGray(rows, cols);
  OpenCV.invoke(
    'threshold',
    blurred,
    otsu,
    0,
    255,
    ThresholdTypes.THRESH_BINARY | ThresholdTypes.THRESH_OTSU,
  );
  const canny = createGray(rows, cols);
  OpenCV.invoke(
    'Canny',
    blurred,
    canny,
    LIVE_SCAN.cannyLowSensitive,
    LIVE_SCAN.cannyHighSensitive,
  );
  const merged = createGray(rows, cols);
  OpenCV.invoke('bitwise_or', otsu, canny, merged);
  return morphClose(merged, rows, cols);
}

type LidHit = { found: boolean; centered: boolean; diameterPx: number };

/** Scan a binary mask for the best circular contour in the center ROI. */
function findLidInMask(mask: Mat, roiSize: number): LidHit {
  const contours = OpenCV.createObject(ObjectType.MatVector);
  OpenCV.invoke(
    'findContours',
    mask,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );

  const roiArea = roiSize * roiSize;
  const minArea = roiArea * LIVE_SCAN.lidMinContourAreaRatio;
  const maxArea = roiArea * CIRCLE_THRESHOLDS.maxContourAreaRatio;
  const { array } = OpenCV.toJSValue(contours);

  let bestArea = 0;
  let diameterPx = 0;
  let centered = false;

  for (let i = 0; i < array.length; i++) {
    const contour = OpenCV.copyObjectFromVector(contours, i);
    const area = OpenCV.invoke('contourArea', contour, false).value;
    if (area < minArea || area > maxArea || area <= bestArea) {
      continue;
    }
    const perimeter = OpenCV.invoke('arcLength', contour, true).value;
    if (perimeter <= 0) {
      continue;
    }
    const circularity = (4 * Math.PI * area) / (perimeter * perimeter);
    if (circularity < LIVE_SCAN.lidMinCircularity) {
      continue;
    }
    const rotated = OpenCV.invoke('minAreaRect', contour);
    const { width, height } = OpenCV.toJSValue(rotated);
    const major = Math.max(width, height);
    const minor = Math.min(width, height);
    const aspect = major > 0 ? minor / major : 0;
    if (aspect < LIVE_SCAN.lidMinAspect) {
      continue;
    }

    const rect = OpenCV.invoke('boundingRect', contour);
    const rectJs = OpenCV.toJSValue(rect);
    const cx = rectJs.x + rectJs.width / 2;
    const cy = rectJs.y + rectJs.height / 2;
    const dist = Math.hypot(cx - roiSize / 2, cy - roiSize / 2);
    const maxOffset = (roiSize / 2) * LIVE_SCAN.lidMaxCenterOffsetRatio;

    bestArea = area;
    diameterPx = (width + height) / 2;
    centered = dist <= maxOffset;
  }

  return { found: bestArea > 0, centered, diameterPx };
}

/** Lightweight lid presence + centering on the gray preview ROI. */
function detectLidPresence(gray: Mat, cols: number, rows: number): LidHit {
  const roiSize = Math.round(
    Math.min(cols, rows) * CIRCLE_THRESHOLDS.roiWidthRatio,
  );
  if (roiSize <= 0) {
    return { found: false, centered: false, diameterPx: 0 };
  }
  const x = Math.round((cols - roiSize) / 2);
  const y = Math.round((rows - roiSize) / 2);
  const roiRect = OpenCV.createObject(ObjectType.Rect, x, y, roiSize, roiSize);
  const roi = createGray(roiSize, roiSize);
  OpenCV.invoke('crop', gray, roi, roiRect);

  const blurred = createGray(roiSize, roiSize);
  const blurKsize = OpenCV.createObject(
    ObjectType.Size,
    CIRCLE_THRESHOLDS.blurKernelSize,
    CIRCLE_THRESHOLDS.blurKernelSize,
  );
  OpenCV.invoke('GaussianBlur', roi, blurred, blurKsize, 0);

  let hit = findLidInMask(buildStrictMask(blurred, roiSize, roiSize), roiSize);
  if (!hit.found) {
    hit = findLidInMask(buildSensitiveMask(blurred, roiSize, roiSize), roiSize);
  }
  return hit;
}

/**
 * Runs card + lid detection on a grayscale preview buffer. All OpenCV objects
 * are released via clearBuffers before returning.
 */
export function detectLiveScan(
  bytes: Uint8Array,
  width: number,
  height: number,
): LiveDetection {
  if (width <= 0 || height <= 0 || bytes.length < width * height) {
    return EMPTY;
  }
  try {
    const gray = OpenCV.bufferToMat('uint8', height, width, 1, bytes);

    const card = detectCardScaleFromGray(gray, width, height, {
      sensitive: true,
      live: true,
    });
    const lid = detectLidPresence(gray, width, height);

    return {
      cardFound: card != null,
      cardLongEdgePx: card?.longEdgePx ?? 0,
      lidFound: lid.found,
      lidCentered: lid.centered,
      lidDiameterPx: lid.diameterPx,
      frameMin: Math.min(width, height),
    };
  } catch {
    return EMPTY;
  } finally {
    OpenCV.clearBuffers();
  }
}
