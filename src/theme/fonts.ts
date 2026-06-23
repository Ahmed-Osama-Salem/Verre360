/**
 * Cormorant Garamond — use file names (no extension) as fontFamily.
 * Do not combine fontFamily with fontWeight; pick the matching face below.
 */
export const fonts = {
  light: 'CormorantGaramond-Light',
  lightItalic: 'CormorantGaramond-LightItalic',
  regular: 'CormorantGaramond-Regular',
  italic: 'CormorantGaramond-Italic',
  medium: 'CormorantGaramond-Medium',
  mediumItalic: 'CormorantGaramond-MediumItalic',
  semiBold: 'CormorantGaramond-SemiBold',
  semiBoldItalic: 'CormorantGaramond-SemiBoldItalic',
  bold: 'CormorantGaramond-Bold',
  boldItalic: 'CormorantGaramond-BoldItalic',
} as const;

export type FontName = (typeof fonts)[keyof typeof fonts];
