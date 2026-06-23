import {
  ColorConversionCodes,
  ContourApproximationModes,
  DataTypes,
  InterpolationFlags,
  MorphShapes,
  MorphTypes,
  ObjectType,
  OpenCV,
  RetrievalModes,
  RotateFlags,
  ThresholdTypes,
} from 'react-native-fast-opencv';
import type { Mat } from 'react-native-fast-opencv';
import type { Photo } from 'react-native-vision-camera';
import type { Image } from 'react-native-nitro-image';
import { arrayBufferToBase64 } from './arrayBufferToBase64';
import {
  CAPTURE_CALIBRATION,
  LID_MEASUREMENT_CORRECTION,
} from './captureCalibration';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { detectCardScale, isCardTilted } from './cardReference';
import type { CardScale } from './cardReference';
import { CIRCLE_THRESHOLDS } from './circleThresholds';
import { isHeicBytes, isJpegBytes } from './imageBytes';
import { readImageAsBase64 } from './readImageAsBase64';
import {
  isScanLogVerbose,
  logLidDiagnostics,
  logScanDetails,
  logScanSummary,
  setScanLogVerbose,
} from './scanLogger';
import {
  buildScanContourDebug,
  getDisplayDimensions,
  type PhotoOrientation,
  type RoiContourMetrics,
  type ScanContourDebug,
} from './scanContourDebug';
import { logAnalysisPath, logOverlayBuilt, logRawPixelBuffer } from './scanOverlayDiagnostics';

export type { PhotoOrientation, ScanContourDebug } from './scanContourDebug';

type PipelineDebugContext = {
  orientation: PhotoOrientation;
  captureOrientation?: PhotoOrientation;
};

function rotateFlagForCaptureOrientation(
  orientation: PhotoOrientation,
): RotateFlags | null {
  switch (orientation) {
    case 'right':
      return RotateFlags.ROTATE_90_CLOCKWISE;
    case 'left':
      return RotateFlags.ROTATE_90_COUNTERCLOCKWISE;
    case 'down':
      return RotateFlags.ROTATE_180;
    case 'up':
    default:
      return null;
  }
}

/** Rotate sensor-layout mat to match toImageAsync() / saved JPEG pixel grid. */
function rotateMatToDisplayGrid(
  bgr: Mat,
  orientation: PhotoOrientation,
): Mat {
  const flag = rotateFlagForCaptureOrientation(orientation);
  if (flag == null) {
    return bgr;
  }
  const meta = OpenCV.toJSValue(bgr);
  const dst = createMat(meta.cols, meta.rows, meta.type);
  OpenCV.invoke('rotate', bgr, dst, flag);
  return dst;
}

function isSensorBufferLayout(
  rawWidth: number,
  rawHeight: number,
  imageWidth: number,
  imageHeight: number,
): boolean {
  return rawWidth === imageHeight && rawHeight === imageWidth;
}

type RawPixelData = {
  buffer: ArrayBuffer;
  width: number;
  height: number;
  pixelFormat: string;
};

export type ScaleSource = 'card' | 'device' | 'none';

export type CircleScanResult = {
  isCircular: boolean;
  circularity: number;
  aspectRatio: number;
  confidence: number;
  diameterPx?: number;
  diameterMm?: number;
  /** Card/device measurement before the empirical parallax correction. */
  rawDiameterMm?: number;
  measurementConfidence?: number;
  distanceWarning?: string;
  failureReason?: string;
  scaleSource?: ScaleSource;
  mmPerPixelUsed?: number;
  cardLongEdgePx?: number;
  cardAspect?: number;
  tiltWarning?: string;
  /** Lid contour overlay on the captured photo — shown after a successful scan. */
  scanOverlay?: ScanContourDebug;
  /** @deprecated Use scanOverlay — kept for in-flight navigation params. */
  contourDebug?: ScanContourDebug;
};

function computeConfidence(circularity: number, aspectRatio: number): number {
  const cScore = Math.min(1, circularity / CIRCLE_THRESHOLDS.minCircularity);
  const aScore = Math.min(1, aspectRatio / CIRCLE_THRESHOLDS.minAspectRatio);
  return Math.round(((cScore + aScore) / 2) * 100);
}

