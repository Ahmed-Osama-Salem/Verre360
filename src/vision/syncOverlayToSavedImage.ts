import { Image } from 'react-native';
import type { Photo } from 'react-native-vision-camera';
import type { CircleScanResult } from './circleAnalyzer';
import type { DisplayScanSaveResult } from './saveDisplayScanImage';
import {
  logOverlayBuilt,
  logSavedFile,
} from './scanOverlayDiagnostics';
import {
  getDisplayDimensions,
  mapDisplayPointToAnalysis,
  type ContourDebugCircle,
  type ContourDebugRect,
  type PhotoOrientation,
  type ScanContourDebug,
} from './scanContourDebug';

function toImageUri(filePath: string): string {
  return filePath.startsWith('file://') ? filePath : `file://${filePath}`;
}

export function getImageSize(
  filePath: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      toImageUri(filePath),
      (width, height) => resolve({ width, height }),
      reject,
    );
  });
}

function displayCircleToAnalysis(
  circle: ContourDebugCircle,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): ContourDebugCircle {
  const center = mapDisplayPointToAnalysis(
    circle.cx,
    circle.cy,
    analysisWidth,
    analysisHeight,
    orientation,
  );
  return { ...circle, cx: center.x, cy: center.y };
}

function displayRectToAnalysis(
  rect: ContourDebugRect,
  analysisWidth: number,
  analysisHeight: number,
  orientation: PhotoOrientation,
): ContourDebugRect {
  const corners = [
    mapDisplayPointToAnalysis(rect.x, rect.y, analysisWidth, analysisHeight, orientation),
    mapDisplayPointToAnalysis(
      rect.x + rect.width,
      rect.y,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    mapDisplayPointToAnalysis(
      rect.x + rect.width,
      rect.y + rect.height,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    mapDisplayPointToAnalysis(
      rect.x,
      rect.y + rect.height,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
  ];
  const xs = corners.map(c => c.x);
  const ys = corners.map(c => c.y);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

/** Raw camera JPEG + overlay in sensor pixel grid (orient up). */
export function rebuildOverlayForSensorJpeg(
  overlay: ScanContourDebug,
): ScanContourDebug {
  const { analysisWidth, analysisHeight, orientation } = overlay;
  const rebuilt: ScanContourDebug = {
    ...overlay,
    imageWidth: analysisWidth,
    imageHeight: analysisHeight,
    orientation: 'up',
    roi: displayRectToAnalysis(
      overlay.roi,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    chosen: displayCircleToAnalysis(
      overlay.chosen,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
    minAreaRect: displayRectToAnalysis(
      overlay.minAreaRect,
      analysisWidth,
      analysisHeight,
      orientation,
    ),
  };

  if (overlay.runnerUp != null) {
    rebuilt.runnerUp = displayCircleToAnalysis(
      overlay.runnerUp,
      analysisWidth,
      analysisHeight,
      orientation,
    );
  }
  if (overlay.runnerUpRect != null) {
    rebuilt.runnerUpRect = displayRectToAnalysis(
      overlay.runnerUpRect,
      analysisWidth,
      analysisHeight,
      orientation,
    );
  }
  if (overlay.rejected != null) {
    rebuilt.rejected = {
      circle: displayCircleToAnalysis(
        overlay.rejected.circle,
        analysisWidth,
        analysisHeight,
        orientation,
      ),
      reason: overlay.rejected.reason,
    };
  }

  return rebuilt;
}

function applyOverlayDimensions(
  overlay: ScanContourDebug,
  width: number,
  height: number,
): ScanContourDebug {
  return {
    ...overlay,
    imageWidth: width,
    imageHeight: height,
  };
}

/** File pixels are sensor layout (w×h swapped vs display-oriented overlay grid). */
export function areDimensionsSwapped(
  fileWidth: number,
  fileHeight: number,
  refWidth: number,
  refHeight: number,
): boolean {
  return fileWidth === refHeight && fileHeight === refWidth;
}

/** Same aspect ratio and uniform scale (e.g. 3× Retina JPEG vs logical overlay grid). */
export function uniformDisplayScaleFactor(
  fileWidth: number,
  fileHeight: number,
  refWidth: number,
  refHeight: number,
  tolerance = 0.02,
): number | null {
  if (refWidth <= 0 || refHeight <= 0) {
    return null;
  }
  const scaleX = fileWidth / refWidth;
  const scaleY = fileHeight / refHeight;
  if (Math.abs(scaleX - scaleY) > tolerance) {
    return null;
  }
  return scaleX;
}

function syncOverlaysInResult(
  result: CircleScanResult,
  width: number,
  height: number,
): void {
  if (result.scanOverlay != null) {
    result.scanOverlay = applyOverlayDimensions(result.scanOverlay, width, height);
  }
  if (result.contourDebug != null) {
    result.contourDebug = applyOverlayDimensions(result.contourDebug, width, height);
  }
}

/**
 * Oriented bake save: overlay already in orient-up pixel grid from analyzeCircleFromOrientedImage.
 */
export async function syncOverlayToOrientedFile(
  result: CircleScanResult,
  saved: DisplayScanSaveResult,
): Promise<void> {
  const overlay = result.scanOverlay ?? result.contourDebug;
  if (overlay != null) {
    // Keep overlay coords in logical display grid; only align metadata if needed.
    if (
      overlay.imageWidth !== saved.displayWidth ||
      overlay.imageHeight !== saved.displayHeight
    ) {
      syncOverlaysInResult(result, saved.displayWidth, saved.displayHeight);
    }
  }

  const synced = result.scanOverlay ?? result.contourDebug;
  if (__DEV__ && synced != null) {
    logOverlayBuilt(synced);
  }

  if (!__DEV__) {
    return;
  }

  try {
    const { width, height } = await getImageSize(saved.filePath);
    const scale = uniformDisplayScaleFactor(
      width,
      height,
      saved.displayWidth,
      saved.displayHeight,
    );
    logSavedFile({
      filePath: saved.filePath,
      width,
      height,
      expectedWidth: saved.displayWidth,
      expectedHeight: saved.displayHeight,
      mode: 'oriented-bake',
      uniformScale: scale,
    });
    if (scale != null && Math.abs(scale - 1) > 0.02) {
      console.log(
        `[scan overlay] oriented file ${width}×${height} is ${scale.toFixed(2)}× logical grid ${saved.displayWidth}×${saved.displayHeight}`,
      );
    }
  } catch {
    // optional
  }
}

/**
 * Keep overlay in EXIF display space; raw camera JPEG matches RN Image + mapAnalysisPointToDisplay.
 */
export async function syncOverlayToExifFile(
  result: CircleScanResult,
  filePath: string,
  photo: Photo,
): Promise<void> {
  const expected = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );
  syncOverlaysInResult(result, expected.width, expected.height);

  if (!__DEV__) {
    return;
  }

  try {
    const { width, height } = await getImageSize(filePath);
    if (areDimensionsSwapped(width, height, expected.width, expected.height)) {
      console.log(
        `[scan overlay] EXIF file ${width}×${height} (sensor) → display grid ${expected.width}×${expected.height} (orient ${photo.orientation})`,
      );
      return;
    }
    const scale = uniformDisplayScaleFactor(
      width,
      height,
      expected.width,
      expected.height,
    );
    if (scale != null && Math.abs(scale - 1) > 0.02) {
      console.log(
        `[scan overlay] file ${width}×${height} is ${scale.toFixed(2)}× logical grid ${expected.width}×${expected.height}`,
      );
    } else if (scale == null) {
      console.warn(
        `[scan overlay] file ${width}×${height} vs expected ${expected.width}×${expected.height} — aspect mismatch`,
      );
    }
  } catch {
    // getSize optional in dev
  }
}

/**
 * Sync overlay metadata to baked display JPEG dimensions (legacy baked save path).
 */
export async function syncOverlayToDisplayFile(
  result: CircleScanResult,
  saved: DisplayScanSaveResult,
  photo: Photo,
): Promise<void> {
  let fileWidth = saved.displayWidth;
  let fileHeight = saved.displayHeight;

  try {
    const measured = await getImageSize(saved.filePath);
    fileWidth = measured.width;
    fileHeight = measured.height;
  } catch {
    // Use dimensions from save step when getSize fails.
  }

  const expected = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );

  const scale = uniformDisplayScaleFactor(
    fileWidth,
    fileHeight,
    expected.width,
    expected.height,
  );

  if (scale != null) {
    // Overlay coords live in the logical display grid; file may be Retina-scaled.
    syncOverlaysInResult(result, expected.width, expected.height);
    if (__DEV__ && Math.abs(scale - 1) > 0.02) {
      console.log(
        `[scan overlay] baked file ${fileWidth}×${fileHeight} is ${scale.toFixed(2)}× logical grid ${expected.width}×${expected.height} (orient ${photo.orientation})`,
      );
    }
    return;
  }

  if (areDimensionsSwapped(fileWidth, fileHeight, expected.width, expected.height)) {
    syncOverlaysInResult(result, expected.width, expected.height);
    return;
  }

  if (__DEV__) {
    console.warn(
      `[scan overlay] file ${fileWidth}×${fileHeight} vs expected ${expected.width}×${expected.height} (orient ${photo.orientation}) — aspect mismatch`,
    );
  }

  syncOverlaysInResult(result, fileWidth, fileHeight);
}

/** Sensor JPEG fallback: remap overlay to analysis pixel grid. */
export async function syncOverlayToSensorJpegFallback(
  result: CircleScanResult,
  filePath: string,
): Promise<void> {
  for (const key of ['scanOverlay', 'contourDebug'] as const) {
    const overlay = result[key];
    if (overlay == null) {
      continue;
    }
    result[key] = rebuildOverlayForSensorJpeg(overlay);
  }

  try {
    const { width, height } = await getImageSize(filePath);
    const overlay = result.scanOverlay ?? result.contourDebug;
    if (overlay != null) {
      const scale = uniformDisplayScaleFactor(
        width,
        height,
        overlay.analysisWidth,
        overlay.analysisHeight,
      );
      if (scale != null) {
        syncOverlaysInResult(result, overlay.analysisWidth, overlay.analysisHeight);
        return;
      }
    }
    syncOverlaysInResult(result, width, height);
  } catch {
    // Keep sensor analysis dimensions from rebuildOverlayForSensorJpeg.
  }
}
