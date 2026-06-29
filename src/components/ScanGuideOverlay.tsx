import { Dimensions, StyleSheet, Text, View } from 'react-native';
import React, { useEffect, useMemo } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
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
  /** Hide the distance pill when top scan banner is showing feedback. */
  compactTop?: boolean;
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
  /** Burst photos in progress — show capturing chip. */
  isBurstCapturing?: boolean;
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
  effectiveLidDiameterPx: 0,
};

type ChipProps = {
  label: string;
  active: boolean;
};

const Chip = ({ label, active }: ChipProps) => (
  <View style={[styles.chip, active && styles.chipActive]}>
    <View style={[styles.chipDot, active && styles.chipDotActive]}>
      {active ? <Text style={styles.chipCheck}>✓</Text> : null}
    </View>
    <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
      {label}
    </Text>
  </View>
);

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

type DistanceCue = 'closer' | 'back';

const ARROW_BOUNCE_PX = ms(7);

/** Bouncing chevron above the cross telling the user which way to move. */
const DistanceArrow = ({ cue }: { cue: DistanceCue }) => {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 620, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 620, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [t]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.6 + t.value * 0.4,
    transform: [{ translateY: (cue === 'closer' ? 1 : -1) * t.value * ARROW_BOUNCE_PX }],
  }));

  return (
    <Animated.Text style={[styles.distanceArrow, style]}>
      {cue === 'closer' ? '⌄' : '⌃'}
    </Animated.Text>
  );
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
  hideHint: boolean;
  message: string;
  variant: ScanOverlayVariant;
  distanceCue: DistanceCue | null;
};

const LidCenterCross = ({
  lidFound,
  lidCentered,
  locked,
  showDetectedCircle,
  hideHint,
  message,
  variant,
  distanceCue,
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

  return (
    <View style={styles.crossStack}>
      {distanceCue != null ? (
        <View style={styles.distanceArrowWrap} pointerEvents="none">
          <DistanceArrow cue={distanceCue} />
        </View>
      ) : null}
      <View style={styles.crosshair}>
        <CrossLockPulse active={locked && !showDetectedCircle} />
        <View style={[styles.crossHorizontal, lineStyle]} />
        <View style={[styles.crossVertical, lineStyle]} />
        <View style={dotStyle} />
      </View>
      {/* Absolutely anchored below the crosshair so changing the text length
          never reflows and shifts the cross from the frame center. */}
      {!hideHint ? (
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
      ) : null}
    </View>
  );
};

const ScanGuideOverlay = ({
  status = 'searching',
  detail = DEFAULT_DETAIL,
  compactTop = false,
  mode = 'scanning',
  message = null,
  title = null,
  variant = 'default',
  showAccurateLidCircle = false,
  isLockedCapturing = false,
  isBurstCapturing = false,
}: ScanGuideOverlayProps) => {
  const isAnalyzing = mode === 'analyzing';
  const isFailed = mode === 'failed';
  const isScanning = mode === 'scanning';

  const isReady =
    isScanning && (status === 'ready' || isLockedCapturing);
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
  }, [isAnalyzing, isFailed, isReady, isWarn, isPartial]);

  const crossMessage = message ?? SCAN_GUIDE_COPY.crossCenterHint;
  const distanceCue: DistanceCue | null =
    isScanning && status === 'too_far'
      ? 'closer'
      : isScanning && status === 'too_close'
      ? 'back'
      : null;

  const showLidCircle = isScanning && showAccurateLidCircle;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={[styles.topMask, { height: FRAME_TOP }]}>
        {!compactTop ? (
          <View style={styles.distancePill}>
            <Text style={styles.distancePillText}>
              {SCAN_GUIDE_COPY.cameraDistancePill}
            </Text>
          </View>
        ) : null}
        {isScanning ? (
          <View style={styles.chipRow}>
            <Chip label="Card detected" active={detail.cardFound} />
            <Chip label="Lid detected" active={detail.lidFound} />
            {isBurstCapturing ? (
              <Chip label={SCAN_GUIDE_COPY.capturingChip} active />
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.middleRow}>
        <View style={styles.sideMask} />
        <View style={styles.guideWrap}>
          <View style={[styles.sceneFrame, frameStyle]}>
            {isReady || isAnalyzing ? <View style={styles.framePulse} /> : null}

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
                    hideHint={isLockedCapturing}
                    message={crossMessage}
                    variant={variant}
                    distanceCue={distanceCue}
                  />
                </View>

                <View style={styles.zoneDividerRow} />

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
    Math.min(
      SCREEN_HEIGHT - ms(100),
      lock.cy - lock.radiusPx - ms(40),
    ),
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
            agreed
              ? 'rgba(255, 255, 255, 0.1)'
              : 'rgba(255, 255, 255, 0.04)'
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
    paddingBottom: ms(14),
    gap: ms(10),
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
  chipRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  chipActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: colors.primary,
  },
  chipDot: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDotActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipCheck: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: colors.white,
    lineHeight: ms(12),
  },
  chipLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: 'rgba(255, 255, 255, 0.92)',
  },
  chipLabelActive: {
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
  distanceArrowWrap: {
    position: 'absolute',
    bottom: '50%',
    marginBottom: ms(40),
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  distanceArrow: {
    fontSize: ms(30),
    lineHeight: ms(30),
    color: colors.primaryLight,
    fontFamily: fonts.bold,
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  zoneDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: CARD_GAP,
    paddingHorizontal: ms(12),
    gap: ms(6),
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
  sceneFrameWarn: {
    borderColor: colors.warning,
    borderWidth: ms(4),
  },
  bottomMask: {
    flex: 1,
    backgroundColor: colors.cameraScrim,
  },
});
