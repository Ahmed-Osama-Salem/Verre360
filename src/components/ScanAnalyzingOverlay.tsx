import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const RING_SIZE = ms(76);
const INNER_SIZE = RING_SIZE - ms(18);

const STEPS = [
  'Measuring your lid',
  'Matching catalog sizes',
  'Finding the best fit',
];

type ScanAnalyzingOverlayProps = {
  /** Extra space above the home indicator. */
  bottomInset?: number;
  /**
   * When provided, shows this single live step instead of cycling the generic
   * STEPS — lets the caller surface the real pipeline phase (capturing,
   * matching, …) as it happens.
   */
  label?: string;
  /** Tighter layout for rendering inside the guide frame. */
  compact?: boolean;
};

function BreathingRing() {
  const scale = useSharedValue(1);
  const glow = useSharedValue(0.35);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    glow.value = withRepeat(
      withSequence(
        withTiming(0.75, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [glow, scale]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    shadowOpacity: glow.value,
  }));

  const innerStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + glow.value * 0.55,
    transform: [{ scale: 0.92 + glow.value * 0.08 }],
  }));

  return (
    <Animated.View style={[styles.ringOuter, ringStyle]}>
      <Animated.View style={[styles.ringInner, innerStyle]} />
    </Animated.View>
  );
}

const ScanAnalyzingOverlay = ({
  bottomInset = 0,
  label,
  compact = false,
}: ScanAnalyzingOverlayProps) => {
  const usesLiveLabel = label != null;
  const [stepIndex, setStepIndex] = useState(0);
  const labelOpacity = useSharedValue(1);

  useEffect(() => {
    if (usesLiveLabel) {
      return;
    }
    const interval = setInterval(() => {
      labelOpacity.value = withSequence(
        withTiming(0, { duration: 200 }),
        withTiming(1, { duration: 320 }),
      );
      setStepIndex(current => (current + 1) % STEPS.length);
    }, 2600);
    return () => clearInterval(interval);
  }, [labelOpacity, usesLiveLabel]);

  // Fade the live label in whenever it changes so phase transitions feel smooth.
  useEffect(() => {
    if (!usesLiveLabel) {
      return;
    }
    labelOpacity.value = withSequence(
      withTiming(0, { duration: 160 }),
      withTiming(1, { duration: 280 }),
    );
  }, [label, labelOpacity, usesLiveLabel]);

  const stepStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  return (
    <View style={[styles.stack, compact && styles.stackCompact]}>
      <Text style={compact ? styles.headlineCompact : styles.headline}>
        {compact ? 'Analyzing' : 'Analyzing your scan'}
      </Text>
      <BreathingRing />
      <Animated.Text style={[styles.step, stepStyle]}>
        {usesLiveLabel ? label : STEPS[stepIndex]}
      </Animated.Text>
    </View>
  );
};

export default ScanAnalyzingOverlay;

const styles = StyleSheet.create({
  stack: {
    alignItems: 'center',
    gap: ms(12),
    width: '100%',
  },
  stackCompact: {
    gap: ms(10),
  },
  headline: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: 'rgba(255, 255, 255, 0.92)',
    letterSpacing: 0.3,
    textAlign: 'center',
    paddingHorizontal: ms(24),
  },
  headlineCompact: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: 'rgba(255, 255, 255, 0.96)',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  ringOuter: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: ms(4),
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: ms(14),
    elevation: 6,
  },
  ringInner: {
    width: INNER_SIZE,
    height: INNER_SIZE,
    borderRadius: INNER_SIZE / 2,
    backgroundColor: colors.primary,
  },
  step: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: 'rgba(255, 255, 255, 0.72)',
    textAlign: 'center',
    paddingHorizontal: ms(28),
    minHeight: ms(18),
  },
});
