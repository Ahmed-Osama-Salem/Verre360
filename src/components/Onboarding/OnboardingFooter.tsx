import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';
import { fonts } from '../../theme/fonts';
import { ONBOARDING_SLIDE_COUNT } from '../../Screens/Onboarding/onboardingData';

type OnboardingFooterProps = {
  progress: SharedValue<number>;
  stepLabel: string;
  footerNote?: string;
};

const DOT_SIZE = ms(8);
const DOT_ACTIVE_WIDTH = ms(24);

const OnboardingFooter = ({
  progress,
  stepLabel,
  footerNote,
}: OnboardingFooterProps) => {
  return (
    <View style={styles.footer}>
      {footerNote ? (
        <View style={styles.noteRow}>
          <Text style={styles.noteIcon}>🌿</Text>
          <Text style={styles.noteText}>{footerNote}</Text>
        </View>
      ) : null}
      <View style={styles.dotsRow}>
        {Array.from({ length: ONBOARDING_SLIDE_COUNT }).map((_, index) => (
          <AnimatedDot key={index} index={index} progress={progress} />
        ))}
      </View>
      <Text style={styles.stepLabel}>{stepLabel}</Text>
    </View>
  );
};

type AnimatedDotProps = {
  index: number;
  progress: SharedValue<number>;
};

const AnimatedDot = ({ index, progress }: AnimatedDotProps) => {
  const animatedStyle = useAnimatedStyle(() => {
    const distance = Math.abs(progress.value - index);
    const active = Math.max(0, 1 - distance);
    const width = DOT_SIZE + (DOT_ACTIVE_WIDTH - DOT_SIZE) * active;
    const opacity = 0.35 + 0.65 * active;
    return {
      width,
      opacity,
      backgroundColor: active > 0.5 ? colors.primary : colors.border,
    };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
};

export default OnboardingFooter;

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    paddingTop: ms(12),
    gap: ms(10),
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  noteIcon: {
    fontSize: ms(14),
  },
  noteText: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: colors.primary,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    height: ms(10),
  },
  dot: {
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  stepLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: colors.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
