import { Dimensions, StyleSheet, Text, View } from 'react-native';
import React, { useEffect, useMemo } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type {
  LiveScanDetail,
  LiveScanStatus,
  ScreenLidLock,
} from '../vision/liveScanStatus';
import ScanAnalyzingOverlay from './ScanAnalyzingOverlay';
import PhoneLevelIndicator from './PhoneLevelIndicator';
import type { PhoneTiltState } from '../hooks/usePhoneTiltMonitor';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

/** What the guide frame is currently doing — drives the in-frame feedback. */
export type ScanOverlayMode = 'scanning' | 'analyzing' | 'failed';
export type ScanOverlayVariant = 'default' | 'ready' | 'warn';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const GUIDE_SIZE = SCREEN_WIDTH * 0.72;
const CARD_GAP = ms(20);
const CARD_WIDTH = GUIDE_SIZE * 0.5;
const CARD_HEIGHT = CARD_WIDTH / 1.585;
const SCENE_HEIGHT = GUIDE_SIZE + CARD_GAP + CARD_HEIGHT;
const FRAME_RADIUS = ms(16);
/** Anchor frame so lid-zone center = camera ROI center (screen midline). */
const FRAME_TOP = SCREEN_HEIGHT / 2 - GUIDE_SIZE / 2;

type ScanGuideOverlayProps = {
  status?: LiveScanStatus;
  detail?: LiveScanDetail;
  /** Drives what the frame shows: live guidance, analyzing progress, or failure. */
  mode?: ScanOverlayMode;
  /** Live guidance / failure / progress text shown inside the frame. */
  message?: string | null;
  /** Short heading shown above the message (used for failures). */
  title?: string | null;
  /** Colors the frame + message to reflect the feedback state. */
  variant?: ScanOverlayVariant;
  /** OpenCV probe — yellow/green lid circle during alignment. */
  showAccurateLidCircle?: boolean;
  /** Probe locked — green frame, frozen circle, hold-still banner. */
  isLockedCapturing?: boolean;
  /** Live accelerometer — bullseye pill above the guide frame. */
  phoneTilt?: PhoneTiltState | null;
  /**
   * GO state — debounced captureValidated from CameraScan. Pure display:
   * switches the frame to the vivid scanGo green with a one-time pulse.
   */
  goActive?: boolean;
  /**
   * Readiness hold progress 0..1 (heldMs / readyHoldMs), observed from the
   * existing readiness tick. null hides the ring.
   */
  holdProgress?: number | null;
  /**
   * Fallback when readiness gating is config-disabled: fill the ring on a
   * fixed timer matching the burst delay instead of tick progress.
   */
  holdAutoFillMs?: number | null;
};

const DEFAULT_DETAIL: LiveScanDetail = {
  cardFound: false,
  lidFound: false,
  lidCentered: false,
  cardSide: null,
  steady: true,
  previewWidth: 0,
  previewHeight: 0,
  cardLongEdgePx: 0,
  cardSizeRatio: 0,
  effectiveLidDiameterPx: 0,
};

/** Pulsing ring around the cross when the lid is locked (capture-ready). */
const CrossLockPulse = ({ active }: { active: boolean }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (active) {
      progress.value = withRepeat(
        withTiming(1, { duration: 1200, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      );
    } else {
      progress.value = 0;
    }
  }, [active, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.55,
    transform: [{ scale: 0.65 + progress.value * 0.9 }],
  }));

  if (!active) {
    return null;
  }
  return (
    <Animated.View pointerEvents="none" style={[styles.lockPulse, style]} />
  );
};

/**
 * Hold-progress fill — lives inside the "don't move" pill instead of tracing
 * the frame border, so it can never visually double up with the frame's own
 * border. Display-only: fed either by observed readiness-tick progress or a
 * fixed-duration auto fill.
 */
const HoldFillBar = ({
  progress,
  autoFillMs,
}: {
  progress: number | null;
  autoFillMs: number | null;
}) => {
  const fill = useSharedValue(0);

  useEffect(() => {
    if (autoFillMs != null && autoFillMs > 0) {
      fill.value = withTiming(1, {
        duration: autoFillMs,
        easing: Easing.linear,
      });
      return;
    }
    const target = Math.min(1, Math.max(0, progress ?? 0));
    // Slightly longer than the readiness tick so successive updates blend
    // into one continuous sweep; a tracker reset animates visibly back down.
    fill.value = withTiming(target, {
      duration: 220,
      easing: Easing.out(Easing.quad),
    });
  }, [progress, autoFillMs, fill]);

  const style = useAnimatedStyle(() => ({
    width: `${fill.value * 100}%`,
  }));

  return (
    <View style={styles.holdFillTrack}>
      <Animated.View style={[styles.holdFillBar, style]} />
    </View>
  );
};