function createMat(
  rows: number,
  cols: number,
  type: DataTypes = DataTypes.CV_8UC3,
): Mat {
  return OpenCV.createObject(ObjectType.Mat, rows, cols, type);
}

function decodeFailureResult(): CircleScanResult {
  return {
    isCircular: false,
    circularity: 0,
    aspectRatio: 0,
    confidence: 0,
    failureReason: 'Could not decode the captured image. Please try again.',
  };
}

function runPipelineFromBgr(
  bgr: Mat,
  debugContext?: PipelineDebugContext,
): CircleScanResult {
  const orig = OpenCV.toJSValue(bgr);
  if (orig.cols <= 0 || orig.rows <= 0) {
    OpenCV.clearBuffers();
    return decodeFailureResult();
  }
  const scaled = downscaleIfNeeded(bgr);
  const scaledMeta = OpenCV.toJSValue(scaled);
  const roiSize = Math.round(
    Math.min(scaledMeta.cols, scaledMeta.rows) *
      CIRCLE_THRESHOLDS.roiWidthRatio,
  );
  const cropX = Math.round((scaledMeta.cols - roiSize) / 2);
  const cropY = Math.round((scaledMeta.rows - roiSize) / 2);

  let cardScale: CardScale | null = null;
  try {
    cardScale = detectCardScale(scaled);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isScanLogVerbose()) {
      console.log(
        '[circleAnalyzer] card detection threw, using fallback:',
        message,
      );
    }
    cardScale = null;
  }
  const { cropped, roiArea } = cropCenterRoi(scaled);
  const { result, analysis } = analyzeMat(cropped, roiArea, cardScale);

  if (analysis != null && analysis.chosen != null && result.isCircular) {
    const overlay = buildScanContourDebug({
      imageWidth: orig.cols,
      imageHeight: orig.rows,
      scaledWidth: scaledMeta.cols,
      scaledHeight: scaledMeta.rows,
      cropX,
      cropY,
      roiSize,
      chosen: analysis.chosen,
      runnerUp:
        __DEV__ || isScanLogVerbose() ? analysis.runnerUp : null,
      rejected:
        __DEV__ || isScanLogVerbose() ? analysis.rejected : null,
      maskUsed: analysis.maskUsed,
      rawDiameterMm: result.rawDiameterMm,
      correctedDiameterMm: result.diameterMm,
      orientation: debugContext?.orientation ?? 'up',
      captureOrientation: debugContext?.captureOrientation,
    });
    result.scanOverlay = overlay;
    if (__DEV__ || isScanLogVerbose()) {
      result.contourDebug = overlay;
    }
    if (__DEV__) {
      logOverlayBuilt(overlay);
    }
  }

  logScanSummary(result);
  logScanDetails(result);
  return result;
}

function matFromRawPixels(raw: RawPixelData): Mat {
  const { width, height, buffer } = raw;
  const format = raw.pixelFormat.toLowerCase();
  // Copy bytes so native OpenCV memcpy is not tied to a transient Nitro buffer.
  const bytes = new Uint8Array(buffer);

  if (format === 'bgr') {
    return OpenCV.bufferToMat('uint8', height, width, 3, bytes);
  }

  if (format === 'rgb') {
    const rgb = OpenCV.bufferToMat('uint8', height, width, 3, bytes);
    const bgr = createMat(height, width);
    OpenCV.invoke('cvtColor', rgb, bgr, ColorConversionCodes.COLOR_RGB2BGR);
    return bgr;
  }

  const channels: 3 | 4 = format === 'rgb' || format === 'bgr' ? 3 : 4;
  const src = OpenCV.bufferToMat('uint8', height, width, channels, bytes);
  const bgr = createMat(height, width);

  if (format === 'bgra') {
    OpenCV.invoke('cvtColor', src, bgr, ColorConversionCodes.COLOR_BGRA2BGR);
  } else if (format === 'rgba') {
    OpenCV.invoke('cvtColor', src, bgr, ColorConversionCodes.COLOR_RGBA2BGR);
  } else {
    OpenCV.invoke('cvtColor', src, bgr, ColorConversionCodes.COLOR_BGRA2BGR);
  }

  return bgr;
}

