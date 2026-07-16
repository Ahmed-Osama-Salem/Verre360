import {
  AdaptiveThresholdTypes,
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
  SCAN_ALIGNMENT,
} from './captureCalibration';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { detectCardScale, isCardTilted } from './cardReference';
import type { CardScale } from './cardReference';
import { CIRCLE_THRESHOLDS } from './circleThresholds';
import { SCAN_PERF } from './scanPerfProfile';
import { applySceneCorrection } from './measurement/applySceneCorrection';
import { estimateMeasurementClass } from './measurement/estimateMeasurementClass';
import { MEASUREMENT_CLASS_CENTROIDS } from './measurement/measurementProfiles';
import type { SceneMode } from './measurement/sceneMode';
import { mergePreferTighterContours } from './contour/contourMaskStrategies';
import { runContourExtractionPipeline } from './contour/contourExtractionPipeline';
import type {
  ContourAnalysis,
  ContourExtractionDiagnostics,
  ContourMetrics,
} from './contour/contourTypes';
import type { ContourToolkit, RimRefineOptions } from './contour/contourToolkit.types';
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
import {
  getStagePerf,
  markStage,
  resetStagePerf,
  timeStage,
  type ScanStageTiming,
} from './scanStagePerf';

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

export type { SceneMode } from './measurement/sceneMode';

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
  /** Luminance gap (0-255) between lid rim and surrounding surface. */
  rimContrastLuma?: number;
  /** Rim edge too faint vs the surface — measurement not trustworthy. */
  lowContrast?: boolean;
  /** Low-contrast rim pipeline was used (dark-lid correction path). */
  lowContrastPipeline?: boolean;
  measurementClass?: 'compact' | 'standard' | 'wide';
  effectiveScene?: 'dark_lid' | 'light_lid' | 'metallic';
  /** Lid contour overlay on the captured photo — shown after a successful scan. */
  scanOverlay?: ScanContourDebug;
  /** @deprecated Use scanOverlay — kept for in-flight navigation params. */
  contourDebug?: ScanContourDebug;
  /** Contour pipeline stages for dev diagnostics (initial → refine → cap). */
  extractionDiagnostics?: ContourExtractionDiagnostics;
  /** Per-stage wall-clock breakdown (decode/card/contour/.../overlay), dev-only. */
  perfStages?: ScanStageTiming[];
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
  analyzeOptions?: AnalyzeMatOptions,
): CircleScanResult {
  const orig = OpenCV.toJSValue(bgr);
  if (orig.cols <= 0 || orig.rows <= 0) {
    OpenCV.clearBuffers();
    return decodeFailureResult();
  }
  const scaled = timeStage('downscale', () => downscaleIfNeeded(bgr));
  const scaledMeta = OpenCV.toJSValue(scaled);

  let cardScale: CardScale | null = null;
  try {
    cardScale = timeStage('cardDetect', () => detectCardScale(scaled));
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

  // Primary pass: the center crop keeps background clutter out of the search.
  let chosenCrop = timeStage('crop', () =>
    cropCenterRoi(scaled, CIRCLE_THRESHOLDS.roiWidthRatio),
  );
  let { result, analysis } = timeStage('analyzeMat', () =>
    analyzeMat(
      chosenCrop.cropped,
      chosenCrop.roiArea,
      cardScale,
      analyzeOptions,
    ),
  );

  // Fallback for large lids (e.g. J): a lid that shares the frame with the card
  // extends past the 70% crop, is clipped into a non-circular arc, and is
  // rejected. Retry on a near-full crop; only adopt it if it finds a real lid,
  // so normal lids keep the tighter, clutter-resistant ROI.
  if (!result.isCircular) {
    const wideCrop = cropCenterRoi(
      scaled,
      CIRCLE_THRESHOLDS.roiWidthRatioFallback,
    );
    const wideOut = timeStage('analyzeMatFallback', () =>
      analyzeMat(wideCrop.cropped, wideCrop.roiArea, cardScale, analyzeOptions),
    );
    if (wideOut.result.isCircular) {
      if (isScanLogVerbose()) {
        console.log('[scan] large-lid fallback: wide crop recovered the lid');
      }
      chosenCrop = wideCrop;
      result = wideOut.result;
      analysis = wideOut.analysis;
    }
  }

  // All Mat work is done; free everything before building the JS-only overlay.
  OpenCV.clearBuffers();

  const chosenMetrics = analysis?.chosen;
  if (analysis != null && chosenMetrics != null && result.isCircular) {
    const overlay = timeStage('overlay', () =>
      buildScanContourDebug({
        imageWidth: orig.cols,
        imageHeight: orig.rows,
        scaledWidth: scaledMeta.cols,
        scaledHeight: scaledMeta.rows,
        cropX: chosenCrop.cropX,
        cropY: chosenCrop.cropY,
        roiSize: chosenCrop.roiSize,
        chosen: chosenMetrics,
        runnerUp:
          __DEV__ || isScanLogVerbose() ? analysis.runnerUp : null,
        rejected:
          __DEV__ || isScanLogVerbose() ? analysis.rejected : null,
        maskUsed:
          analysis.maskUsed === 'strict' ? 'strict' : 'sensitive',
        rawDiameterMm: result.rawDiameterMm,
        correctedDiameterMm: result.diameterMm,
        orientation: debugContext?.orientation ?? 'up',
        captureOrientation: debugContext?.captureOrientation,
      }),
    );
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

  if (maxDim <= SCAN_PERF.maxAnalysisDimension) {
    return src;
  }

  const scale = SCAN_PERF.maxAnalysisDimension / maxDim;
  const newCols = Math.round(meta.cols * scale);
  const newRows = Math.round(meta.rows * scale);
  const dsize = OpenCV.createObject(ObjectType.Size, newCols, newRows);
  const dst = createMat(newRows, newCols, meta.type);
  OpenCV.invoke('resize', src, dst, dsize, 0, 0, InterpolationFlags.INTER_AREA);
  return dst;
}

function cropCenterRoi(src: Mat, ratio: number = CIRCLE_THRESHOLDS.roiWidthRatio) {
  const { cols, rows, type } = OpenCV.toJSValue(src);
  const roiSize = Math.round(Math.min(cols, rows) * ratio);
  const x = Math.round((cols - roiSize) / 2);
  const y = Math.round((rows - roiSize) / 2);
  const roi = OpenCV.createObject(ObjectType.Rect, x, y, roiSize, roiSize);
  const dst = createMat(roiSize, roiSize, type);
  OpenCV.invoke('crop', src, dst, roi);
  return { cropped: dst, roiArea: roiSize * roiSize, cropX: x, cropY: y, roiSize };
}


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

/**
 * Rescue mask for very low-contrast scenes (dark lid on a dark surface). Local
 * adaptive thresholding (both polarities) catches a faint rim where the global
 * Otsu/Canny masks find nothing, merged with a contrast-amplified Otsu
 * silhouette. Only used when the strict + sensitive masks both fail, so it
 * cannot change the high-contrast cases that already work.
 */
function buildLowContrastMask(blurred: Mat, rows: number, cols: number): Mat {
  const block = (Math.max(15, Math.round(Math.min(rows, cols) * 0.12)) |
    1) as number;

  const adaptDark = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'adaptiveThreshold',
    blurred,
    adaptDark,
    255,
    AdaptiveThresholdTypes.ADAPTIVE_THRESH_GAUSSIAN_C,
    ThresholdTypes.THRESH_BINARY_INV,
    block,
    4,
  );
  const adaptLight = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'adaptiveThreshold',
    blurred,
    adaptLight,
    255,
    AdaptiveThresholdTypes.ADAPTIVE_THRESH_GAUSSIAN_C,
    ThresholdTypes.THRESH_BINARY,
    block,
    4,
  );
  const adapt = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('bitwise_or', adaptDark, adaptLight, adapt);

  const boosted = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('convertScaleAbs', blurred, boosted, 1.8, 0);
  const otsu = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'threshold',
    boosted,
    otsu,
    0,
    255,
    ThresholdTypes.THRESH_BINARY | ThresholdTypes.THRESH_OTSU,
  );

  const merged = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('bitwise_or', adapt, otsu, merged);
  return morphClose(merged, rows, cols);
}

