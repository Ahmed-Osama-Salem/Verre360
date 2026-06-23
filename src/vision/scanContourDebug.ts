/** Debug geometry for contour overlay — display-oriented pixel coordinates. */

export type PhotoOrientation = 'up' | 'right' | 'down' | 'left';

export type ContourDebugCircle = {
  cx: number;
  cy: number;
  radius: number;
  diameterPx: number;
  circularity: number;
  score: number;
};

export type ContourDebugRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ScanContourDebug = {
  /** Display-oriented dimensions (matches RN Image after EXIF). */
  imageWidth: number;
  imageHeight: number;
  /** OpenCV buffer size before display rotation. */
  analysisWidth: number;
  analysisHeight: number;
  orientation: PhotoOrientation;
  /** Camera capture orientation (EXIF) — overlay coords use `orientation` (sensor space). */
  captureOrientation?: PhotoOrientation;
  /** Center square ROI used for lid search (display pixels). */
  roi: ContourDebugRect;
  chosen: ContourDebugCircle;
  minAreaRect: ContourDebugRect;
  runnerUp?: ContourDebugCircle;
  runnerUpRect?: ContourDebugRect;
  rejected?: {
    circle: ContourDebugCircle;
    reason: string;
  };
  maskUsed: 'strict' | 'sensitive';
  rawDiameterMm?: number;
  correctedDiameterMm?: number;
};

export type RoiContourMetrics = {
  centerX: number;
  centerY: number;
  diameterPx: number;
  circularity: number;
  aspectRatio: number;
  score: number;
  minRectX: number;
  minRectY: number;
  minRectW: number;
  minRectH: number;
};

type SourceTransform = {
  analysisWidth: number;
  analysisHeight: number;
  scaledWidth: number;
  scaledHeight: number;
  cropX: number;
  cropY: number;
  roiSize: number;
};

export function getDisplayDimensions(
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): { width: number; height: number } {
  if (orientation === 'left' || orientation === 'right') {
    return { width: analysisHeight, height: analysisWidth };
  }
  return { width: analysisWidth, height: analysisHeight };
}

/** Map OpenCV analysis pixel → RN Image display pixel (EXIF orientation). */
export function mapAnalysisPointToDisplay(
  x: number,
  y: number,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): { x: number; y: number } {
  switch (orientation) {
    case 'right':
      return { x: y, y: analysisWidth - x };
    case 'left':
      return { x: analysisHeight - y, y: x };
    case 'down':
      return { x: analysisWidth - x, y: analysisHeight - y };
    case 'up':
    default:
      return { x, y };
  }
}

/** Inverse of mapAnalysisPointToDisplay — for aligning overlay with RN Image layout. */
export function mapDisplayPointToAnalysis(
  x: number,
  y: number,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): { x: number; y: number } {
  switch (orientation) {
    case 'right':
      return { x: analysisWidth - y, y: x };
    case 'left':
      return { x: y, y: analysisHeight - x };
    case 'down':
      return { x: analysisWidth - x, y: analysisHeight - y };
    case 'up':
    default:
      return { x, y };
  }
}

function roiToAnalysis(
  transform: SourceTransform,
  roiX: number,
  roiY: number,
): { x: number; y: number } {
  const scaleX = transform.scaledWidth / transform.analysisWidth;
  const scaleY = transform.scaledHeight / transform.analysisHeight;
  return {
    x: (transform.cropX + roiX) / scaleX,
    y: (transform.cropY + roiY) / scaleY,
  };
}

function metricsToAnalysisCircle(
  transform: SourceTransform,
  metrics: RoiContourMetrics,
): ContourDebugCircle {
  const center = roiToAnalysis(transform, metrics.centerX, metrics.centerY);
  const scaleX = transform.scaledWidth / transform.analysisWidth;
  const radius = metrics.diameterPx / 2 / scaleX;
  return {
    cx: center.x,
    cy: center.y,
    radius,
    diameterPx: metrics.diameterPx,
    circularity: metrics.circularity,
    score: metrics.score,
  };
}

function metricsToAnalysisRect(
  transform: SourceTransform,
  metrics: RoiContourMetrics,
): ContourDebugRect {
  const topLeft = roiToAnalysis(transform, metrics.minRectX, metrics.minRectY);
  const scaleX = transform.scaledWidth / transform.analysisWidth;
  const scaleY = transform.scaledHeight / transform.analysisHeight;
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: metrics.minRectW / scaleX,
    height: metrics.minRectH / scaleY,
  };
}

/** Display-only shift after EXIF orientation — set to 0; layout sync handles alignment. */
const OVERLAY_CENTER_NUDGE_REFERENCE_WIDTH = 3024;
const OVERLAY_CENTER_NUDGE_DISPLAY_PX = { x: 0, y: 0 };

function nudgeDisplayCircle(
  circle: ContourDebugCircle,
  displayWidth: number,
): ContourDebugCircle {
  const scale = displayWidth / OVERLAY_CENTER_NUDGE_REFERENCE_WIDTH;
  return {
    ...circle,
    cx: circle.cx + OVERLAY_CENTER_NUDGE_DISPLAY_PX.x * scale,
    cy: circle.cy + OVERLAY_CENTER_NUDGE_DISPLAY_PX.y * scale,
  };
}

function transformCircleToDisplay(
  circle: ContourDebugCircle,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
  displayWidth: number,
): ContourDebugCircle {
  const center = mapAnalysisPointToDisplay(
    circle.cx,
    circle.cy,
    analysisWidth,
    analysisHeight,
    orientation,
  );
  return nudgeDisplayCircle(
    { ...circle, cx: center.x, cy: center.y, radius: circle.radius },
    displayWidth,
  );
}