function downscaleIfNeeded(src: Mat) {
  const meta = OpenCV.toJSValue(src);
  const maxDim = Math.max(meta.cols, meta.rows);

  if (maxDim <= CIRCLE_THRESHOLDS.maxAnalysisDimension) {
    return src;
  }

  const scale = CIRCLE_THRESHOLDS.maxAnalysisDimension / maxDim;
  const newCols = Math.round(meta.cols * scale);
  const newRows = Math.round(meta.rows * scale);
  const dsize = OpenCV.createObject(ObjectType.Size, newCols, newRows);
  const dst = createMat(newRows, newCols, meta.type);
  OpenCV.invoke('resize', src, dst, dsize, 0, 0, InterpolationFlags.INTER_AREA);
  return dst;
}

function cropCenterRoi(src: Mat) {
  const { cols, rows, type } = OpenCV.toJSValue(src);
  const roiSize = Math.round(
    Math.min(cols, rows) * CIRCLE_THRESHOLDS.roiWidthRatio,
  );
  const x = Math.round((cols - roiSize) / 2);
  const y = Math.round((rows - roiSize) / 2);
  const roi = OpenCV.createObject(ObjectType.Rect, x, y, roiSize, roiSize);
  const dst = createMat(roiSize, roiSize, type);
  OpenCV.invoke('crop', src, dst, roi);
  return { cropped: dst, roiArea: roiSize * roiSize };
}

type ContourMetrics = RoiContourMetrics;

type ContourAnalysis = {
  chosen: ContourMetrics | null;
  runnerUp: ContourMetrics | null;
  rejected: {
    centerX: number;
    centerY: number;
    diameterPx: number;
    circularity: number;
    rejectReason: string;
  } | null;
  maskUsed: 'strict' | 'sensitive';
};

function morphClose(mask: Mat, rows: number, cols: number): Mat {
  const kernelSize = (Math.max(5, Math.round(Math.min(rows, cols) * 0.02)) |
    1) as number;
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
    CIRCLE_THRESHOLDS.morphCloseIterations,
  );
  return closed;
}

/** Strict: Canny edges only — reduces false accepts on random scenes. */
function buildStrictMask(blurred: Mat, rows: number, cols: number): Mat {
  const canny = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'Canny',
    blurred,
    canny,
    CIRCLE_THRESHOLDS.cannyLow,
    CIRCLE_THRESHOLDS.cannyHigh,
  );
  return morphClose(canny, rows, cols);
}

/** Sensitive: Otsu silhouette + soft Canny — for low-contrast wood lids. */
function buildSensitiveMask(blurred: Mat, rows: number, cols: number): Mat {
  const otsu = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'threshold',
    blurred,
    otsu,
    0,
    255,
    ThresholdTypes.THRESH_BINARY | ThresholdTypes.THRESH_OTSU,
  );

  const canny = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'Canny',
    blurred,
    canny,
    CIRCLE_THRESHOLDS.cannyLowSensitive,
    CIRCLE_THRESHOLDS.cannyHighSensitive,
  );

  const merged = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('bitwise_or', otsu, canny, merged);
  return morphClose(merged, rows, cols);
}