/** Single celebratory pulse fired once when the GO state is entered. */
const GoEntryPulse = () => {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withSequence(
      withTiming(1, { duration: 260, easing: Easing.out(Easing.ease) }),
      withTiming(0, { duration: 420, easing: Easing.in(Easing.ease) }),
    );
  }, [pulse]);

  const style = useAnimatedStyle(() => ({
    opacity: pulse.value * 0.55,
    transform: [{ scale: 1 + pulse.value * 0.035 }],
  }));

  return <Animated.View pointerEvents="none" style={[styles.goPulse, style]} />;
};

/** Prominent hold-still banner — sits above the frozen circle, not on it. */
export const LockedCapturingBanner = ({
  message,
  top,
  left,
  width,
}: {
  message: string;
  top: number;
  left: number;
  width: number;
}) => {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [pulse]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + pulse.value * 0.25,
    transform: [{ scale: 1 + pulse.value * 0.02 }],
  }));

  return (
    <View
      style={[styles.lockedBannerWrap, { top, left, width }]}
      pointerEvents="none"
    >
      <Animated.View style={[styles.lockedBannerGlow, glowStyle]} />
      <View style={styles.lockedBanner}>
        <Text style={styles.lockedBannerText}>{message}</Text>
      </View>
    </View>
  );
};

type LidCenterCrossProps = {
  lidFound: boolean;
  lidCentered: boolean;
  locked: boolean;
  showDetectedCircle: boolean;
  message: string;
  variant: ScanOverlayVariant;
  holdProgress?: number | null;
  holdAutoFillMs?: number | null;
};

/** Animated alignment hint — draws the eye to center the cross. */
const AlignCrossHint = ({
  message,
  variant,
}: {
  message: string;
  variant: ScanOverlayVariant;
}) => {
  const bob = useSharedValue(0);
  const ring = useSharedValue(0);
  const enter = useSharedValue(0);

  useEffect(() => {
    enter.value = 0;
    enter.value = withSpring(1, { damping: 10, stiffness: 170 });
    bob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    ring.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );
  }, [bob, enter, message, ring]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: (1 - ring.value) * 0.6,
    transform: [{ scale: 0.75 + ring.value * 0.45 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + bob.value * 0.3,
    transform: [{ scale: 1 + bob.value * 0.06 }],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: 0.88 + bob.value * 0.12,
    transform: [
      { translateY: -3 + bob.value * 6 },
      { scale: (0.94 + enter.value * 0.06) * (0.98 + bob.value * 0.04) },
    ],
  }));

  return (
    <View style={styles.crossHintWrap} pointerEvents="none">
      <Animated.View
        style={[
          styles.alignHintRing,
          variant === 'warn' && styles.alignHintRingWarn,
          ringStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.alignHintGlow,
          variant === 'warn' && styles.alignHintGlowWarn,
          glowStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.crossHintPill,
          styles.alignHintPill,
          variant === 'ready' && styles.crossHintPillReady,
          variant === 'warn' && styles.crossHintPillWarn,
          pillStyle,
        ]}
      >
        <Text style={styles.alignHintText}>{message}</Text>
      </Animated.View>
    </View>
  );
};

