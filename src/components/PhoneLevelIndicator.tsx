import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { PhoneTiltState } from '../hooks/usePhoneTiltMonitor';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import {
  bullseyeDotOffsetPx,
  lateralFractionToTiltDegrees,
} from '../vision/phoneTilt';

type PhoneLevelIndicatorProps = {
  tilt: PhoneTiltState;
};

const PUCK_SIZE = ms(40);
const PUCK_RADIUS = PUCK_SIZE / 2;
const DOT_SIZE = ms(10);

const TONE_COLOR = {
  good: colors.primary,
  bad: colors.error,
  muted: 'rgba(255, 255, 255, 0.4)',
} as const;

const TONE_ICON = {
  good: '✓',
  bad: '!',
  muted: '·',
} as const;

const PhoneLevelIndicator = ({ tilt }: PhoneLevelIndicatorProps) => {
  const dotX = useSharedValue(0);
  const dotY = useSharedValue(0);
  const glow = useSharedValue(0);

  const tone = useMemo(() => {
    if (!tilt.sensorAvailable) {
      return 'muted' as const;
    }
    if (tilt.instantParallel) {
      return 'good' as const;
    }
    return 'bad' as const;
  }, [tilt.instantParallel, tilt.sensorAvailable]);

  const degreesText = tilt.sensorAvailable
    ? `${lateralFractionToTiltDegrees(tilt.lateralGravityFraction).toFixed(1)}°`
    : '—°';

  const message =
    tone === 'bad'
      ? SCAN_GUIDE_COPY.phoneLevelTiltBack
      : tone === 'good'
        ? SCAN_GUIDE_COPY.phoneLevelParallel
        : SCAN_GUIDE_COPY.phoneLevelSensorOff;

  useEffect(() => {
    const offset = bullseyeDotOffsetPx(
      tilt.gravityX,
      tilt.gravityY,
      PUCK_RADIUS - DOT_SIZE / 2,
    );
    dotX.value = withSpring(offset.x, { damping: 16, stiffness: 220 });
    dotY.value = withSpring(offset.y, { damping: 16, stiffness: 220 });
    glow.value = withTiming(tone === 'good' ? 1 : 0, { duration: 220 });
  }, [dotX, dotY, glow, tilt.gravityX, tilt.gravityY, tone]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dotX.value }, { translateY: dotY.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  return (
    <View
      style={styles.root}
      accessibilityRole="text"
      accessibilityLabel={`${SCAN_GUIDE_COPY.phoneLevelTitle}. ${message}. ${degreesText}.`}
    >
      <View
        style={[styles.statusIcon, { backgroundColor: TONE_COLOR[tone] }]}
      >
        <Text style={styles.statusIconText}>{TONE_ICON[tone]}</Text>
      </View>

      <View style={styles.textCol}>
        <Text
          style={[styles.message, { color: TONE_COLOR[tone] }]}
          numberOfLines={1}
        >
          {message}
        </Text>
        <Text style={styles.degrees} numberOfLines={1}>
          {SCAN_GUIDE_COPY.phoneLevelTitle} · {degreesText}
        </Text>
      </View>

      <View style={styles.puck}>
        <Animated.View
          style={[styles.puckGlow, { shadowColor: TONE_COLOR[tone] }, glowStyle]}
        />
        <View style={[styles.puckRing, { borderColor: TONE_COLOR[tone] }]} />
        <Animated.View
          style={[styles.puckDot, { backgroundColor: TONE_COLOR[tone] }, dotStyle]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    width: '100%',
    maxWidth: ms(280),
    paddingVertical: ms(8),
    paddingHorizontal: ms(10),
    borderRadius: ms(20),
    backgroundColor: 'rgba(20, 22, 20, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statusIcon: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.white,
  },
  textCol: {
    flex: 1,
    gap: ms(1),
    minWidth: 0,
  },
  message: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    lineHeight: ms(16),
  },
  degrees: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    lineHeight: ms(13),
    color: 'rgba(255, 255, 255, 0.5)',
  },
  puck: {
    width: PUCK_SIZE,
    height: PUCK_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puckGlow: {
    position: 'absolute',
    width: PUCK_SIZE,
    height: PUCK_SIZE,
    borderRadius: PUCK_RADIUS,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: ms(10),
    elevation: 6,
  },
  puckRing: {
    position: 'absolute',
    width: PUCK_SIZE,
    height: PUCK_SIZE,
    borderRadius: PUCK_RADIUS,
    borderWidth: ms(1.5),
    opacity: 0.55,
  },
  puckDot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
});

export default PhoneLevelIndicator;