function evaluateContour(
  contour: Mat,
  roiArea: number,
  cols: number,
  rows: number,
): ContourMetrics | null {
  const area = OpenCV.invoke('contourArea', contour, false).value;
  const minArea = roiArea * CIRCLE_THRESHOLDS.minContourAreaRatio;
  const maxArea = roiArea * CIRCLE_THRESHOLDS.maxContourAreaRatio;

  if (area < minArea || area > maxArea) {
    return null;
  }

  const perimeter = OpenCV.invoke('arcLength', contour, true).value;
  if (perimeter <= 0) {
    return null;
  }

  const circularity = (4 * Math.PI * area) / (perimeter * perimeter);
  if (circularity < CIRCLE_THRESHOLDS.minCircularity) {
    return null;
  }

  const rotatedRect = OpenCV.invoke('minAreaRect', contour);
  const {
    width,
    height,
    centerX: rectCenterX,
    centerY: rectCenterY,
  } = OpenCV.toJSValue(rotatedRect);
  const major = Math.max(width, height);
  const minor = Math.min(width, height);
  const aspectRatio = major > 0 ? minor / major : 0;
  if (aspectRatio < CIRCLE_THRESHOLDS.minAspectRatio) {
    return null;
  }

  const hull = createMat(1, 1, DataTypes.CV_8UC1);
  OpenCV.invoke('convexHull', contour, hull);
  const hullArea = OpenCV.invoke('contourArea', hull, false).value;
  const solidity = hullArea > 0 ? area / hullArea : 0;
  if (solidity < CIRCLE_THRESHOLDS.minSolidity) {
    return null;
  }

  const approx = OpenCV.createObject(ObjectType.PointVector);
  OpenCV.invoke('approxPolyDP', contour, approx, 0.02 * perimeter, true);
  const approxPoints = OpenCV.toJSValue(approx);
  if (approxPoints.array.length < CIRCLE_THRESHOLDS.minApproxVertices) {
    return null;
  }

  const rect = OpenCV.invoke('boundingRect', contour);
  const rectJs = OpenCV.toJSValue(rect);
  const roiCenterX = cols / 2;
  const roiCenterY = rows / 2;
  const contourCenterX = rectJs.x + rectJs.width / 2;
  const contourCenterY = rectJs.y + rectJs.height / 2;
  const maxCenterDist =
    Math.min(cols, rows) * 0.5 * CIRCLE_THRESHOLDS.maxCenterOffsetRatio;
  const distFromCenter = Math.hypot(
    contourCenterX - roiCenterX,
    contourCenterY - roiCenterY,
  );
  if (distFromCenter > maxCenterDist) {
    return null;
  }

  const centerWeight = 1 - distFromCenter / (maxCenterDist + 1);
  const score = circularity * aspectRatio * solidity * centerWeight;
  const diameterPx = (width + height) / 2;

  return {
    circularity,
    aspectRatio,
    diameterPx,
    score,
    // minAreaRect center matches diameterPx — boundingRect center skews debug overlay.
    centerX: rectCenterX,
    centerY: rectCenterY,
    minRectX: rectCenterX - width / 2,
    minRectY: rectCenterY - height / 2,
    minRectW: width,
    minRectH: height,
  };
}

function buildSuccessResult(
  best: ContourMetrics,
  cols: number,
  rows: number,
  cardScale: CardScale | null,
): CircleScanResult {
  const diameterPx = Math.round(best.diameterPx * 10) / 10;
  const scaleSource: ScaleSource = cardScale != null ? 'card' : 'device';
  const mmPerPixel =
    cardScale != null
      ? cardScale.mmPerPixel
      : CAPTURE_CALIBRATION.defaultMmPerPixel;
  const rawMm = mmPerPixel > 0 ? diameterPx * mmPerPixel : undefined;
  // Empirical parallax correction — calibrated from card-based samples, so only
  // applied to card-calibrated readings (the device fallback has its own error).
  const correctedMm =
    rawMm != null && LID_MEASUREMENT_CORRECTION.enabled && cardScale != null
      ? LID_MEASUREMENT_CORRECTION.slope * rawMm +
        LID_MEASUREMENT_CORRECTION.intercept
      : rawMm;
  const rawDiameterMm = rawMm != null ? Math.round(rawMm * 10) / 10 : undefined;
  const diameterMm =
    correctedMm != null ? Math.round(correctedMm * 10) / 10 : undefined;

  if (rawMm != null && isScanLogVerbose()) {
    console.log(
      `[scan] calibration raw=${rawMm.toFixed(1)}mm diameterPx=${diameterPx.toFixed(1)} corrected=${diameterMm?.toFixed(1) ?? '—'}mm`,
    );
  }

  const tiltWarning =
    cardScale != null && isCardTilted(cardScale.aspect)
      ? 'Reference card looks tilted — lay it flat next to the lid for best accuracy.'
      : undefined;

  const fillRatio = diameterPx / Math.min(cols, rows);
  // With a reference card the scale is absolute, so distance no longer matters.
  let distanceWarning: string | undefined;
  if (
    cardScale == null &&
    (fillRatio < CAPTURE_CALIBRATION.expectedFillRatioMin ||
      fillRatio > CAPTURE_CALIBRATION.expectedFillRatioMax)
  ) {
    distanceWarning = SCAN_GUIDE_COPY.analyzerNoCard(
      CAPTURE_CALIBRATION.targetDistanceCm,
    );
  }

  const shapeConfidence = computeConfidence(best.circularity, best.aspectRatio);
  // A reference card gives an absolute scale, so fill ratio (a distance proxy)
  // should not drag confidence down. Without a card, keep the fill-based blend.
  const fillScore = Math.min(
    1,
    Math.min(
      fillRatio / CAPTURE_CALIBRATION.expectedFillRatioMin,
      CAPTURE_CALIBRATION.expectedFillRatioMax / fillRatio,
    ),
  );
  const measurementConfidence =
    cardScale != null
      ? shapeConfidence
      : Math.round(shapeConfidence * 0.75 + fillScore * 100 * 0.25);

  return {
    isCircular: true,
    circularity: Math.round(best.circularity * 1000) / 1000,
    aspectRatio: Math.round(best.aspectRatio * 1000) / 1000,
    confidence: shapeConfidence,
    diameterPx,
    diameterMm,
    rawDiameterMm,
    measurementConfidence,
    distanceWarning,
    scaleSource,
    mmPerPixelUsed: Math.round(mmPerPixel * 100000) / 100000,
    cardLongEdgePx:
      cardScale != null
        ? Math.round(cardScale.longEdgePx * 10) / 10
        : undefined,
    cardAspect:
      cardScale != null
        ? Math.round(cardScale.aspect * 1000) / 1000
        : undefined,
    tiltWarning,
  };
}

