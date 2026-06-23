import type { Image } from 'react-native-nitro-image';
import type { Photo } from 'react-native-vision-camera';
import {
  getDisplayDimensions,
  type PhotoOrientation,
} from './scanContourDebug';

export type DisplayScanSaveResult = {
  filePath: string;
  displayWidth: number;
  displayHeight: number;
};

function dimensionsSwapped(
  width: number,
  height: number,
  targetWidth: number,
  targetHeight: number,
): boolean {
  return width === targetHeight && height === targetWidth;
}

/**
 * Portrait-from-landscape needs clockwise rotation.
 * Nitro/UIKit positive degrees are counter-clockwise, so use −90 for orient right.
 */
function rotationDegreesForOrientation(orientation: PhotoOrientation): number {
  switch (orientation) {
    case 'right':
      return -90;
    case 'left':
      return 90;
    case 'down':
      return 180;
    case 'up':
    default:
      return 0;
  }
}

async function alignImageToDisplay(
  image: Image,
  displayWidth: number,
  displayHeight: number,
  orientation: PhotoOrientation,
): Promise<Image> {
  if (image.width === displayWidth && image.height === displayHeight) {
    return image;
  }

  if (
    !dimensionsSwapped(image.width, image.height, displayWidth, displayHeight)
  ) {
    return image;
  }

  const degrees = rotationDegreesForOrientation(orientation);
  if (degrees === 0) {
    return image;
  }

  return image.rotateAsync(degrees, false);
}

/**
 * Save display-oriented pixels from toImageAsync().
 * Caller must dispose `image` exactly once after this returns.
 */
export async function saveOrientedScanImage(
  image: Image,
): Promise<DisplayScanSaveResult> {
  const filePath = await image.saveToTemporaryFileAsync('jpg', 88);
  return {
    filePath,
    displayWidth: image.width,
    displayHeight: image.height,
  };
}

/**
 * Save an upright display file whose pixel grid matches overlay display coords.
 * Disposes the working image when done (single ownership).
 */
export async function saveDisplayScanImage(
  photo: Photo,
): Promise<DisplayScanSaveResult> {
  const display = getDisplayDimensions(
    photo.width,
    photo.height,
    photo.orientation,
  );

  let image = await photo.toImageAsync();
  let aligned: Image | null = image;
  try {
    const rotated = await alignImageToDisplay(
      image,
      display.width,
      display.height,
      photo.orientation,
    );
    if (rotated !== image) {
      aligned = rotated;
    }
    const filePath = await aligned.saveToTemporaryFileAsync('jpg', 88);
    return {
      filePath,
      displayWidth: aligned.width,
      displayHeight: aligned.height,
    };
  } finally {
    if (aligned != null && aligned !== image) {
      try {
        aligned.dispose();
      } catch {
        // ignore
      }
    }
    try {
      image.dispose();
    } catch {
      // ignore
    }
  }
}