/**
 * Mask for metallic / gold lids where specular glare breaks strict Canny edges.
 * Heavy blur merges hotspots into a smooth silhouette before edge detection.
 */
function buildReflectiveMask(blurred: Mat, rows: number, cols: number): Mat {
  const heavy = createMat(rows, cols, DataTypes.CV_8UC1);
  const heavyK = OpenCV.createObject(
    ObjectType.Size,
    CIRCLE_THRESHOLDS.reflectiveBlurKernelSize,
    CIRCLE_THRESHOLDS.reflectiveBlurKernelSize,
  );
  OpenCV.invoke('GaussianBlur', blurred, heavy, heavyK, 0);

  const otsu = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'threshold',
    heavy,
    otsu,
    0,
    255,
    ThresholdTypes.THRESH_BINARY | ThresholdTypes.THRESH_OTSU,
  );

  const canny = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke(
    'Canny',
    heavy,
    canny,
    CIRCLE_THRESHOLDS.reflectiveCannyLow,
    CIRCLE_THRESHOLDS.reflectiveCannyHigh,
  );

  const merged = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('bitwise_or', otsu, canny, merged);
  return morphClose(merged, rows, cols);
}

/**
 * Average luminance difference between a ring just inside the lid rim and a ring
 * just outside it. A large gap means a crisp edge (high contrast); a small gap
 * means the rim blends into the surface and the diameter cannot be trusted.
 * Returns -1 when the rings fall outside the ROI and contrast cannot be judged.
 */