type LidRejectSample = {
  circularity: number;
  aspectRatio: number;
  diameterPx: number;
  centerOffsetRatio: number;
  rejectReason: string;
  centerX: number;
  centerY: number;
};

function lidRejectReason(
  contour: Mat,
  roiArea: number,
  cols: number,
  rows: number,
): LidRejectSample | null {
  const area = OpenCV.invoke('contourArea', contour, false).value;
  const minArea = roiArea * CIRCLE_THRESHOLDS.minContourAreaRatio;
  const maxArea = roiArea * CIRCLE_THRESHOLDS.maxContourAreaRatio;
  if (area < minArea) {
    return null;
  }

  const perimeter = OpenCV.invoke('arcLength', contour, true).value;
  if (perimeter <= 0) {
    return null;
  }

  const circularity = (4 * Math.PI * area) / (perimeter * perimeter);
  const rotatedRect = OpenCV.invoke('minAreaRect', contour);
  const { width, height } = OpenCV.toJSValue(rotatedRect);
  const major = Math.max(width, height);
  const minor = Math.min(width, height);
  const aspectRatio = major > 0 ? minor / major : 0;
  const diameterPx = (width + height) / 2;

  const rect = OpenCV.invoke('boundingRect', contour);
  const rectJs = OpenCV.toJSValue(rect);
  const centerX = cols / 2;
  const centerY = rows / 2;
  const contourCenterX = rectJs.x + rectJs.width / 2;
  const contourCenterY = rectJs.y + rectJs.height / 2;
  const maxCenterDist =
    Math.min(cols, rows) * 0.5 * CIRCLE_THRESHOLDS.maxCenterOffsetRatio;
  const distFromCenter = Math.hypot(
    contourCenterX - centerX,
    contourCenterY - centerY,
  );
  const centerOffsetRatio = distFromCenter / (maxCenterDist + 1);

  let rejectReason = 'unknown';
  if (area > maxArea) {
    rejectReason = 'contour too large (table edge or merged blob)';
  } else if (circularity < CIRCLE_THRESHOLDS.minCircularity) {
    rejectReason = 'not circular enough (glare, broken edge, or texture)';
  } else if (aspectRatio < CIRCLE_THRESHOLDS.minAspectRatio) {
    rejectReason = 'not round enough (ellipse or rectangle)';
  } else if (distFromCenter > maxCenterDist) {
    rejectReason = 'lid off-center — move lid into the guide frame';
  } else {
    const hull = createMat(1, 1, DataTypes.CV_8UC1);
    OpenCV.invoke('convexHull', contour, hull);
    const hullArea = OpenCV.invoke('contourArea', hull, false).value;
    const solidity = hullArea > 0 ? area / hullArea : 0;
    if (solidity < CIRCLE_THRESHOLDS.minSolidity) {
      rejectReason = 'jagged outline (texture or partial edge)';
    } else {
      const approx = OpenCV.createObject(ObjectType.PointVector);
      OpenCV.invoke('approxPolyDP', contour, approx, 0.02 * perimeter, true);
      const approxPoints = OpenCV.toJSValue(approx);
      if (approxPoints.array.length < CIRCLE_THRESHOLDS.minApproxVertices) {
        rejectReason = 'edge too irregular (glare or busy background)';
      } else {
        return null;
      }
    }
  }

  return {
    circularity,
    aspectRatio,
    diameterPx,
    centerOffsetRatio,
    rejectReason,
    centerX: contourCenterX,
    centerY: contourCenterY,
  };
}

