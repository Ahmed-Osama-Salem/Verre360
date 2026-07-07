import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { DISTANCE_METER } from '../vision/captureCalibration';
import type {
  DistanceMeterState,
  DistanceMeterZone,
} from '../vision/scanCaptureReadiness';
import {
  applyZoneHysteresis,
  buildDistanceMeterStateFromCardRatio,
  smoothMeterCardRatio,
} from '../vision/scanCaptureReadiness';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { hudMs, ms } from '../theme/scale';

const BAR_WIDTH = ms(252);
const BAR_HEIGHT = ms(10);
const THUMB_SIZE = ms(18);
const TICK_COUNT = 9;

type DistanceMeterProps = {
  meter: DistanceMeterState;
  compact?: boolean;
  /** Slim bar + single status line — for compact phone HUD. */
  minimal?: boolean;
  variant?: 'dark' | 'light';
  /** Keep bar on screen even before card+lid are seen. */
  alwaysShow?: boolean;
};

type DisplayLabels = {
  zone: DistanceMeterZone;
  estimatedCm: number | null;
};

function thumbColorFor(zone: DistanceMeterZone): string {
  if (zone === 'good') {
    return colors.primary;
  }
  if (zone === 'unknown') {
    return colors.textMuted;
  }
  return colors.warning;
}

function statusPillStyle(zone: DistanceMeterZone) {
  switch (zone) {
    case 'good':
      return styles.statusPillGood;
    case 'far':
    case 'close':
      return styles.statusPillWarn;
    default:
      return styles.statusPillNeutral;
  }
}