function transformRectToDisplay(
  rect: ContourDebugRect,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): ContourDebugRect {
  const corners = [
    mapAnalysisPointToDisplay(rect.x, rect.y, analysisWidth, analysisHeight, orientation),
    mapAnalysisPointToDisplay(
      rect.x + rect.width,
      rect.y,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    mapAnalysisPointToDisplay(
      rect.x + rect.width,
      rect.y + rect.height,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    mapAnalysisPointToDisplay(
      rect.x,
      rect.y + rect.height,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
  ];
  const xs = corners.map(c => c.x);
  const ys = corners.map(c => c.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function applyDisplayOrientation(
  debug: Omit<
    ScanContourDebug,
    | 'imageWidth'
    | 'imageHeight'
    | 'analysisWidth'
    | 'analysisHeight'
    | 'orientation'
    | 'captureOrientation'
  >,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
  captureOrientation?: PhotoOrientation,
): ScanContourDebug {
  const display = getDisplayDimensions(analysisWidth, analysisHeight, orientation);

  const oriented: ScanContourDebug = {
    imageWidth: display.width,
    imageHeight: display.height,
    analysisWidth,
    analysisHeight,
    orientation,
    captureOrientation,
    roi: transformRectToDisplay(
      debug.roi,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    chosen: transformCircleToDisplay(
      debug.chosen,
      analysisWidth,
      analysisHeight,
      orientation,
      display.width,
    ),
    minAreaRect: transformRectToDisplay(
      debug.minAreaRect,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    maskUsed: debug.maskUsed,
    rawDiameterMm: debug.rawDiameterMm,
    correctedDiameterMm: debug.correctedDiameterMm,
  };

  if (debug.runnerUp != null) {
    oriented.runnerUp = transformCircleToDisplay(
      debug.runnerUp,
      analysisWidth,
      analysisHeight,
      orientation,
      display.width,
    );
  }
  if (debug.runnerUpRect != null) {
    oriented.runnerUpRect = transformRectToDisplay(
      debug.runnerUpRect,
      analysisWidth,
      analysisHeight,
      orientation,
    );
  }
  if (debug.rejected != null) {
    oriented.rejected = {
      circle: transformCircleToDisplay(
        debug.rejected.circle,
        analysisWidth,
        analysisHeight,
        orientation,
        display.width,
      ),
      reason: debug.rejected.reason,
    };
  }

  return oriented;
}

export function buildScanContourDebug(args: {
  imageWidth: number;
  imageHeight: number;
  scaledWidth: number;
  scaledHeight: number;
  cropX: number;
  cropY: number;
  roiSize: number;
  chosen: RoiContourMetrics;
  runnerUp?: RoiContourMetrics | null;
  rejected?: {
    centerX: number;
    centerY: number;
    diameterPx: number;
    circularity: number;
    rejectReason: string;
  } | null;
  maskUsed: 'strict' | 'sensitive';
  rawDiameterMm?: number;
  correctedDiameterMm?: number;
  orientation?: PhotoOrientation;
  captureOrientation?: PhotoOrientation;
}): ScanContourDebug {
  const orientation = args.orientation ?? 'up';
  const transform: SourceTransform = {
    analysisWidth: args.imageWidth,
    analysisHeight: args.imageHeight,
    scaledWidth: args.scaledWidth,
    scaledHeight: args.scaledHeight,
    cropX: args.cropX,
    cropY: args.cropY,
    roiSize: args.roiSize,
  };

  const scaleX = transform.scaledWidth / transform.analysisWidth;
  const scaleY = transform.scaledHeight / transform.analysisHeight;
  const roiTopLeft = {
    x: transform.cropX / scaleX,
    y: transform.cropY / scaleY,
  };

  const analysisSpace = {
    roi: {
      x: roiTopLeft.x,
      y: roiTopLeft.y,
      width: transform.roiSize / scaleX,
      height: transform.roiSize / scaleY,
    },
    chosen: metricsToAnalysisCircle(transform, args.chosen),
    minAreaRect: metricsToAnalysisRect(transform, args.chosen),
    maskUsed: args.maskUsed,
    rawDiameterMm: args.rawDiameterMm,
    correctedDiameterMm: args.correctedDiameterMm,
    runnerUp:
      args.runnerUp != null
        ? metricsToAnalysisCircle(transform, args.runnerUp)
        : undefined,
    runnerUpRect:
      args.runnerUp != null
        ? metricsToAnalysisRect(transform, args.runnerUp)
        : undefined,
    rejected: undefined as ScanContourDebug['rejected'],
  };

  if (args.rejected != null) {
    const rejectedMetrics: RoiContourMetrics = {
      centerX: args.rejected.centerX,
      centerY: args.rejected.centerY,
      diameterPx: args.rejected.diameterPx,
      circularity: args.rejected.circularity,
      aspectRatio: 0,
      score: 0,
      minRectX: args.rejected.centerX - args.rejected.diameterPx / 2,
      minRectY: args.rejected.centerY - args.rejected.diameterPx / 2,
      minRectW: args.rejected.diameterPx,
      minRectH: args.rejected.diameterPx,
    };
    analysisSpace.rejected = {
      circle: metricsToAnalysisCircle(transform, rejectedMetrics),
      reason: args.rejected.rejectReason,
    };
  }

  return applyDisplayOrientation(
    analysisSpace,
    args.imageWidth,
    args.imageHeight,
    orientation,
    args.captureOrientation,
  );
}