function countContours(mask: Mat): number {
  const contours = OpenCV.createObject(ObjectType.MatVector);
  OpenCV.invoke(
    'findContours',
    mask,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );
  return OpenCV.toJSValue(contours).array.length;
}

function findNearestLidReject(
  mask: Mat,
  roiArea: number,
  cols: number,
  rows: number,
): LidRejectSample | null {
  const contours = OpenCV.createObject(ObjectType.MatVector);
  OpenCV.invoke(
    'findContours',
    mask,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );
  const { array } = OpenCV.toJSValue(contours);
  let best: LidRejectSample | null = null;
  let bestArea = 0;
  for (let i = 0; i < array.length; i++) {
    const contour = OpenCV.copyObjectFromVector(contours, i);
    const area = OpenCV.invoke('contourArea', contour, false).value;
    if (area <= bestArea) {
      continue;
    }
    const sample = lidRejectReason(contour, roiArea, cols, rows);
    if (sample != null) {
      bestArea = area;
      best = sample;
    }
  }
  return best;
}

function findBestContour(
  mask: Mat,
  roiArea: number,
  cols: number,
  rows: number,
): { best: ContourMetrics | null; runnerUp: ContourMetrics | null } {
  const contours = OpenCV.createObject(ObjectType.MatVector);
  OpenCV.invoke(
    'findContours',
    mask,
    contours,
    RetrievalModes.RETR_EXTERNAL,
    ContourApproximationModes.CHAIN_APPROX_SIMPLE,
  );

  const { array } = OpenCV.toJSValue(contours);
  let best: ContourMetrics | null = null;
  let runnerUp: ContourMetrics | null = null;

  for (let i = 0; i < array.length; i++) {
    const contour = OpenCV.copyObjectFromVector(contours, i);
    const metrics = evaluateContour(contour, roiArea, cols, rows);
    if (metrics == null) {
      continue;
    }
    if (best == null || metrics.score > best.score) {
      runnerUp = best;
      best = metrics;
    } else if (runnerUp == null || metrics.score > runnerUp.score) {
      runnerUp = metrics;
    }
  }

  return { best, runnerUp };
}

