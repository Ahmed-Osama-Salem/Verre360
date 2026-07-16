import {
  ColorConversionCodes,
  DataTypes,
  ObjectType,
  OpenCV,
} from 'react-native-fast-opencv';
import type { Mat } from 'react-native-fast-opencv';
import { CAPTURE_CALIBRATION } from '../captureCalibration';
import { CIRCLE_THRESHOLDS } from '../circleThresholds';
import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import { logLidDiagnostics } from '../scanLogger';
import { executeContourCapMode } from './contourCapStrategies';
import { logContourExtraction } from './contourExtractionLog';
import { executeMaskStrategy } from './contourMaskStrategies';
import { executeRefineMode } from './contourRefineStrategies';
import { executeRemeasurePolicy } from './contourRemeasureStrategies';
import { timeStage } from '../scanStagePerf';
import type {
  ContourAnalysis,
  ContourExtractionPassResult,
  ContourPassContext,
  ExtractionPhase,
} from './contourTypes';
import type { ContourToolkit } from './contourToolkit.types';

function createMat(rows: number, cols: number, type: DataTypes): Mat {
  return OpenCV.createObject(ObjectType.Mat, rows, cols, type);
}

export function runContourExtractionPass(
  toolkit: ContourToolkit,
  bgr: Mat,
  roiArea: number,
  profile: ContourSceneProfile,
  phase: ExtractionPhase,
  options: {
    liveLidFillRatio?: number;
    cardScale: ContourPassContext['cardScale'];
  },
): ContourExtractionPassResult {
  const { cols, rows } = OpenCV.toJSValue(bgr);
  const { gray, blurred } = timeStage(`contour.${phase}.prep`, () => {
    const grayMat = createMat(rows, cols, DataTypes.CV_8UC1);
    OpenCV.invoke('cvtColor', bgr, grayMat, ColorConversionCodes.COLOR_BGR2GRAY);

    const blurredMat = createMat(rows, cols, DataTypes.CV_8UC1);
    const blurKsize = OpenCV.createObject(
      ObjectType.Size,
      CIRCLE_THRESHOLDS.blurKernelSize,
      CIRCLE_THRESHOLDS.blurKernelSize,
    );
    OpenCV.invoke('GaussianBlur', grayMat, blurredMat, blurKsize, 0);
    return { gray: grayMat, blurred: blurredMat };
  });

  const passCtx: ContourPassContext = {
    gray,
    blurred,
    cols,
    rows,
    roiArea,
    profile,
    phase,
    liveLidFillRatio: options.liveLidFillRatio,
    cardScale: options.cardScale,
  };

  const maskResult = timeStage(`contour.${phase}.mask`, () =>
    executeMaskStrategy({ ...passCtx, toolkit }),
  );
  let { best, runnerUp } = maskResult;
  let maxExpand: number = CIRCLE_THRESHOLDS.lowContrastMaxExpandRatio;

  if (best != null) {
    const frameMin = Math.min(cols, rows);
    maxExpand = toolkit.lowContrastMaxExpandForFill(
      frameMin > 0 ? best.diameterPx / frameMin : 0,
    );
  }

  if (best != null) {
    const bestForRemeasure = best;
    const remeasure = timeStage(`contour.${phase}.remeasure`, () =>
      executeRemeasurePolicy({
        ...passCtx,
        toolkit,
        best: bestForRemeasure,
        runnerUp,
        maxExpand,
      }),
    );
    if (remeasure != null) {
      best = remeasure.best;
      runnerUp = remeasure.runnerUp;
      maxExpand = remeasure.maxExpand;
    }
  }

  const initialDiameterPx = best?.diameterPx ?? 0;
  let refineDiameterPx = initialDiameterPx;

  if (best != null && profile.refineMode !== 'none') {
    refineDiameterPx = timeStage(`contour.${phase}.refine`, () =>
      executeRefineMode({ ...passCtx, toolkit, best: best! }),
    );
    if (refineDiameterPx !== best.diameterPx && best.diameterPx > 0) {
      const scale = refineDiameterPx / best.diameterPx;
      best.diameterPx = refineDiameterPx;
      best.minRectW *= scale;
      best.minRectH *= scale;
      best.minRectX = best.centerX - best.minRectW / 2;
      best.minRectY = best.centerY - best.minRectH / 2;
    }
  }

  let rimContrast = -1;
  if (best != null) {
    const bestForContrast = best;
    rimContrast = timeStage(`contour.${phase}.rimContrast`, () =>
      toolkit.measureRimContrastLuma(
        gray,
        cols,
        rows,
        bestForContrast.centerX,
        bestForContrast.centerY,
        bestForContrast.diameterPx / 2,
      ),
    );
  }

  let capDiameterPx = refineDiameterPx;
  if (best != null && rimContrast >= 0) {
    const bestForCap = best;
    capDiameterPx = timeStage(`contour.${phase}.cap`, () =>
      executeContourCapMode({
        ...passCtx,
        toolkit,
        diameterPx: bestForCap.diameterPx,
        rimContrast,
      }),
    );
    if (capDiameterPx < best.diameterPx) {
      toolkit.scaleContourMetrics(best, capDiameterPx);
    }
  }

  const mmPerPixel =
    options.cardScale != null
      ? options.cardScale.mmPerPixel
      : CAPTURE_CALIBRATION.defaultMmPerPixel;
  const rawMm =
    capDiameterPx > 0 && mmPerPixel > 0 ? capDiameterPx * mmPerPixel : null;

  const diagnostics =
    best != null
      ? {
          profile,
          phase,
          maskKind: maskResult.maskKind,
          initialDiameterPx,
          refineDiameterPx,
          capDiameterPx,
          rawMm,
          rimContrastLuma: rimContrast >= 0 ? rimContrast : 0,
          reflectiveMaskUsed: maskResult.reflectiveMaskUsed,
        }
      : null;

  if (diagnostics != null) {
    logContourExtraction(diagnostics, phase);
  }

  let rejected: ContourAnalysis['rejected'] = null;
  if (best == null) {
    const rejectMask =
      maskResult.lowContrastMask ??
      maskResult.sensitiveMask ??
      maskResult.strictMask;
    const bestRejected = toolkit.findNearestLidReject(
      rejectMask,
      roiArea,
      cols,
      rows,
    );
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
      strictContours: maskResult.strictContourCount,
      sensitiveContours: maskResult.sensitiveContourCount,
      bestRejected: bestRejected ?? undefined,
    });
  }

  const analysis: ContourAnalysis | null =
    best != null || rejected != null
      ? {
          chosen: best,
          runnerUp,
          rejected,
          maskUsed: maskResult.maskKind,
        }
      : null;

  return {
    best,
    runnerUp,
    analysis,
    rimContrastLuma: rimContrast >= 0 ? rimContrast : -1,
    reflectiveMaskUsed: maskResult.reflectiveMaskUsed,
    diagnostics,
    strictContourCount: maskResult.strictContourCount,
    sensitiveContourCount: maskResult.sensitiveContourCount,
    rejectMask:
      maskResult.lowContrastMask ??
      maskResult.sensitiveMask ??
      maskResult.strictMask,
  };
}