const RulerTicks = ({
  width,
  light = false,
}: {
  width: number;
  light?: boolean;
}) => {
  const tickColor = light ? 'rgba(0, 0, 0, 0.22)' : 'rgba(255, 255, 255, 0.45)';
  const ticks = Array.from({ length: TICK_COUNT }, (_, index) => {
    const x = (index / (TICK_COUNT - 1)) * width;
    const tall = index === 0 || index === TICK_COUNT - 1 || index === 4;
    return { x, h: tall ? ms(7) : ms(4) };
  });

  return (
    <Svg width={width} height={ms(10)} style={styles.ticksSvg}>
      {ticks.map((tick, index) => (
        <Line
          key={index}
          x1={tick.x}
          y1={ms(10) - tick.h}
          x2={tick.x}
          y2={ms(10)}
          stroke={tickColor}
          strokeWidth={index === 4 ? 1.5 : 1}
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
};

const DistanceMeter = ({
  meter,
  compact = false,
  minimal = false,
  variant = 'dark',
  alwaysShow = false,
}: DistanceMeterProps) => {
  const light = variant === 'light';
  const barHeight = minimal ? hudMs(6) : BAR_HEIGHT;
  const thumbSize = minimal ? hudMs(14) : THUMB_SIZE;
  const live = meter.visible;
  const showMeter = alwaysShow || live;
  const [barWidth, setBarWidth] = useState(BAR_WIDTH);
  const barWidthSv = useSharedValue(BAR_WIDTH);
  const smoothedRatioRef = useRef(0);
  const zoneRef = useRef<DistanceMeterZone>(meter.zone);
  const targetPosition = useSharedValue(0.5);
  const displayPosition = useSharedValue(0.5);
  const statusScale = useSharedValue(1);
  const statusGlow = useSharedValue(0);
  const goldPulse = useSharedValue(0.55);
  const thumbScale = useSharedValue(1);
  const farNudge = useSharedValue(0);
  const closeNudge = useSharedValue(0);
  const [labels, setLabels] = useState<DisplayLabels>({
    zone: meter.zone,
    estimatedCm: meter.estimatedCm,
  });

  useEffect(() => {
    barWidthSv.value = barWidth;
  }, [barWidth, barWidthSv]);

  useEffect(() => {
    if (!meter.visible) {
      smoothedRatioRef.current = 0;
      zoneRef.current = 'unknown';
      targetPosition.value = 0.5;
      return;
    }

    if (meter.cardRatio > 0) {
      smoothedRatioRef.current = smoothMeterCardRatio(
        smoothedRatioRef.current,
        meter.cardRatio,
      );
      const ratio = smoothedRatioRef.current;
      const zone = applyZoneHysteresis(ratio, zoneRef.current);
      zoneRef.current = zone;
      const smoothed = buildDistanceMeterStateFromCardRatio(ratio, true);
      targetPosition.value = smoothed.position;
      setLabels({
        zone,
        estimatedCm: smoothed.estimatedCm,
      });
      return;
    }

    smoothedRatioRef.current = 0;
    zoneRef.current = meter.zone;
    targetPosition.value = meter.position;
    setLabels({
      zone: meter.zone,
      estimatedCm: meter.estimatedCm,
    });
  }, [
    meter.cardRatio,
    meter.estimatedCm,
    meter.position,
    meter.visible,
    meter.zone,
    targetPosition,
  ]);

  useEffect(() => {
    statusScale.value = withSequence(
      withTiming(1.05, { duration: 140, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 200, easing: Easing.inOut(Easing.cubic) }),
    );
    statusGlow.value = withSequence(
      withTiming(1, { duration: 180 }),
      withTiming(0, { duration: 420 }),
    );

    if (labels.zone === 'good') {
      goldPulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.5, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      thumbScale.value = withRepeat(
        withSequence(
          withTiming(1.14, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      farNudge.value = withTiming(0, { duration: 200 });
      closeNudge.value = withTiming(0, { duration: 200 });
      return;
    }

    goldPulse.value = withTiming(0.55, { duration: 200 });
    thumbScale.value = withTiming(1, { duration: 200 });

    if (labels.zone === 'far') {
      farNudge.value = withRepeat(
        withSequence(
          withTiming(4, { duration: 650, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 650, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      closeNudge.value = withTiming(0, { duration: 200 });
      return;
    }

    if (labels.zone === 'close') {
      closeNudge.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: 650, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 650, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      farNudge.value = withTiming(0, { duration: 200 });
      return;
    }

    farNudge.value = withTiming(0, { duration: 200 });
    closeNudge.value = withTiming(0, { duration: 200 });
  }, [
    closeNudge,
    farNudge,
    goldPulse,
    labels.zone,
    statusGlow,
    statusScale,
    thumbScale,
  ]);

  useFrameCallback(() => {
    'worklet';
    if (!showMeter) {
      return;
    }
    const diff = targetPosition.value - displayPosition.value;
    if (Math.abs(diff) < 0.0004) {
      displayPosition.value = targetPosition.value;
      return;
    }
    displayPosition.value += diff * DISTANCE_METER.frameLerp;
  }, showMeter);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          displayPosition.value * Math.max(1, barWidthSv.value - thumbSize),
      },
      { scale: thumbScale.value },
    ],
  }));

  const thumbRingStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + goldPulse.value * 0.45,
    transform: [
      {
        translateX:
          displayPosition.value * Math.max(1, barWidthSv.value - thumbSize),
      },
      { scale: 1.35 + goldPulse.value * 0.2 },
    ],
  }));

  const goldZoneStyle = useAnimatedStyle(() => ({
    opacity: 0.65 + goldPulse.value * 0.35,
  }));

  const statusAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: statusScale.value }],
    shadowOpacity: 0.15 + statusGlow.value * 0.35,
  }));

  const farLabelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: farNudge.value }],
    opacity: labels.zone === 'far' ? 1 : 0.55,
  }));

  const closeLabelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: closeNudge.value }],
    opacity: labels.zone === 'close' ? 1 : 0.55,
  }));

  const centerLabelStyle = useAnimatedStyle(() => ({
    opacity: labels.zone === 'good' ? 1 : 0.7,
    transform: [{ scale: labels.zone === 'good' ? 1.04 : 1 }],
  }));

  if (!showMeter) {
    return null;
  }

  const statusMessage = live
    ? SCAN_GUIDE_COPY.distanceMeterMessage(
        labels.zone,
        labels.estimatedCm,
      )
    : SCAN_GUIDE_COPY.distanceMeterWaiting;
  const displayZone = live ? labels.zone : 'unknown';
  const greenLeft = meter.goldZoneStart * barWidth;
  const greenWidth = Math.max(
    ms(6),
    (meter.goldZoneEnd - meter.goldZoneStart) * barWidth,
  );

  return (
    <View
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        minimal && styles.wrapMinimal,
        !live && alwaysShow && styles.wrapIdle,
      ]}
      onLayout={
        compact
          ? event => {
              const next = event.nativeEvent.layout.width;
              if (next > 0 && Math.abs(next - barWidth) > 1) {
                setBarWidth(next);
              }
            }
          : undefined
      }
    >
      {!compact ? (
        <Text style={[styles.title, light && styles.titleLight]}>
          {SCAN_GUIDE_COPY.distanceMeterTitle}
        </Text>
      ) : null}

      <View style={[styles.barRow, compact && styles.barRowCompact]}>
        <View
          style={[
            styles.bar,
            { width: compact ? '100%' : barWidth, height: thumbSize + ms(4) },
          ]}
        >
          <View
            style={[
              styles.trackShell,
              { top: (thumbSize - barHeight) / 2 },
            ]}
          >
            <Svg width={barWidth} height={barHeight} style={styles.trackSvg}>
              {!light ? (
                <Defs>
                  <LinearGradient id="meterTrack" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="rgba(255,255,255,0.12)" />
                    <Stop offset="0.5" stopColor="rgba(255,255,255,0.22)" />
                    <Stop offset="1" stopColor="rgba(255,255,255,0.12)" />
                  </LinearGradient>
                </Defs>
              ) : null}
              <Rect
                x={0}
                y={0}
                width={barWidth}
                height={barHeight}
                rx={barHeight / 2}
                fill={light ? colors.surfaceMuted : 'url(#meterTrack)'}
                stroke={light ? colors.border : 'rgba(255,255,255,0.35)'}
                strokeWidth={1}
              />
            </Svg>
          </View>

          <Animated.View
            style={[
              styles.goldZone,
              {
                left: greenLeft,
                width: greenWidth,
                top: (thumbSize - barHeight) / 2,
                height: barHeight,
                borderRadius: barHeight / 2,
              },
              goldZoneStyle,
            ]}
          />

          {!minimal ? (
            <RulerTicks width={barWidth} light={light} />
          ) : null}

          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumbRing,
              {
                width: thumbSize,
                height: thumbSize,
                borderRadius: thumbSize / 2,
                borderColor: colors.primaryLight,
              },
              thumbRingStyle,
            ]}
          />

          <Animated.View
            style={[
              styles.thumb,
              {
                width: thumbSize,
                height: thumbSize,
                borderRadius: thumbSize / 2,
                backgroundColor: thumbColorFor(displayZone),
              },
              thumbStyle,
            ]}
          />
        </View>
      </View>

      {!minimal ? (
        <View style={[styles.labelRow, { width: barWidth }]}>
        <Animated.View style={[styles.edgeBlock, farLabelStyle]}>
          <Text
            style={[
              styles.edgeTitle,
              light && styles.edgeTitleLight,
              labels.zone === 'far' && styles.edgeTitleActive,
            ]}
          >
            {SCAN_GUIDE_COPY.distanceMeterFarEdge}
          </Text>
          <Text
            style={[
              styles.edgeHint,
              light && styles.edgeHintLight,
              labels.zone === 'far' && styles.edgeHintActive,
            ]}
          >
            {SCAN_GUIDE_COPY.distanceMeterFarHint}
          </Text>
        </Animated.View>
        <Animated.Text
          style={[
            styles.centerLabel,
            light && styles.centerLabelLight,
            centerLabelStyle,
          ]}
        >
          {SCAN_GUIDE_COPY.distanceMeterSweetSpot}
        </Animated.Text>
        <Animated.View style={[styles.edgeBlock, closeLabelStyle]}>
          <Text
            style={[
              styles.edgeTitle,
              light && styles.edgeTitleLight,
              labels.zone === 'close' && styles.edgeTitleActive,
            ]}
          >
            {SCAN_GUIDE_COPY.distanceMeterCloseEdge}
          </Text>
          <Text
            style={[
              styles.edgeHint,
              light && styles.edgeHintLight,
              labels.zone === 'close' && styles.edgeHintActive,
            ]}
          >
            {SCAN_GUIDE_COPY.distanceMeterCloseHint}
          </Text>
        </Animated.View>
      </View>
      ) : null}

      <Animated.View
        style={[
          styles.statusPill,
          light && styles.statusPillLight,
          minimal && styles.statusPillMinimal,
          statusPillStyle(displayZone),
          light && statusPillStyleLight(displayZone),
          statusAnimStyle,
        ]}
      >
        <Text
          style={[
            styles.statusText,
            light && styles.statusTextLight,
            minimal && styles.statusTextMinimal,
            displayZone === 'good' && styles.statusTextGood,
          ]}
        >
          {statusMessage}
        </Text>
      </Animated.View>
    </View>
  );
};