function analyzeMat(
  bgr: Mat,
  roiArea: number,
  cardScale: CardScale | null,
): { result: CircleScanResult; analysis: ContourAnalysis | null } {
  const { cols, rows } = OpenCV.toJSValue(bgr);
  const gray = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('cvtColor', bgr, gray, ColorConversionCodes.COLOR_BGR2GRAY);

  const blurred = createMat(rows, cols, DataTypes.CV_8UC1);
  const blurKsize = OpenCV.createObject(
    ObjectType.Size,
    CIRCLE_THRESHOLDS.blurKernelSize,
    CIRCLE_THRESHOLDS.blurKernelSize,
  );
  OpenCV.invoke('GaussianBlur', gray, blurred, blurKsize, 0);

  const strictMask = buildStrictMask(blurred, rows, cols);
  const strictContourCount = countContours(strictMask);
  let { best, runnerUp } = findBestContour(strictMask, roiArea, cols, rows);
  let maskUsed: ContourAnalysis['maskUsed'] = 'strict';

  let sensitiveMask: Mat | null = null;
  let sensitiveContourCount = 0;
  if (best == null) {
    sensitiveMask = buildSensitiveMask(blurred, rows, cols);
    sensitiveContourCount = countContours(sensitiveMask);
    const sensitive = findBestContour(sensitiveMask, roiArea, cols, rows);
    best = sensitive.best;
    runnerUp = sensitive.runnerUp;
    maskUsed = 'sensitive';
  }

  let rejected: ContourAnalysis['rejected'] = null;
  if (best == null) {
    const rejectMask = sensitiveMask ?? strictMask;
    const bestRejected = findNearestLidReject(rejectMask, roiArea, cols, rows);
    if (bestRejected != null) {
      rejected = {
        centerX: bestRejected.centerX,
        centerY: bestRejected.centerY,
        diameterPx: bestRejected.diameterPx,
        circularity: bestRejected.circularity,
        rejectReason: bestRejected.rejectReason,
      };
    }
    logLidDiagnostics({
      strictContours: strictContourCount,
      sensitiveContours: sensitiveContourCount,
      bestRejected: bestRejected ?? undefined,
    });
  }

  OpenCV.clearBuffers();

  const analysis: ContourAnalysis | null =
    best != null || rejected != null
      ? {
          chosen: best,
          runnerUp,
          rejected,
          maskUsed,
        }
      : null;

  if (best == null) {
    return {
      result: {
        isCircular: false,
        circularity: 0,
        aspectRatio: 0,
        confidence: 0,
        failureReason: 'No suitable contour found. Center the lid in the guide.',
        scaleSource: cardScale != null ? 'card' : 'none',
      },
      analysis,
    };
  }

  return {
    result: buildSuccessResult(best, cols, rows, cardScale),
    analysis,
  };
}

function analyzeCircleFromBase64(
  base64: string,
  debugContext?: PipelineDebugContext,
): CircleScanResult {
  try {
    const src = OpenCV.base64ToMat(base64);
    let meta: { cols: number; rows: number };

    try {
      meta = OpenCV.toJSValue(src);
    } catch {
      OpenCV.clearBuffers();
      return decodeFailureResult();
    }

    if (meta.cols <= 0 || meta.rows <= 0) {
      OpenCV.clearBuffers();
      return decodeFailureResult();
    }

    return runPipelineFromBgr(src, debugContext);
  } catch (error) {
    OpenCV.clearBuffers();
    throw error;
  }
}

function analyzeCircleFromRawPixels(
  raw: RawPixelData,
  debugContext?: PipelineDebugContext,
): CircleScanResult {
  try {
    const bgr = matFromRawPixels(raw);
    return runPipelineFromBgr(bgr, debugContext);
  } catch (error) {
    OpenCV.clearBuffers();
    throw error;
  }
}