function measureRimContrastLuma(
  gray: Mat,
  cols: number,
  rows: number,
  cx: number,
  cy: number,
  radiusPx: number,
): number {
  if (radiusPx <= 4) {
    return -1;
  }
  const { buffer } = OpenCV.matToBuffer(gray, 'uint8');
  const inner = radiusPx * 0.82;
  const outer = radiusPx * 1.18;
  const samples = 24;
  let innerSum = 0;
  let innerN = 0;
  let outerSum = 0;
  let outerN = 0;
  for (let i = 0; i < samples; i += 1) {
    const angle = (i / samples) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const ix = Math.round(cx + cos * inner);
    const iy = Math.round(cy + sin * inner);
    if (ix >= 0 && iy >= 0 && ix < cols && iy < rows) {
      innerSum += buffer[iy * cols + ix];
      innerN += 1;
    }
    const ox = Math.round(cx + cos * outer);
    const oy = Math.round(cy + sin * outer);
    if (ox >= 0 && oy >= 0 && ox < cols && oy < rows) {
      outerSum += buffer[oy * cols + ox];
      outerN += 1;
    }
  }
  if (innerN < samples * 0.5 || outerN < samples * 0.5) {
    return -1;
  }
  return Math.abs(innerSum / innerN - outerSum / outerN);
}

type RimPolarity = 'lid_darker' | 'lid_lighter' | 'unknown';

/** Compare mean luma on the lid top vs a ring on the surrounding surface. */
function estimateLidPolarity(
  gray: Mat,
  cols: number,
  rows: number,
  cx: number,
  cy: number,
  radiusPx: number,
): RimPolarity {
  if (radiusPx <= 4) {
    return 'unknown';
  }
  const { buffer } = OpenCV.matToBuffer(gray, 'uint8');
  const innerR = radiusPx * 0.45;
  const outerR = radiusPx * 1.22;
  const samples = 32;
  let innerSum = 0;
  let innerN = 0;
  let outerSum = 0;
  let outerN = 0;
  for (let i = 0; i < samples; i += 1) {
    const angle = (i / samples) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const ix = Math.round(cx + cos * innerR);
    const iy = Math.round(cy + sin * innerR);
    if (ix >= 0 && iy >= 0 && ix < cols && iy < rows) {
      innerSum += buffer[iy * cols + ix];
      innerN += 1;
    }
    const ox = Math.round(cx + cos * outerR);
    const oy = Math.round(cy + sin * outerR);
    if (ox >= 0 && oy >= 0 && ox < cols && oy < rows) {
      outerSum += buffer[oy * cols + ox];
      outerN += 1;
    }
  }
  if (innerN < samples * 0.5 || outerN < samples * 0.5) {
    return 'unknown';
  }
  const innerMean = innerSum / innerN;
  const outerMean = outerSum / outerN;
  if (Math.abs(innerMean - outerMean) < 4) {
    return 'unknown';
  }
  return innerMean < outerMean ? 'lid_darker' : 'lid_lighter';
}

/** Std-dev of luma in the central 55% of the ROI — low values ⇒ flat scene. */
function estimateGlobalContrastStd(
  gray: Mat,
  cols: number,
  rows: number,
): number {
  const { buffer } = OpenCV.matToBuffer(gray, 'uint8');
  const marginX = Math.round(cols * 0.225);
  const marginY = Math.round(rows * 0.225);
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = marginY; y < rows - marginY; y += 2) {
    const row = y * cols;
    for (let x = marginX; x < cols - marginX; x += 2) {
      const v = buffer[row + x];
      sum += v;
      sumSq += v * v;
      n += 1;
    }
  }
  if (n < 16) {
    return 255;
  }
  const mean = sum / n;
  return Math.sqrt(Math.max(0, sumSq / n - mean * mean));
}

