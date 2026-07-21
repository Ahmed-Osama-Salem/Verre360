import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';

const ICON_SIZE = ms(28);

type AnimatedHubIconProps = {
  /** Stagger loop start so icons feel offset when shown together. */
  delayMs?: number;
  /** Use white strokes when the icon sits on a filled primary surface. */
  onPrimary?: boolean;
};

export function AnimatedBarcodeScanIcon({
  delayMs = 0,
  onPrimary = false,
}: AnimatedHubIconProps) {
  const lineY = useSharedValue(0);
  const glow = useSharedValue(0.4);
  const stroke = onPrimary ? colors.white : colors.primaryDark;
  const line = onPrimary ? colors.white : colors.primary;

  useEffect(() => {
    lineY.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      ),
    );
    glow.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.35, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [delayMs, glow, lineY]);

  const lineStyle = useAnimatedStyle(() => ({
    top: `${lineY.value * 72 + 14}%`,
    opacity: 0.55 + glow.value * 0.45,
  }));

  const cornerStyle = { borderColor: stroke };

  return (
    <View style={styles.scanFrame}>
      <View style={[styles.scanCornerTL, cornerStyle]} />
      <View style={[styles.scanCornerTR, cornerStyle]} />
      <View style={[styles.scanCornerBL, cornerStyle]} />
      <View style={[styles.scanCornerBR, cornerStyle]} />
      <Animated.View
        style={[styles.scanLine, { backgroundColor: line }, lineStyle]}
      />
    </View>
  );
}

export function AnimatedKeypadIcon({ delayMs = 0 }: AnimatedHubIconProps) {
  const digit1 = useSharedValue(1);
  const digit2 = useSharedValue(0.45);
  const digit3 = useSharedValue(0.45);
  const bounce = useSharedValue(1);

  useEffect(() => {
    const cycle = withRepeat(
      withSequence(
        withTiming(1, { duration: 280 }),
        withTiming(0.45, { duration: 280 }),
      ),
      -1,
      false,
    );

    digit1.value = withDelay(delayMs, cycle);
    digit2.value = withDelay(delayMs + 280, cycle);
    digit3.value = withDelay(delayMs + 560, cycle);

    bounce.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1.06, { duration: 700, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [bounce, delayMs, digit1, digit2, digit3]);

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));
  const d1Style = useAnimatedStyle(() => ({ opacity: digit1.value }));
  const d2Style = useAnimatedStyle(() => ({ opacity: digit2.value }));
  const d3Style = useAnimatedStyle(() => ({ opacity: digit3.value }));

  return (
    <Animated.View style={[styles.keypadRow, wrapStyle]}>
      <Animated.Text style={[styles.keypadDigit, d1Style]}>1</Animated.Text>
      <Animated.Text style={[styles.keypadDigit, d2Style]}>2</Animated.Text>
      <Animated.Text style={[styles.keypadDigit, d3Style]}>3</Animated.Text>
    </Animated.View>
  );
}

export function AnimatedLidScanIcon({ delayMs = 0 }: AnimatedHubIconProps) {
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.25);
  const coreScale = useSharedValue(1);

  useEffect(() => {
    ringScale.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1.22, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
    ringOpacity.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(0.55, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.15, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
    coreScale.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1.05, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [coreScale, delayMs, ringOpacity, ringScale]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));
  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: coreScale.value }],
  }));

  return (
    <View style={styles.lidHost}>
      <Animated.View style={[styles.lidRing, ringStyle]} />
      <Animated.View style={[styles.lidCore, coreStyle]} />
    </View>
  );
}

const corner = {
  position: 'absolute' as const,
  width: ms(7),
  height: ms(7),
  borderColor: colors.primaryDark,
};

const styles = StyleSheet.create({
  scanFrame: {
    width: ICON_SIZE,
    height: ms(22),
    position: 'relative',
  },
  scanCornerTL: {
    ...corner,
    top: 0,
    left: 0,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  scanCornerTR: {
    ...corner,
    top: 0,
    right: 0,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  scanCornerBL: {
    ...corner,
    bottom: 0,
    left: 0,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  scanCornerBR: {
    ...corner,
    bottom: 0,
    right: 0,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  scanLine: {
    position: 'absolute',
    left: '12%',
    right: '12%',
    height: ms(2),
    borderRadius: ms(1),
    backgroundColor: colors.primary,
  },
  keypadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(1),
  },
  keypadDigit: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    lineHeight: ms(18),
    color: colors.primaryDark,
  },
  lidHost: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lidRing: {
    position: 'absolute',
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    borderWidth: ms(2),
    borderColor: colors.primaryLight,
  },
  lidCore: {
    width: ms(14),
    height: ms(14),
    borderRadius: ms(7),
    borderWidth: ms(2),
    borderColor: colors.primaryDark,
    backgroundColor: colors.primaryMuted,
  },
});
