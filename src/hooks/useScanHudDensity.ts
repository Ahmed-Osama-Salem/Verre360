import { useWindowDimensions } from 'react-native';

/** Layout density for the live scan HUD — tuned for iPhone SE through Pro Max. */
export type ScanHudDensity = 'tight' | 'compact' | 'regular';

/**
 * iPhone 13 ≈ 844pt, Pro Max / 17-line ≈ 932pt+.
 * Almost all phones use compact; only very tall layouts get regular.
 */
export function useScanHudDensity(): ScanHudDensity {
  const { height } = useWindowDimensions();
  if (height <= 700) {
    return 'tight';
  }
  if (height <= 932) {
    return 'compact';
  }
  return 'regular';
}

/** Scan HUD stays slim on all phones — only the largest get full labels. */
export function isHudMinimal(density: ScanHudDensity): boolean {
  return density !== 'regular';
}
