import {
  moderateScale,
  moderateVerticalScale,
  scale,
  verticalScale,
} from 'react-native-size-matters';

/**
 * Moderate scale — fonts, padding, border radius (default factor 0.5).
 * Based on a 350dp-wide guideline from react-native-size-matters.
 */
export const ms = (size: number, factor?: number) => moderateScale(size, factor);

/** Horizontal scale — horizontal spacing and widths */
export const s = (size: number) => scale(size);

/** Vertical scale — heights and vertical spacing */
export const vs = (size: number) => verticalScale(size);

/** Moderate vertical scale — image heights, large vertical blocks */
export const mvs = (size: number, factor?: number) =>
  moderateVerticalScale(size, factor);

/**
 * HUD scale — caps growth on Pro Max / large phones so the scan panel
 * stays slim over the viewfinder (factor 0.35 vs default 0.5).
 */
export const hudMs = (size: number) => moderateScale(size, 0.35);

export {
  moderateScale,
  moderateVerticalScale,
  scale,
  verticalScale,
} from 'react-native-size-matters';
