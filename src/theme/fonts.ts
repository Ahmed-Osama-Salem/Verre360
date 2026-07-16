import { Platform } from 'react-native';

/**
 * Android resolves fonts by asset file name (e.g. `Inter_18pt-SemiBold.ttf`).
 * iOS resolves fonts by PostScript name (`name` table ID 6), which drops the
 * underscore before the weight suffix (e.g. `Inter18pt-SemiBold`).
 */
const iosNames = {
  light: 'Inter18pt-Light',
  regular: 'Inter18pt-Regular',
  medium: 'Inter18pt-Medium',
  semiBold: 'Inter18pt-SemiBold',
  bold: 'Inter18pt-Black',
  black: 'Inter18pt-Black',
  extraBold: 'Inter18pt-ExtraBold',
  thin: 'Inter18pt-Thin',
} as const;

const androidNames = {
  light: 'Inter_18pt-Light',
  regular: 'Inter_18pt-Regular',
  medium: 'Inter_18pt-Medium',
  semiBold: 'Inter_18pt-SemiBold',
  bold: 'Inter_18pt-Black',
  black: 'Inter_18pt-Black',
  extraBold: 'Inter_18pt-ExtraBold',
  thin: 'Inter_18pt-Thin',
} as const;

export const fonts = Platform.OS === 'ios' ? iosNames : androidNames;

export type FontName = (typeof fonts)[keyof typeof fonts];
