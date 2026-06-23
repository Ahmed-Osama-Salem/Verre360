import type { Photo } from 'react-native-vision-camera';
import type { Image } from 'react-native-nitro-image';
import type { ScanContourDebug } from './scanContourDebug';
import {
  getDisplayDimensions,
  mapAnalysisPointToDisplay,
} from './scanContourDebug';

const TAG = '[scan-overlay]';

function fmtDims(w: number, h: number): string {
  return `${w}×${h}`;
}

export function logPhotoCapture(photo: Photo): void {
  if (!__DEV__) {
    return;
  }
  const display = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );
  console.log(
    `${TAG} capture sensor=${fmtDims(photo.width, photo.height)} ` +
      `orient=${photo.orientation} expectedDisplay=${fmtDims(display.width, display.height)} ` +
      `format=${photo.containerFormat ?? 'unknown'}`,
  );
}

export function logOrientedImage(
  image: Image,
  expected?: { width: number; height: number },
  label = 'toImageAsync',
): void {
  if (!__DEV__) {
    return;
  }
  const actual = fmtDims(image.width, image.height);
  if (expected == null) {
    console.log(`${TAG} ${label}=${actual}`);
    return;
  }
  const exp = fmtDims(expected.width, expected.height);
  const match =
    image.width === expected.width && image.height === expected.height
      ? 'ok'
      : image.width === expected.height && image.height === expected.width
        ? 'swapped'
        : 'MISMATCH';
  console.log(`${TAG} ${label}=${actual} expected=${exp} match=${match}`);
  if (match === 'MISMATCH') {
    console.warn(
      `${TAG} toImageAsync pixels do not match EXIF display grid — overlay alignment may fail`,
    );
  }
}

export function logAnalysisPath(path: 'oriented-raw' | 'jpeg-bytes' | 'raw-fallback'): void {
  if (!__DEV__) {
    return;
  }
  console.log(`${TAG} analysisPath=${path}`);
}

export function logRawPixelBuffer(
  rawWidth: number,
  rawHeight: number,
  imageWidth: number,
  imageHeight: number,
  overlayOrientation: string,
  captureOrientation: string,
): void {
  if (!__DEV__) {
    return;
  }
  const raw = fmtDims(rawWidth, rawHeight);
  const image = fmtDims(imageWidth, imageHeight);
  const layout =
    rawWidth === imageWidth && rawHeight === imageHeight
      ? 'display-aligned'
      : rawWidth === imageHeight && rawHeight === imageWidth
        ? 'sensor-buffer'
        : 'unknown';
  console.log(
    `${TAG} rawBuffer=${raw} image=${image} layout=${layout} ` +
      `action=${overlayOrientation} captureOrient=${captureOrientation}`,
  );
}

export function logOverlayBuilt(
  overlay: ScanContourDebug,
  extra?: { analysisCx?: number; analysisCy?: number },
): void {
  if (!__DEV__) {
    return;
  }
  const lines = [
    `${TAG} overlay grid=${fmtDims(overlay.imageWidth, overlay.imageHeight)}`,
    `analysis=${fmtDims(overlay.analysisWidth, overlay.analysisHeight)}`,
    `orient=${overlay.orientation}`,
    `chosen=(${overlay.chosen.cx.toFixed(1)},${overlay.chosen.cy.toFixed(1)})`,
    `r=${overlay.chosen.radius.toFixed(1)}`,
    `roi=(${overlay.roi.x.toFixed(0)},${overlay.roi.y.toFixed(0)} ${overlay.roi.width.toFixed(0)}×${overlay.roi.height.toFixed(0)})`,
  ];
  if (extra?.analysisCx != null && extra?.analysisCy != null) {
    const mapped = mapAnalysisPointToDisplay(
      extra.analysisCx,
      extra.analysisCy,
      overlay.analysisWidth,
      overlay.analysisHeight,
      overlay.orientation,
    );
    lines.push(
      `analysisCenter=(${extra.analysisCx.toFixed(1)},${extra.analysisCy.toFixed(1)})`,
      `mapped=(${mapped.x.toFixed(1)},${mapped.y.toFixed(1)})`,
    );
  }
  console.log(lines.join(' · '));
}

export function logSavedFile(args: {
  filePath: string;
  width: number;
  height: number;
  expectedWidth: number;
  expectedHeight: number;
  mode: 'oriented-bake' | 'exif-raw' | 'sensor-fallback';
  uniformScale?: number | null;
}): void {
  if (!__DEV__) {
    return;
  }
  let match: string;
  if (
    args.uniformScale != null &&
    Math.abs(args.uniformScale - 1) > 0.02
  ) {
    match = `${args.uniformScale.toFixed(2)}×`;
  } else if (
    args.width === args.expectedWidth &&
    args.height === args.expectedHeight
  ) {
    match = 'exact';
  } else if (
    args.width === args.expectedHeight &&
    args.height === args.expectedWidth
  ) {
    match = 'swapped';
  } else {
    match = 'mismatch';
  }
  console.log(
    `${TAG} saved mode=${args.mode} file=${fmtDims(args.width, args.height)} ` +
      `expected=${fmtDims(args.expectedWidth, args.expectedHeight)} match=${match} ` +
      `…${args.filePath.slice(-48)}`,
  );
}

export function logOverlayRender(args: {
  overlayGrid: { w: number; h: number };
  fileSize: { w: number; h: number } | null;
  fileDimsSwapped: boolean;
  fileScale: number | null;
  coordScale: number;
  contain: { scale: number; offsetX: number; offsetY: number; drawW: number; drawH: number };
  chosen: { cx: number; cy: number; radius: number };
  screen: { x: number; y: number; r: number };
  orientation: string;
}): void {
  if (!__DEV__) {
    return;
  }
  console.log(
    `${TAG} render overlay=${fmtDims(args.overlayGrid.w, args.overlayGrid.h)} ` +
      `file=${args.fileSize ? fmtDims(args.fileSize.w, args.fileSize.h) : '?'} ` +
      `orient=${args.orientation} swapped=${args.fileDimsSwapped} ` +
      `fileScale=${args.fileScale?.toFixed(3) ?? 'n/a'} coordScale=${args.coordScale.toFixed(3)} ` +
      `contain scale=${args.contain.scale.toFixed(4)} offset=(${args.contain.offsetX.toFixed(1)},${args.contain.offsetY.toFixed(1)}) ` +
      `draw=${args.contain.drawW.toFixed(1)}×${args.contain.drawH.toFixed(1)} ` +
      `chosen=(${args.chosen.cx.toFixed(0)},${args.chosen.cy.toFixed(0)}) ` +
      `screen=(${args.screen.x.toFixed(1)},${args.screen.y.toFixed(1)}) r=${args.screen.r.toFixed(1)}`,
  );
}