/** Animated hold-still pill — replaces the alignment hint when capture is locked. */
const HoldStillCrossHint = ({
  message,
  holdProgress = null,
  holdAutoFillMs = null,
}: {
  message: string;
  holdProgress?: number | null;
  holdAutoFillMs?: number | null;
}) => {
  const enter = useSharedValue(0);
  const glowA = useSharedValue(0);
  const glowB = useSharedValue(0);
  const heartbeat = useSharedValue(0);

  useEffect(() => {
    enter.value = 0;
    enter.value = withSpring(1, { damping: 7, stiffness: 240 });
    glowA.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    glowB.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 550 }),
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    heartbeat.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) }),
        withTiming(0.25, { duration: 100 }),
        withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 880, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [enter, glowA, glowB, heartbeat, message]);

  const glowAStyle = useAnimatedStyle(() => ({
    opacity: 0.22 + glowA.value * 0.45,
    transform: [{ scale: 1 + glowA.value * 0.14 }],
  }));

  const glowBStyle = useAnimatedStyle(() => ({
    opacity: 0.12 + glowB.value * 0.35,
    transform: [{ scale: 1.08 + glowB.value * 0.2 }],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: (0.88 + enter.value * 0.12) * (1 + heartbeat.value * 0.045),
      },
    ],
  }));

  return (
    <View style={styles.crossHintWrap} pointerEvents="none">
      <Animated.View style={[styles.holdStillGlowOuter, glowBStyle]} />
      <Animated.View style={[styles.holdStillGlow, glowAStyle]} />
      <Animated.View style={[styles.holdStillPill, pillStyle]}>
        <Text style={styles.holdStillText}>{message}</Text>
        {holdProgress != null || holdAutoFillMs != null ? (
          <HoldFillBar progress={holdProgress} autoFillMs={holdAutoFillMs} />
        ) : null}
      </Animated.View>
    </View>
  );
};