/** Boost local contrast before adaptive thresholding in flat scenes. */
function enhanceGrayForLowContrast(blurred: Mat, rows: number, cols: number): Mat {
  const boosted = createMat(rows, cols, DataTypes.CV_8UC1);
  OpenCV.invoke('convertScaleAbs', blurred, boosted, 2.4, 10);
  return boosted;
}

function sampleGrayBilinear(
  buffer: Uint8Array,
  cols: number,
  rows: number,
  x: number,
  y: number,
): number {
  if (x < 0 || y < 0 || x >= cols - 1 || y >= rows - 1) {
    return -1;
  }
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const row0 = y0 * cols;
  const row1 = row0 + cols;
  const i00 = buffer[row0 + x0];
  const i10 = buffer[row0 + x0 + 1];
  const i01 = buffer[row1 + x0];
  const i11 = buffer[row1 + x0 + 1];
  const top = i00 + (i10 - i00) * fx;
  const bot = i01 + (i11 - i01) * fx;
  return top + (bot - top) * fy;
}

type ContourEvalOptions = {
  relaxedShape?: boolean;
};

function isSmallLidFill(fillRatio: number): boolean {
  return fillRatio < CIRCLE_THRESHOLDS.smallLidOutwardExpandMaxFill;
}

function lowContrastMaxExpandForFill(fillRatio: number): number {
  if (isSmallLidFill(fillRatio)) {
    return 1.02;
  }
  if (fillRatio >= CIRCLE_THRESHOLDS.largeLidLowContrastFillRatio) {
    return CIRCLE_THRESHOLDS.lowContrastMaxExpandRatioLarge;
  }
  if (fillRatio >= CIRCLE_THRESHOLDS.mediumLidLowContrastFillRatio) {
    return CIRCLE_THRESHOLDS.lowContrastMaxExpandRatioMedium;
  }
  return CIRCLE_THRESHOLDS.lowContrastMaxExpandRatioSmall;
}

function capCentroidMm(fillRatio: number, rawMm: number): number {
  if (fillRatio > 0 && !isSmallLidFill(fillRatio)) {
    if (fillRatio >= CIRCLE_THRESHOLDS.largeLidLowContrastFillRatio) {
      return MEASUREMENT_CLASS_CENTROIDS.wide;
    }
    if (fillRatio >= CIRCLE_THRESHOLDS.mediumLidLowContrastFillRatio) {
      return MEASUREMENT_CLASS_CENTROIDS.standard;
    }
    return MEASUREMENT_CLASS_CENTROIDS.standard;
  }
  return MEASUREMENT_CLASS_CENTROIDS[estimateMeasurementClass(rawMm)];
}

/** Cap over-segmented contours before mm conversion. */
function applyContourCapPx(
  diameterPx: number,
  frameMin: number,
  mmPerPixel: number,
  rimContrast: number,
  rimThreshold: number,
  liveLidFillRatio: number | undefined,
  useLiveHint: boolean,
): number {
  if (rimContrast >= rimThreshold) {
    return diameterPx;
  }

  let maxPx = diameterPx;

  if (
    useLiveHint &&
    liveLidFillRatio != null &&
    liveLidFillRatio > 0 &&
    frameMin > 0
  ) {
    const liveCap =
      liveLidFillRatio *
      frameMin *
      SCAN_ALIGNMENT.liveDiameterHintMaxScale;
    maxPx = Math.min(maxPx, liveCap);
  }

  if (mmPerPixel > 0) {
    const rawMm = diameterPx * mmPerPixel;
    const fillRatio = frameMin > 0 ? diameterPx / frameMin : 0;
    const centroid = capCentroidMm(fillRatio, rawMm);
    const maxMm =
      centroid + LID_MEASUREMENT_CORRECTION.darkContourMaxOverreadMm;
    maxPx = Math.min(maxPx, maxMm / mmPerPixel);
  }

  return Math.min(diameterPx, maxPx);
}

function scaleContourMetrics(
  metrics: ContourMetrics,
  newDiameterPx: number,
): void {
  if (metrics.diameterPx <= 0 || newDiameterPx >= metrics.diameterPx) {
    return;
  }
  const scale = newDiameterPx / metrics.diameterPx;
  metrics.diameterPx = newDiameterPx;
  metrics.minRectW *= scale;
  metrics.minRectH *= scale;
  metrics.minRectX = metrics.centerX - metrics.minRectW / 2;
  metrics.minRectY = metrics.centerY - metrics.minRectH / 2;
}

