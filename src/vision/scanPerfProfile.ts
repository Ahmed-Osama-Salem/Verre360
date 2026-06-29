import { Platform } from 'react-native';
import { CommonResolutions } from 'react-native-vision-camera';
import type { Size } from 'react-native-vision-camera';

/**
 * Platform-specific scan performance tuning.
 * Android low/mid devices struggle with FHD capture + live frames + OpenCV on JS.
 */
const isAndroid = Platform.OS === 'android';

export const SCAN_PERF = {
  /** True when Android perf overrides are active. */
  isAndroidPerfMode: isAndroid,

  photoTargetResolution: (isAndroid
    ? CommonResolutions.HD_4_3
    : CommonResolutions.FHD_4_3) as Size,
  photoQuality: isAndroid ? 0.85 : 0.9,

  /** OpenCV resize cap — keep 800 so card/lid detection stays reliable. */
  maxAnalysisDimension: 800,

  /** Live Y-plane worklet — slower cadence + smaller subsample on Android. */
  liveFrameIntervalMs: isAndroid ? 650 : 500,
  liveMaxProcessDim: isAndroid ? 280 : 320,

  /** Background probe scheduler in CameraScan. */
  probeTickIntervalMs: isAndroid ? 500 : 400,
  probeIntervalMs: isAndroid ? 1200 : 1000,
  probeIntervalMsAccelerated: isAndroid ? 800 : 750,
  maxProbeShots: isAndroid ? 8 : 10,

  /** Session timeout — slower devices need more probe attempts. */
  antiLockoutMs: isAndroid ? 25000 : 15000,

  /** Lid circle overlay refresh — lower FPS on Android. */
  lidGuideTickMs: isAndroid ? 66 : 40,

  /** Animated edge glow is costly on older Mali GPUs. */
  enableScanAura: !isAndroid,
} as const;