/** JPEG bytes from Photo.getFileDataAsync() when containerFormat is jpeg. */
export function analyzeCircleFromJpegBytes(
  jpegBytes: ArrayBuffer,
  debugContext?: PipelineDebugContext,
): CircleScanResult {
  try {
    if (jpegBytes.byteLength === 0) {
      return {
        isCircular: false,
        circularity: 0,
        aspectRatio: 0,
        confidence: 0,
        failureReason: 'Captured image is empty.',
      };
    }

    if (!isJpegBytes(jpegBytes)) {
      if (isHeicBytes(jpegBytes)) {
        return {
          isCircular: false,
          circularity: 0,
          aspectRatio: 0,
          confidence: 0,
          failureReason:
            'Photo is HEIC format. Rebuild the app after the latest update (JPEG capture).',
        };
      }
      return decodeFailureResult();
    }

    const base64 = arrayBufferToBase64(jpegBytes);
    return analyzeCircleFromBase64(base64, debugContext);
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}

function analyzeJpegBytesOnDisplayGrid(
  jpegBytes: ArrayBuffer,
  orientation: PhotoOrientation,
  displayWidth: number,
  displayHeight: number,
  debugContext: PipelineDebugContext,
): CircleScanResult {
  if (jpegBytes.byteLength === 0) {
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: 'Captured image is empty.',
    };
  }

  if (!isJpegBytes(jpegBytes)) {
    return decodeFailureResult();
  }

  try {
    const base64 = arrayBufferToBase64(jpegBytes);
    const src = OpenCV.base64ToMat(base64);
    let meta: { cols: number; rows: number };

    try {
      meta = OpenCV.toJSValue(src);
    } catch {
      OpenCV.clearBuffers();
      return decodeFailureResult();
    }

    if (meta.cols <= 0 || meta.rows <= 0) {
      OpenCV.clearBuffers();
      return decodeFailureResult();
    }

    let bgr = src;
    if (isSensorBufferLayout(meta.cols, meta.rows, displayWidth, displayHeight)) {
      bgr = rotateMatToDisplayGrid(src, orientation);
    }

    return runPipelineFromBgr(bgr, debugContext);
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}

/**
 * Analyze a captured photo using in-memory JPEG bytes (stable on device/release builds).
 * Rotates sensor-layout pixels to the display grid before detection.
 */
export async function analyzeCircleFromCapturedPhoto(
  photo: Photo,
  options?: { verbose?: boolean },
): Promise<CircleScanResult> {
  setScanLogVerbose(options?.verbose === true);
  const display = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );
  const debugContext: PipelineDebugContext = {
    orientation: 'up',
    captureOrientation: photo.orientation,
  };

  try {
    const fileBytes = await photo.getFileDataAsync();
    if (isJpegBytes(fileBytes) || photo.containerFormat === 'jpeg') {
      if (__DEV__) {
        logAnalysisPath('jpeg-bytes');
      }
      const jpegResult = analyzeJpegBytesOnDisplayGrid(
        fileBytes,
        photo.orientation,
        display.width,
        display.height,
        debugContext,
      );
      if (!jpegResult.failureReason?.includes('Could not decode')) {
        return jpegResult;
      }
    }

    return decodeFailureResult();
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}

/**
 * Analyze pixels from photo.toImageAsync().
 * When the raw buffer is sensor layout, rotate the mat to the display grid before detection.
 */
export async function analyzeCircleFromOrientedImage(
  image: Image,
  capture: Pick<Photo, 'orientation' | 'width' | 'height'>,
  options?: { verbose?: boolean },
): Promise<CircleScanResult> {
  setScanLogVerbose(options?.verbose === true);
  if (__DEV__) {
    logAnalysisPath('oriented-raw');
  }
  try {
    const raw = await image.toRawPixelDataAsync();
    const sensorBuffer = isSensorBufferLayout(
      raw.width,
      raw.height,
      image.width,
      image.height,
    );
    if (__DEV__) {
      logRawPixelBuffer(
        raw.width,
        raw.height,
        image.width,
        image.height,
        sensorBuffer ? 'rotate-to-display' : 'display-aligned',
        capture.orientation,
      );
    }

    let bgr = matFromRawPixels(raw);
    if (sensorBuffer) {
      bgr = rotateMatToDisplayGrid(bgr, capture.orientation);
    }

    return runPipelineFromBgr(bgr, {
      orientation: 'up',
      captureOrientation: capture.orientation,
    });
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}

/**
 * Analyzes a Vision Camera Photo: JPEG file bytes first, then raw pixels via Nitro Image.
 */
export async function analyzeCircleFromPhoto(
  photo: Photo,
  options?: { verbose?: boolean },
): Promise<CircleScanResult> {
  setScanLogVerbose(options?.verbose === true);
  const debugContext: PipelineDebugContext = {
    orientation: photo.orientation,
  };
  try {
    const fileBytes = await photo.getFileDataAsync();

    if (isJpegBytes(fileBytes) || photo.containerFormat === 'jpeg') {
      const jpegResult = analyzeCircleFromJpegBytes(fileBytes, debugContext);
      if (!jpegResult.failureReason?.includes('Could not decode')) {
        return jpegResult;
      }
    }

    const image = await photo.toImageAsync();
    const raw = await image.toRawPixelDataAsync();
    return analyzeCircleFromRawPixels(raw, debugContext);
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}

/** Fallback when only a file path is available (less reliable on RN). */
export async function analyzeCircleFromImage(
  filePath: string,
): Promise<CircleScanResult> {
  try {
    const base64 = await readImageAsBase64(filePath);
    return analyzeCircleFromBase64(base64);
  } catch (error) {
    OpenCV.clearBuffers();
    const message =
      error instanceof Error ? error.message : 'Unknown analysis error';
    return {
      isCircular: false,
      circularity: 0,
      aspectRatio: 0,
      confidence: 0,
      failureReason: message,
    };
  }
}