function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Re-find the true lid radius from luminance gradients along radial rays.
 *
 * High-contrast: peak gradient in a band; expand only when clearly outside the
 * contour (preserves parallax calibration on white-surface reads).
 *
 * Low-contrast: polarity-aware outermost-edge search — the binarized contour
 * often sits on an inner shoulder; we walk outward and keep the farthest strong
 * step that matches lid-vs-surface polarity.
 */
function refineRadiusByGradient(
  gray: Mat,
  cols: number,
  rows: number,
  cx: number,
  cy: number,
  contourRadius: number,
  options: RimRefineOptions = {},
): number {
  if (!CIRCLE_THRESHOLDS.rimRefineEnabled || contourRadius <= 6) {
    return contourRadius;
  }
  const lowContrastMode = options.lowContrastMode === true;
  const polarity = options.polarity ?? 'unknown';
  const { buffer } = OpenCV.matToBuffer(gray, 'uint8');

  const sample = (x: number, y: number) =>
    sampleGrayBilinear(buffer, cols, rows, x, y);

  const rMin = contourRadius * (
    lowContrastMode ? 0.9 : CIRCLE_THRESHOLDS.rimRefineInnerRatio
  );
  const rays = CIRCLE_THRESHOLDS.rimRefineRays;
  const gradHalfStep = 1.5;
  const minGrad = lowContrastMode
    ? CIRCLE_THRESHOLDS.rimRefineMinEdgeGradLow
    : CIRCLE_THRESHOLDS.rimRefineMinEdgeGrad;
  const minValidRatio = lowContrastMode
    ? CIRCLE_THRESHOLDS.rimRefineMinValidRayRatioLow
    : CIRCLE_THRESHOLDS.rimRefineMinValidRayRatio;
  const minUnderCut = lowContrastMode
    ? CIRCLE_THRESHOLDS.rimRefineMinUnderCutLow
    : CIRCLE_THRESHOLDS.rimRefineMinUnderCut;
  const maxExpand =
    options.maxExpandRatio ??
    (lowContrastMode
      ? CIRCLE_THRESHOLDS.lowContrastMaxExpandRatio
      : Number.POSITIVE_INFINITY);
  const rMax =
    contourRadius *
    (lowContrastMode
      ? Math.min(CIRCLE_THRESHOLDS.rimRefineOuterRatioLow, maxExpand)
      : CIRCLE_THRESHOLDS.rimRefineOuterRatio);
  const edgeRadii: number[] = [];

  for (let i = 0; i < rays; i += 1) {
    const angle = (i / rays) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    if (lowContrastMode) {
      let peakGrad = -1;
      let peakRadius = -1;
      for (let r = contourRadius; r <= rMax; r += 0.5) {
        const lOut = sample(
          cx + cos * (r + gradHalfStep),
          cy + sin * (r + gradHalfStep),
        );
        const lIn = sample(
          cx + cos * (r - gradHalfStep),
          cy + sin * (r - gradHalfStep),
        );
        if (lOut < 0 || lIn < 0) {
          continue;
        }
        const grad = Math.abs(lOut - lIn);
        if (grad < minGrad) {
          continue;
        }
        if (polarity === 'lid_darker' && lOut <= lIn) {
          continue;
        }
        if (polarity === 'lid_lighter' && lOut >= lIn) {
          continue;
        }
        if (grad > peakGrad) {
          peakGrad = grad;
          peakRadius = r;
        }
      }
      if (
        peakRadius > contourRadius * (1 + minUnderCut) &&
        peakGrad >= minGrad
      ) {
        edgeRadii.push(peakRadius);
      }

      if (options.allowShrink === true) {
        const rFloor = contourRadius * 0.88;
        let inwardGrad = -1;
        let inwardRadius = -1;
        for (let r = contourRadius; r >= rFloor; r -= 0.5) {
          const lOut = sample(
            cx + cos * (r + gradHalfStep),
            cy + sin * (r + gradHalfStep),
          );
          const lIn = sample(
            cx + cos * (r - gradHalfStep),
            cy + sin * (r - gradHalfStep),
          );
          if (lOut < 0 || lIn < 0) {
            continue;
          }
          const grad = Math.abs(lOut - lIn);
          if (grad < minGrad) {
            continue;
          }
          if (polarity === 'lid_darker' && lOut <= lIn) {
            continue;
          }
          if (polarity === 'lid_lighter' && lOut >= lIn) {
            continue;
          }
          if (grad > inwardGrad) {
            inwardGrad = grad;
            inwardRadius = r;
          }
        }
        if (
          inwardRadius > 0 &&
          inwardRadius < contourRadius * (1 - minUnderCut) &&
          inwardGrad >= minGrad
        ) {
          edgeRadii.push(inwardRadius);
        }
      }
      continue;
    }

    let peakGrad = -1;
    let peakRadius = -1;
    for (let r = rMin; r <= rMax; r += 0.5) {
      const lOut = sample(
        cx + cos * (r + gradHalfStep),
        cy + sin * (r + gradHalfStep),
      );
      const lIn = sample(
        cx + cos * (r - gradHalfStep),
        cy + sin * (r - gradHalfStep),
      );
      if (lOut < 0 || lIn < 0) {
        continue;
      }
      const grad = Math.abs(lOut - lIn);
      if (grad > peakGrad) {
        peakGrad = grad;
        peakRadius = r;
      }
    }
    if (peakGrad >= minGrad && peakRadius > 0) {
      edgeRadii.push(peakRadius);
    }
  }

  if (edgeRadii.length < rays * minValidRatio) {
    return contourRadius;
  }

  const refined = medianOf(edgeRadii);
  const expanded =
    refined > contourRadius * (1 + minUnderCut) ? refined : contourRadius;
  if (lowContrastMode) {
    if (
      options.allowShrink === true &&
      refined < contourRadius * (1 - minUnderCut)
    ) {
      const shrinkFloor = options.maxShrinkRatio ?? 0.88;
      return Math.max(refined, contourRadius * shrinkFloor);
    }
    return Math.min(expanded, contourRadius * maxExpand);
  }
  return Math.min(
    expanded,
    contourRadius * CIRCLE_THRESHOLDS.rimRefineMaxExpandHighContrast,
  );
}