const LidCenterCross = ({
  lidFound,
  lidCentered,
  locked,
  showDetectedCircle,
  message,
  variant,
  holdProgress = null,
  holdAutoFillMs = null,
}: LidCenterCrossProps) => {
  const lineStyle = [
    styles.crossLine,
    lidFound && styles.crossLineFound,
    lidCentered && styles.crossLineCentered,
    locked && styles.crossLineLocked,
  ];
  const dotStyle = [
    styles.crossDot,
    lidFound && styles.crossDotFound,
    lidCentered && styles.crossDotCentered,
    locked && styles.crossDotLocked,
  ];

  const isAlignHint = !locked && message === SCAN_GUIDE_COPY.crossCenterHint;

  return (
    <View style={styles.crossStack}>
      <View style={styles.crosshair}>
        <CrossLockPulse active={locked && !showDetectedCircle} />
        <View style={[styles.crossHorizontal, lineStyle]} />
        <View style={[styles.crossVertical, lineStyle]} />
        <View style={dotStyle} />
      </View>
      {/* Absolutely anchored below the crosshair so changing the text length
          never reflows and shifts the cross from the frame center. */}
      {locked ? (
        <HoldStillCrossHint
          message={message}
          holdProgress={holdProgress}
          holdAutoFillMs={holdAutoFillMs}
        />
      ) : isAlignHint ? (
        <AlignCrossHint message={message} variant={variant} />
      ) : (
        <View style={styles.crossHintWrap} pointerEvents="none">
          <View
            style={[
              styles.crossHintPill,
              variant === 'ready' && styles.crossHintPillReady,
              variant === 'warn' && styles.crossHintPillWarn,
            ]}
          >
            <Text style={styles.crossHintText}>{message}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const ScanGuideOverlay = ({
  status = 'searching',
  detail = DEFAULT_DETAIL,
  mode = 'scanning',
  message = null,
  title = null,
  variant = 'default',
  showAccurateLidCircle = false,
  isLockedCapturing = false,
  phoneTilt = null,
  goActive = false,
  holdProgress = null,
  holdAutoFillMs = null,
}: ScanGuideOverlayProps) => {
  const isAnalyzing = mode === 'analyzing';
  const isFailed = mode === 'failed';
  const isScanning = mode === 'scanning';

  const isReady = isScanning && (status === 'ready' || isLockedCapturing);
  const isGo = isReady && goActive;
  const isWarn =
    isScanning &&
    (status === 'too_far' || status === 'too_close' || status === 'lid_only');
  const isPartial =
    isScanning &&
    !isReady &&
    !isWarn &&
    detail.cardFound &&
    detail.lidFound &&
    (status === 'align' || status === 'card_only');

  const frameStyle = useMemo(() => {
    if (isAnalyzing) {
      return styles.sceneFrameReady;
    }
    if (isFailed) {
      return styles.sceneFrameWarn;
    }
    if (isGo) {
      return styles.sceneFrameGo;
    }
    if (isReady) {
      return styles.sceneFrameReady;
    }
    if (isWarn) {
      return styles.sceneFrameWarn;
    }
    if (isPartial) {
      return styles.sceneFramePartial;
    }
    return styles.sceneFrameNeutral;
  }, [isAnalyzing, isFailed, isGo, isReady, isWarn, isPartial]);

  const crossMessage = isReady
    ? SCAN_GUIDE_COPY.holdStillDontMove
    : message ?? SCAN_GUIDE_COPY.crossCenterHint;
  const showGapLabel =
    isScanning && detail.cardFound && detail.lidFound && !isLockedCapturing;

  const showLidCircle = isScanning && showAccurateLidCircle;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={[styles.topMask, { height: FRAME_TOP }]}>
        {isScanning && phoneTilt != null ? (
          <PhoneLevelIndicator tilt={phoneTilt} />
        ) : null}
      </View>

      <View style={styles.middleRow}>
        <View style={styles.sideMask} />
        <View style={styles.guideWrap}>
          <View style={[styles.sceneFrame, frameStyle]}>
            {(isReady && !isGo) || isAnalyzing ? (
              <View style={styles.framePulse} />
            ) : null}
            {isGo ? <GoEntryPulse /> : null}

            {isAnalyzing ? (
              <View style={styles.centerFill}>
                <ScanAnalyzingOverlay label={message ?? undefined} compact />
              </View>
            ) : isFailed ? (
              <View style={styles.centerFill}>
                <View style={[styles.statusCard, styles.statusCardWarn]}>
                  <View style={styles.statusIconWrap}>
                    <Text style={styles.statusIcon}>!</Text>
                  </View>
                  {title ? (
                    <Text style={styles.statusTitle}>{title}</Text>
                  ) : null}
                  {message ? (
                    <Text style={styles.statusMessage}>{message}</Text>
                  ) : null}
                  <Text style={styles.statusActionHint}>
                    {SCAN_GUIDE_COPY.failureRetryHint}
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.lidZone}>
                  <LidCenterCross
                    lidFound={detail.lidFound}
                    lidCentered={detail.lidCentered}
                    locked={isReady}
                    showDetectedCircle={showLidCircle}
                    message={crossMessage}
                    variant={variant}
                    holdProgress={isGo ? holdProgress : null}
                    holdAutoFillMs={isGo ? holdAutoFillMs : null}
                  />
                </View>

                <View style={styles.zoneDividerRow}>
                  {showGapLabel ? (
                    <Text style={styles.gapZoneLabel}>
                      {SCAN_GUIDE_COPY.gapZoneLabel}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.cardZone}>
                  {!detail.cardFound && detail.lidFound ? (
                    <View style={styles.cardHintPill}>
                      <Text style={styles.cardHintText}>
                        {SCAN_GUIDE_COPY.cardZoneDistanceHint}
                      </Text>
                    </View>
                  ) : null}
                  <Text
                    style={[
                      styles.zoneLabel,
                      detail.cardFound && styles.zoneLabelFound,
                    ]}
                  >
                    card
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>
        <View style={styles.sideMask} />
      </View>

      <View style={styles.bottomMask} />
    </View>
  );
};

export const AccurateLidCircleOverlay = ({
  lock,
  lockedCapture = false,
}: {
  lock: ScreenLidLock;
  /** Frozen green circle during locked capture — no live tracking pill. */
  lockedCapture?: boolean;
  lockedMessage?: string;
}) => {
  const agreed = lockedCapture || lock.liveProbeAgree === true;
  const strokeColor = agreed ? colors.primary : colors.warning;

  if (lockedCapture) {
    return (
      <View pointerEvents="none" style={styles.detectedLidCircleLayer}>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
          <Circle
            cx={lock.cx}
            cy={lock.cy}
            r={lock.radiusPx}
            stroke={colors.primary}
            strokeWidth={ms(4)}
            fill="rgba(122, 158, 135, 0.14)"
          />
        </Svg>
      </View>
    );
  }

  const labelParts: string[] = [];
  if (!agreed && lock.source === 'probe') {
    labelParts.push(SCAN_GUIDE_COPY.liveProbeMismatchHint);
  } else if (lock.diameterMm != null) {
    labelParts.push(`~${lock.diameterMm.toFixed(0)} mm`);
  }
  const label = labelParts.join(' · ');
  const showPill = label.length > 0;
  const pillWidth = ms(180);
  const pillTop = Math.max(
    ms(56),
    Math.min(SCREEN_HEIGHT - ms(100), lock.cy - lock.radiusPx - ms(40)),
  );
  const pillLeft = Math.max(
    ms(8),
    Math.min(SCREEN_WIDTH - pillWidth - ms(8), lock.cx - pillWidth / 2),
  );

  return (
    <View pointerEvents="none" style={styles.detectedLidCircleLayer}>
      <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
        <Circle
          cx={lock.cx}
          cy={lock.cy}
          r={lock.radiusPx}
          stroke={strokeColor}
          strokeWidth={ms(agreed ? 3.5 : 2.5)}
          strokeDasharray={agreed ? undefined : `${ms(8)} ${ms(6)}`}
          fill={
            agreed ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.04)'
          }
        />
      </Svg>
      {showPill ? (
        <View
          style={[
            styles.lidGuidePill,
            {
              top: pillTop,
              left: pillLeft,
              width: pillWidth,
              borderColor: agreed ? colors.primary : colors.warning,
            },
          ]}
        >
          <Text style={styles.lidGuidePillText} numberOfLines={2}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default ScanGuideOverlay;

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 5,
  },
  detectedLidCircleLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 8,
    elevation: 8,
  },
  lidGuidePill: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(5),
    paddingHorizontal: ms(10),
    borderRadius: ms(14),
    borderWidth: 1.5,
    alignItems: 'center',
  },
  lidGuidePillText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(14),
  },
  topMask: {
    backgroundColor: colors.cameraScrim,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: ms(10),
  },
  distancePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: ms(8),
    paddingHorizontal: ms(16),
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
  },
  distancePillText: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.text,
  },
  middleRow: {
    flexDirection: 'row',
    height: SCENE_HEIGHT,
  },
  sideMask: {
    flex: 1,
    backgroundColor: colors.cameraScrim,
  },
  guideWrap: {
    width: GUIDE_SIZE,
    height: SCENE_HEIGHT,
  },
  sceneFrame: {
    flex: 1,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(3),
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  framePulse: {
    ...StyleSheet.absoluteFill,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(2),
    borderColor: colors.primaryLight,
    opacity: 0.55,
    margin: ms(-6),
  },
  lidZone: {
    height: GUIDE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossStack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossHintWrap: {
    position: 'absolute',
    top: -ms(100),
    // half the crosshair height (32) + gap (10) — places the pill just below it.
    // marginTop: ms(42),

    alignItems: 'center',
    width: '100%',
    alignSelf: 'center',
    marginHorizontal: 'auto',
    // left: 0,
    // right: 0,
  },
  crossHintPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: GUIDE_SIZE * 0.88,
  },
  crossHintPillReady: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
  },
  crossHintPillWarn: {
    borderColor: colors.warning,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
  },
  crossHintText: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(15),
  },
  alignHintRing: {
    position: 'absolute',
    width: ms(200),
    height: ms(44),
    borderRadius: ms(22),
    borderWidth: 2,
    borderColor: colors.primaryLight,
    backgroundColor: 'transparent',
  },
  alignHintRingWarn: {
    borderColor: colors.warningMuted,
  },
  alignHintGlow: {
    position: 'absolute',
    top: ms(2),
    left: ms(12),
    right: ms(12),
    bottom: ms(2),
    borderRadius: ms(20),
    backgroundColor: colors.primary,
  },
  alignHintGlowWarn: {
    backgroundColor: colors.warning,
  },
  alignHintPill: {
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.22,
    shadowRadius: ms(8),
    elevation: 4,
  },
  alignHintText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.primaryDark,
    textAlign: 'center',
    lineHeight: ms(17),
  },
  holdStillGlowOuter: {
    position: 'absolute',
    top: -ms(4),
    left: ms(4),
    right: ms(4),
    bottom: -ms(4),
    borderRadius: ms(26),
    backgroundColor: colors.primaryLight,
  },
  holdStillGlow: {
    position: 'absolute',
    top: ms(2),
    left: ms(8),
    right: ms(8),
    bottom: ms(2),
    borderRadius: ms(22),
    backgroundColor: colors.primary,
  },
  holdStillPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.99)',
    paddingVertical: ms(10),
    paddingHorizontal: ms(16),
    borderRadius: ms(22),
    borderWidth: 2.5,
    borderColor: colors.primary,
    maxWidth: GUIDE_SIZE * 0.92,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: ms(3) },
    shadowOpacity: 0.28,
    shadowRadius: ms(10),
    elevation: 6,
  },
  holdFillTrack: {
    marginTop: ms(6),
    width: ms(96),
    height: ms(4),
    borderRadius: ms(2),
    backgroundColor: colors.primaryMuted,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  holdFillBar: {
    height: '100%',
    borderRadius: ms(2),
    backgroundColor: colors.scanGo,
  },
  holdStillText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
    textAlign: 'center',
    lineHeight: ms(20),
  },
  centerFill: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(20),
  },
  statusCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: ms(16),
    paddingVertical: ms(18),
    paddingHorizontal: ms(20),
    borderWidth: 1.5,
    gap: ms(8),
    maxWidth: GUIDE_SIZE * 0.92,
    alignItems: 'center',
  },
  statusCardWarn: {
    borderColor: colors.warning,
  },
  statusIconWrap: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: 'rgba(255, 152, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  statusIcon: {
    fontFamily: fonts.semiBold,
    fontSize: ms(20),
    color: colors.warning,
    lineHeight: ms(24),
  },
  statusTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(20),
  },
  statusMessage: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(19),
  },
  statusActionHint: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: ms(16),
    marginTop: ms(4),
  },
  lockedBannerWrap: {
    position: 'absolute',
    zIndex: 9,
  },
  lockedBannerGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ms(16),
    backgroundColor: colors.primary,
  },
  lockedBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    paddingVertical: ms(12),
    paddingHorizontal: ms(16),
    borderRadius: ms(14),
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: ms(4) },
    shadowOpacity: 0.25,
    shadowRadius: ms(12),
    elevation: 8,
  },
  lockedBannerText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(21),
  },
  crosshair: {
    width: ms(64),
    height: ms(64),
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossLine: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: ms(1),
  },
  crossLineFound: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  crossLineCentered: {
    backgroundColor: colors.primaryLight,
  },
  crossHorizontal: {
    width: ms(64),
    height: ms(2.5),
  },
  crossVertical: {
    width: ms(2.5),
    height: ms(64),
  },
  crossDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  crossDotFound: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  crossDotCentered: {
    backgroundColor: colors.primaryLight,
  },
  crossLineLocked: {
    backgroundColor: colors.primary,
  },
  crossLineHold: {
    backgroundColor: colors.warning,
  },
  crossDotLocked: {
    backgroundColor: colors.primary,
  },
  crossDotHold: {
    backgroundColor: colors.warning,
  },
  lockPulse: {
    position: 'absolute',
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    borderWidth: ms(2),
    borderColor: colors.primary,
  },
  lockPulseHold: {
    borderColor: colors.warning,
  },
  framePulseHold: {
    ...StyleSheet.absoluteFill,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(2),
    borderColor: colors.warning,
    opacity: 0.45,
    margin: ms(-6),
  },
  zoneDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: CARD_GAP,
    paddingHorizontal: ms(12),
    gap: ms(6),
  },
  gapZoneLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  zoneDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    maxWidth: ms(48),
  },
  zoneDividerLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.2,
    textAlign: 'center',
    maxWidth: ms(72),
  },
  cardZone: {
    height: CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(6),
  },
  cardHintPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(5),
    paddingHorizontal: ms(10),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: GUIDE_SIZE * 0.92,
  },
  cardHintText: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(14),
  },
  zoneLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  zoneLabelFound: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  sceneFrameNeutral: {
    borderColor: 'rgba(255, 255, 255, 0.88)',
  },
  sceneFramePartial: {
    borderColor: colors.primaryLight,
    borderWidth: ms(3.5),
  },
  sceneFrameReady: {
    borderColor: colors.primary,
    borderWidth: ms(4),
  },
  sceneFrameGo: {
    borderColor: colors.scanGo,
    borderWidth: ms(4),
  },
  goPulse: {
    ...StyleSheet.absoluteFill,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(3),
    borderColor: colors.scanGo,
    backgroundColor: colors.scanGoLight,
  },
  sceneFrameWarn: {
    borderColor: colors.warning,
    borderWidth: ms(4),
  },
  bottomMask: {
    flex: 1,
    backgroundColor: colors.cameraScrim,
  },
});