function statusPillStyleLight(zone: DistanceMeterZone) {
  switch (zone) {
    case 'good':
      return styles.statusPillGoodLight;
    case 'far':
    case 'close':
      return styles.statusPillWarnLight;
    default:
      return styles.statusPillNeutralLight;
  }
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: ms(6),
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
  },
  wrapCompact: {
    width: '100%',
    paddingHorizontal: 0,
    paddingVertical: 0,
    gap: ms(5),
  },
  wrapMinimal: {
    gap: hudMs(3),
  },
  wrapIdle: {
    opacity: 0.92,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: 'rgba(255, 255, 255, 0.88)',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  titleLight: {
    color: colors.textSecondary,
  },
  barRow: {
    alignItems: 'center',
  },
  barRowCompact: {
    width: '100%',
  },
  bar: {
    height: THUMB_SIZE + ms(4),
    justifyContent: 'center',
  },
  trackShell: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (THUMB_SIZE - BAR_HEIGHT) / 2,
  },
  trackSvg: {
    position: 'absolute',
  },
  ticksSvg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  goldZone: {
    position: 'absolute',
    top: (THUMB_SIZE - BAR_HEIGHT) / 2,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  thumbRing: {
    position: 'absolute',
    top: 0,
    borderWidth: 2,
  },
  thumb: {
    position: 'absolute',
    top: 0,
    borderWidth: 2.5,
    borderColor: colors.white,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.45,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: ms(2),
  },
  edgeBlock: {
    alignItems: 'center',
    minWidth: ms(72),
  },
  edgeTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.55)',
  },
  edgeTitleLight: {
    color: colors.textMuted,
  },
  edgeTitleActive: {
    color: colors.warning,
  },
  edgeHint: {
    fontFamily: fonts.medium,
    fontSize: ms(9),
    color: 'rgba(255, 255, 255, 0.45)',
    marginTop: ms(1),
  },
  edgeHintLight: {
    color: colors.textSecondary,
  },
  edgeHintActive: {
    color: colors.primaryDark,
    fontFamily: fonts.semiBold,
  },
  edgeLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.55)',
  },
  edgeLabelActive: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: 'rgba(255, 255, 255, 0.95)',
  },
  edgeLabelLight: {
    color: colors.textSecondary,
  },
  centerLabel: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.primaryLight,
  },
  centerLabelLight: {
    color: colors.primaryDark,
  },
  statusPill: {
    paddingVertical: ms(7),
    paddingHorizontal: ms(14),
    borderRadius: ms(20),
    borderWidth: 1,
    maxWidth: BAR_WIDTH + ms(24),
    shadowColor: '#000',
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  statusPillLight: {
    maxWidth: '100%',
    shadowOpacity: 0.08,
  },
  statusPillMinimal: {
    paddingVertical: hudMs(4),
    paddingHorizontal: hudMs(10),
    borderRadius: hudMs(14),
    alignSelf: 'stretch',
    width: '100%',
  },
  statusPillNeutralLight: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  statusPillWarnLight: {
    backgroundColor: colors.warningMuted,
    borderColor: colors.warning,
  },
  statusPillGoodLight: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  statusPillNeutral: {
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  statusPillWarn: {
    backgroundColor: 'rgba(201, 162, 39, 0.22)',
    borderColor: 'rgba(201, 162, 39, 0.65)',
  },
  statusPillGood: {
    backgroundColor: 'rgba(122, 158, 135, 0.35)',
    borderColor: 'rgba(168, 196, 176, 0.9)',
  },
  statusText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    lineHeight: ms(16),
  },
  statusTextLight: {
    color: colors.text,
  },
  statusTextMinimal: {
    fontSize: ms(10),
    lineHeight: ms(13),
  },
  statusTextGood: {
    color: colors.white,
  },
});

export default DistanceMeter;