function evaluateContour(
  contour: Mat,
  roiArea: number,
  cols: number,
  rows: number,
  evalOptions: ContourEvalOptions = {},
): ContourMetrics | null {
  const relaxed = evalOptions.relaxedShape === true;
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
  const diameterPx = (width + height) / 2;

  // Large lids (e.g. J) sit near the frame edge with mild perspective skew and
  // get pushed off-center to fit the card; relax the shape + centering gates
  // continuously as the lid fills more of the ROI. The 8-vertex polygon check
  // below still rejects rectangles/cards, so loosening circularity stays safe.
  const frameMin = Math.min(cols, rows);
  const fillRatio = frameMin > 0 ? diameterPx / frameMin : 0;
  const sizeBoost = Math.min(
    1,
    Math.max(
      0,
      (fillRatio - CIRCLE_THRESHOLDS.largeLidFillRatioStart) /
        (CIRCLE_THRESHOLDS.largeLidFillRatioFull -
          CIRCLE_THRESHOLDS.largeLidFillRatioStart),
    ),
  );
  const lerp = (base: number, large: number) => base + (large - base) * sizeBoost;
  const minCircularity = relaxed
    ? CIRCLE_THRESHOLDS.minCircularityReflective
    : lerp(
        CIRCLE_THRESHOLDS.minCircularity,
        CIRCLE_THRESHOLDS.minCircularityLarge,
      );
  const minAspectRatio = relaxed
    ? CIRCLE_THRESHOLDS.minAspectRatioReflective
    : lerp(
        CIRCLE_THRESHOLDS.minAspectRatio,
        CIRCLE_THRESHOLDS.minAspectRatioLarge,
      );
  const maxCenterOffsetRatio = lerp(
    CIRCLE_THRESHOLDS.maxCenterOffsetRatio,
    CIRCLE_THRESHOLDS.maxCenterOffsetRatioLarge,
  );

  if (circularity < minCircularity) {
    return null;
  }
  if (aspectRatio < minAspectRatio) {
    return null;
  }

  const hull = createMat(1, 1, DataTypes.CV_8UC1);
  OpenCV.invoke('convexHull', contour, hull);
  const hullArea = OpenCV.invoke('contourArea', hull, false).value;
  const solidity = hullArea > 0 ? area / hullArea : 0;
  const minSolidity = relaxed
    ? CIRCLE_THRESHOLDS.minSolidityReflective
    : CIRCLE_THRESHOLDS.minSolidity;
  if (solidity < minSolidity) {
    return null;
  }

  const approx = OpenCV.createObject(ObjectType.PointVector);
  OpenCV.invoke('approxPolyDP', contour, approx, 0.02 * perimeter, true);
  const approxPoints = OpenCV.toJSValue(approx);
  const minVertices = relaxed
    ? CIRCLE_THRESHOLDS.minApproxVerticesReflective
    : CIRCLE_THRESHOLDS.minApproxVertices;
  if (approxPoints.array.length < minVertices) {
    return null;
  }

  const rect = OpenCV.invoke('boundingRect', contour);
  const rectJs = OpenCV.toJSValue(rect);
  const roiCenterX = cols / 2;
  const roiCenterY = rows / 2;
  const contourCenterX = rectJs.x + rectJs.width / 2;
  const contourCenterY = rectJs.y + rectJs.height / 2;
  const maxCenterDist = frameMin * 0.5 * maxCenterOffsetRatio;
  const distFromCenter = Math.hypot(
    contourCenterX - roiCenterX,
    contourCenterY - roiCenterY,
  );
  if (distFromCenter > maxCenterDist) {
    return null;
  }

  const centerWeight = 1 - distFromCenter / (maxCenterDist + 1);
  const score = circularity * aspectRatio * solidity * centerWeight;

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
  measureContext: {
    rimContrastLuma?: number;
    sceneMode?: SceneMode;
    reflectiveMaskUsed?: boolean;
  } = {},
): CircleScanResult {
  const diameterPx = Math.round(best.diameterPx * 10) / 10;
  const scaleSource: ScaleSource = cardScale != null ? 'card' : 'device';
  const mmPerPixel =
    cardScale != null
      ? cardScale.mmPerPixel
      : CAPTURE_CALIBRATION.defaultMmPerPixel;
  const rawMm = mmPerPixel > 0 ? diameterPx * mmPerPixel : undefined;
  const fillRatio = diameterPx / Math.min(cols, rows);

  let correctedMm: number | undefined;
  let measurementClass: CircleScanResult['measurementClass'];
  let effectiveScene: CircleScanResult['effectiveScene'];

  if (rawMm != null && cardScale != null) {
    const correction = applySceneCorrection({
      rawMm,
      sceneMode: measureContext.sceneMode ?? 'auto',
      rimContrastLuma: measureContext.rimContrastLuma,
      reflectiveMaskUsed: measureContext.reflectiveMaskUsed,
    });
    correctedMm = correction.correctedMm;
    measurementClass = correction.measurementClass;
    effectiveScene = correction.effectiveScene;
    if (isScanLogVerbose()) {
      console.log(
        `[scan] correction class=${measurementClass} scene=${effectiveScene} raw=${rawMm.toFixed(1)} base=${correction.baseCorrectedMm.toFixed(1)} → ${correctedMm.toFixed(1)}mm`,
      );
    }
  } else {
    correctedMm = rawMm;
  }

  const rawDiameterMm = rawMm != null ? Math.round(rawMm * 10) / 10 : undefined;
  const diameterMm =
    correctedMm != null ? Math.round(correctedMm * 10) / 10 : undefined;

  if (rawMm != null && isScanLogVerbose()) {
    console.log(
      `[scan] calibration raw=${rawMm.toFixed(1)}mm diameterPx=${diameterPx.toFixed(1)} corrected=${diameterMm?.toFixed(1) ?? '—'}mm scene=${effectiveScene ?? '—'}`,
    );
  }

  const tiltWarning =
    cardScale != null && isCardTilted(cardScale.aspect)
      ? 'Reference card looks tilted — lay it flat next to the lid for best accuracy.'
      : undefined;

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
    lowContrastPipeline: effectiveScene === 'dark_lid',
    measurementClass,
    effectiveScene,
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
  options?: { preferLargerDiameter?: boolean; relaxedShape?: boolean },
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
  const preferLarger = options?.preferLargerDiameter === true;
  const scoreFloor = CIRCLE_THRESHOLDS.preferLargerScoreRatio;
  const evalOptions: ContourEvalOptions = {
    relaxedShape: options?.relaxedShape,
  };

  for (let i = 0; i < array.length; i += 1) {
    const contour = OpenCV.copyObjectFromVector(contours, i);
    const metrics = evaluateContour(contour, roiArea, cols, rows, evalOptions);
    if (metrics == null) {
      continue;
    }
    if (best == null) {
      runnerUp = null;
      best = metrics;
      continue;
    }
    if (metrics.score > best.score) {
      runnerUp = best;
      best = metrics;
    } else if (
      preferLarger &&
      metrics.score >= best.score * scoreFloor &&
      metrics.diameterPx > best.diameterPx
    ) {
      runnerUp = best;
      best = metrics;
    } else if (runnerUp == null || metrics.score > runnerUp.score) {
      runnerUp = metrics;
    }
  }

  return { best, runnerUp };
}

