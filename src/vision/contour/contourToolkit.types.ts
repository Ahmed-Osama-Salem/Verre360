import type { Mat } from 'react-native-fast-opencv';
import type {
  ContourMetrics,
  ContourPassContext,
  MaskKind,
} from './contourTypes';

export type RimPolarity = 'lid_darker' | 'lid_lighter' | 'unknown';

export type FindContourOptions = {
  preferLargerDiameter?: boolean;
  relaxedShape?: boolean;
};

export type RimRefineOptions = {
  lowContrastMode?: boolean;
  polarity?: RimPolarity;
  maxExpandRatio?: number;
  allowShrink?: boolean;
  /** Floor as fraction of contour radius when allowShrink is set. */
  maxShrinkRatio?: number;
};

export type ContourToolkit = {
  buildStrictMask: (blurred: Mat, rows: number, cols: number) => Mat;
  buildSensitiveMask: (blurred: Mat, rows: number, cols: number) => Mat;
  buildLowContrastMask: (blurred: Mat, rows: number, cols: number) => Mat;
  buildReflectiveMask: (blurred: Mat, rows: number, cols: number) => Mat;
  enhanceGrayForLowContrast: (blurred: Mat, rows: number, cols: number) => Mat;
  findBestContour: (
    mask: Mat,
    roiArea: number,
    cols: number,
    rows: number,
    options?: FindContourOptions,
  ) => { best: ContourMetrics | null; runnerUp: ContourMetrics | null };
  countContours: (mask: Mat) => number;
  mergePreferTighter: (
    primary: ContourMetrics | null,
    secondary: ContourMetrics | null,
  ) => ContourMetrics | null;
  measureRimContrastLuma: (
    gray: Mat,
    cols: number,
    rows: number,
    cx: number,
    cy: number,
    radius: number,
  ) => number;
  estimateLidPolarity: (
    gray: Mat,
    cols: number,
    rows: number,
    cx: number,
    cy: number,
    radius: number,
  ) => RimPolarity;
  refineRadiusByGradient: (
    gray: Mat,
    cols: number,
    rows: number,
    cx: number,
    cy: number,
    contourRadius: number,
    options?: RimRefineOptions,
  ) => number;
  isSmallLidFill: (fillRatio: number) => boolean;
  lowContrastMaxExpandForFill: (fillRatio: number) => number;
  applyContourCap: (
    diameterPx: number,
    ctx: ContourPassContext,
    rimContrast: number,
    useLiveHint: boolean,
  ) => number;
  scaleContourMetrics: (metrics: ContourMetrics, newDiameterPx: number) => void;
  findNearestLidReject: (
    mask: Mat,
    roiArea: number,
    cols: number,
    rows: number,
  ) => {
    circularity: number;
    aspectRatio: number;
    diameterPx: number;
    centerOffsetRatio: number;
    rejectReason: string;
    centerX: number;
    centerY: number;
  } | null;
};

export type MaskStrategyResult = {
  best: ContourMetrics | null;
  runnerUp: ContourMetrics | null;
  maskKind: MaskKind;
  reflectiveMaskUsed: boolean;
  strictContourCount: number;
  sensitiveContourCount: number;
  lowContrastMask: Mat | null;
  sensitiveMask: Mat | null;
  strictMask: Mat;
};

export type MaskStrategyContext = ContourPassContext & {
  toolkit: ContourToolkit;
};