export type AnalyzeMatOptions = {
  /** Live preview fill ratio — caps OpenCV contour on dark scenes. */
  liveLidFillRatio?: number;
  sceneMode?: SceneMode;
};

function createContourToolkit(): ContourToolkit {
  const toolkit: ContourToolkit = {
    buildStrictMask,
    buildSensitiveMask,
    buildLowContrastMask,
    buildReflectiveMask,
    enhanceGrayForLowContrast,
    findBestContour,
    countContours,
    mergePreferTighter: (primary, secondary) =>
      mergePreferTighterContours(toolkit, primary, secondary),
    measureRimContrastLuma,
    estimateLidPolarity,
    refineRadiusByGradient,
    isSmallLidFill,
    lowContrastMaxExpandForFill,
    applyContourCap: (diameterPx, ctx, rimContrast, useLiveHint) => {
      const frameMin = Math.min(ctx.cols, ctx.rows);
      const mmPerPixel =
        ctx.cardScale != null
          ? ctx.cardScale.mmPerPixel
          : CAPTURE_CALIBRATION.defaultMmPerPixel;
      return applyContourCapPx(
        diameterPx,
        frameMin,
        mmPerPixel,
        rimContrast,
        ctx.profile.contourCapRimThreshold,
        ctx.liveLidFillRatio,
        useLiveHint,
      );
    },
    scaleContourMetrics,
    findNearestLidReject,
  };
  return toolkit;
}

const CONTOUR_TOOLKIT = createContourToolkit();

function analyzeMat(
  bgr: Mat,
  roiArea: number,
  cardScale: CardScale | null,
  options?: AnalyzeMatOptions,
): { result: CircleScanResult; analysis: ContourAnalysis | null } {
  const extraction = timeStage('contourPipeline', () =>
    runContourExtractionPipeline(CONTOUR_TOOLKIT, bgr, roiArea, cardScale, {
      sceneMode: options?.sceneMode,
      liveLidFillRatio: options?.liveLidFillRatio,
    }),
  );

  const { best, analysis } = extraction;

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

  const { cols, rows } = OpenCV.toJSValue(bgr);
  const rimContrast = extraction.rimContrastLuma;

  const result = timeStage('buildResult', () =>
    buildSuccessResult(best, cols, rows, cardScale, {
      rimContrastLuma: rimContrast >= 0 ? rimContrast : undefined,
      sceneMode: options?.sceneMode,
      reflectiveMaskUsed: extraction.reflectiveMaskUsed,
    }),
  );
  if (rimContrast >= 0) {
    result.rimContrastLuma = Math.round(rimContrast * 10) / 10;
    result.lowContrast = rimContrast < CIRCLE_THRESHOLDS.minRimContrast;
  }
  if (extraction.diagnostics != null) {
    result.extractionDiagnostics = extraction.diagnostics;
  }

  return { result, analysis };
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
  analyzeOptions?: AnalyzeMatOptions,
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
    const base64 = timeStage('base64Encode', () =>
      arrayBufferToBase64(jpegBytes),
    );
    const src = timeStage('base64ToMat', () => OpenCV.base64ToMat(base64));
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
      bgr = timeStage('rotate', () => rotateMatToDisplayGrid(src, orientation));
    }

    return runPipelineFromBgr(bgr, debugContext, analyzeOptions);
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
  options?: {
    verbose?: boolean;
    liveLidFillRatio?: number;
    sceneMode?: SceneMode;
  },
): Promise<CircleScanResult> {
  setScanLogVerbose(options?.verbose === true);
  const analyzeOptions: AnalyzeMatOptions | undefined =
    options?.liveLidFillRatio != null && options.liveLidFillRatio > 0
      ? {
          liveLidFillRatio: options.liveLidFillRatio,
          sceneMode: options.sceneMode,
        }
      : options?.sceneMode != null
        ? { sceneMode: options.sceneMode }
        : undefined;
  const display = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );
  const debugContext: PipelineDebugContext = {
    orientation: 'up',
    captureOrientation: photo.orientation,
  };

  resetStagePerf();
  try {
    const fileReadStartMs = __DEV__ ? Date.now() : 0;
    const fileBytes = await photo.getFileDataAsync();
    if (__DEV__) {
      markStage('fileRead', Date.now() - fileReadStartMs);
    }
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
        analyzeOptions,
      );
      if (!jpegResult.failureReason?.includes('Could not decode')) {
        if (__DEV__) {
          jpegResult.perfStages = getStagePerf();
        }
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
