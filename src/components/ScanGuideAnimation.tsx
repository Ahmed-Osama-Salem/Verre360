import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, mvs } from '../theme/scale';
import { SCAN_GUIDE_STEPS } from './scanCoachContent';

export { SCAN_GUIDE_STEPS } from './scanCoachContent';

const SCAN_GUIDE = require('../Assets/images/scan_guide_2.png');

const STEP_MS = 3200;

type ScanGuideAnimationProps = {
  active: boolean;
  /** Slightly smaller layout for the camera coach sheet. */
  compact?: boolean;
  onStepChange?: (index: number) => void;
};

const ScanGuideAnimation = ({
  active,
  compact = false,
  onStepChange,
}: ScanGuideAnimationProps) => {
  const [stepIndex, setStepIndex] = useState(0);

  const imageOpacity = useSharedValue(0);
  const imageScale = useSharedValue(0.94);
  const stepShared = useSharedValue(0);
  const lidPulse = useSharedValue(0);
  const cardPulse = useSharedValue(0);
  const ringScale = useSharedValue(0.92);
  const ringOpacity = useSharedValue(0);
  const tipOpacity = useSharedValue(0);
  const captionOpacity = useSharedValue(1);
  const captionY = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(lidPulse);
      cancelAnimation(cardPulse);
      cancelAnimation(ringScale);
      setStepIndex(0);
      imageOpacity.value = 0;
      imageScale.value = 0.94;
      lidPulse.value = 0;
      cardPulse.value = 0;
      ringOpacity.value = 0;
      tipOpacity.value = 0;
      return;
    }

    imageOpacity.value = withTiming(1, { duration: 500 });
    imageScale.value = withSpring(1, { damping: 14, stiffness: 120 });
  }, [
    active,
    imageOpacity,
    imageScale,
    lidPulse,
    cardPulse,
    ringOpacity,
    tipOpacity,
    ringScale,
  ]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const timer = setInterval(() => {
      setStepIndex(prev => (prev + 1) % SCAN_GUIDE_STEPS.length);
    }, STEP_MS);

    return () => clearInterval(timer);
  }, [active]);

  useEffect(() => {
    stepShared.value = stepIndex;
  }, [stepIndex, stepShared]);

  useEffect(() => {
    onStepChange?.(stepIndex);
  }, [stepIndex, onStepChange]);

  useEffect(() => {
    if (!active) {
      return;
    }

    captionOpacity.value = withSequence(
      withTiming(0, { duration: 120 }),
      withTiming(1, { duration: 280 }),
    );
    captionY.value = withSequence(
      withTiming(8, { duration: 120 }),
      withSpring(0, { damping: 16, stiffness: 160 }),
    );

    cancelAnimation(lidPulse);
    cancelAnimation(cardPulse);
    cancelAnimation(ringScale);

    lidPulse.value = 0;
    cardPulse.value = 0;
    ringOpacity.value = withTiming(stepIndex >= 1 ? 1 : 0, { duration: 350 });
    tipOpacity.value = withTiming(stepIndex === 2 ? 1 : 0, { duration: 350 });

    if (stepIndex === 0) {
      lidPulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
          withTiming(0.25, {
            duration: 700,
            easing: Easing.inOut(Easing.cubic),
          }),
        ),
        -1,
        false,
      );
      cardPulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 650 }),
          withTiming(0.3, { duration: 650 }),
        ),
        -1,
        false,
      );
    } else if (stepIndex === 1) {
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 800, easing: Easing.out(Easing.cubic) }),
          withTiming(0.99, {
            duration: 800,
            easing: Easing.inOut(Easing.cubic),
          }),
        ),
        -1,
        false,
      );
    } else if (stepIndex === 2) {
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: 900, easing: Easing.out(Easing.cubic) }),
          withTiming(0.98, {
            duration: 900,
            easing: Easing.inOut(Easing.cubic),
          }),
        ),
        -1,
        false,
      );
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 900 }),
          withTiming(0.55, { duration: 900 }),
        ),
        -1,
        false,
      );
    }
  }, [
    active,
    stepIndex,
    captionOpacity,
    captionY,
    lidPulse,
    cardPulse,
    ringOpacity,
    ringScale,
    tipOpacity,
  ]);

  const imageStyle = useAnimatedStyle(() => ({
    opacity: imageOpacity.value,
    transform: [{ scale: imageScale.value }],
  }));

  const lidHighlightStyle = useAnimatedStyle(() => ({
    opacity: stepShared.value === 0 ? 0.35 + lidPulse.value * 0.65 : 0,
    transform: [{ scale: 0.96 + lidPulse.value * 0.06 }],
  }));

  const cardHighlightStyle = useAnimatedStyle(() => ({
    opacity: stepShared.value === 0 ? 0.4 + cardPulse.value * 0.6 : 0,
    transform: [{ scale: 0.97 + cardPulse.value * 0.04 }],
  }));

  const readyRingStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const tipBannerStyle = useAnimatedStyle(() => ({
    opacity: tipOpacity.value,
  }));

  const captionStyle = useAnimatedStyle(() => ({
    opacity: captionOpacity.value,
    transform: [{ translateY: captionY.value }],
  }));

  const step = SCAN_GUIDE_STEPS[stepIndex];

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <Animated.View
        style={[
          styles.imageCard,
          compact && styles.imageCardCompact,
          imageStyle,
        ]}
      >
        <Image source={SCAN_GUIDE} style={styles.image} resizeMode="contain" />

        <Animated.View
          style={[styles.lidHighlight, lidHighlightStyle]}
          pointerEvents="none"
        >
          <View style={styles.lidRing} />
        </Animated.View>

        <Animated.View
          style={[styles.cardHighlight, cardHighlightStyle]}
          pointerEvents="none"
        >
          <View style={styles.cardDashed} />
        </Animated.View>

        <Animated.View
          style={[styles.readyRing, readyRingStyle]}
          pointerEvents="none"
        />

        <Animated.View
          style={[styles.tipGlow, tipBannerStyle]}
          pointerEvents="none"
        />
      </Animated.View>

      <View style={styles.stepDots}>
        {SCAN_GUIDE_STEPS.map((s, i) => (
          <View
            key={s.title}
            style={[styles.stepDot, i === stepIndex && styles.stepDotActive]}
          />
        ))}
      </View>

      <Animated.View
        style={[styles.caption, compact && styles.captionCompact, captionStyle]}
      >
        <Text
          style={[styles.captionTitle, compact && styles.captionTitleCompact]}
        >
          {step.title}
        </Text>
        <Text style={styles.captionBody}>{step.body}</Text>
      </Animated.View>
    </View>
  );
};

export default ScanGuideAnimation;

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginBottom: ms(20),
  },
  wrapCompact: {
    marginBottom: ms(12),
  },
  imageCard: {
    width: '100%',
    height: mvs(300),
    borderRadius: ms(20),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCardCompact: {
    height: mvs(260),
    borderRadius: ms(16),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  lidHighlight: {
    position: 'absolute',
    left: '34%',
    top: '18%',
    width: '28%',
    height: '34%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lidRing: {
    width: '88%',
    aspectRatio: 1,
    borderRadius: ms(999),
    borderWidth: ms(3),
    borderColor: colors.primary,
    backgroundColor: 'rgba(122, 158, 135, 0.12)',
  },
  cardHighlight: {
    position: 'absolute',
    left: '34%',
    top: '50%',
    width: '30%',
    height: '22%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDashed: {
    width: '92%',
    height: '88%',
    borderRadius: ms(8),
    borderWidth: ms(2.5),
    borderStyle: 'dashed',
    borderColor: colors.primaryDark,
    backgroundColor: 'rgba(122, 158, 135, 0.1)',
  },
  readyRing: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    top: '20%',
    bottom: '18%',
    height: '55%',
    borderRadius: ms(16),
    borderWidth: ms(4),
    borderColor: colors.primary,
  },
  tipGlow: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    bottom: '4%',
    height: '14%',
    borderRadius: ms(12),
    backgroundColor: 'rgba(122, 158, 135, 0.18)',
  },
  stepDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: ms(8),
    marginTop: ms(14),
    marginBottom: ms(10),
  },
  stepDot: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(4),
    backgroundColor: colors.border,
  },
  stepDotActive: {
    width: ms(22),
    backgroundColor: colors.primary,
  },
  caption: {
    alignItems: 'center',
    paddingHorizontal: ms(8),
    minHeight: mvs(56),
  },
  captionCompact: {
    minHeight: mvs(48),
  },
  captionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    color: colors.text,
    textAlign: 'center',
    marginBottom: ms(4),
  },
  captionTitleCompact: {
    fontSize: ms(16),
  },
  captionBody: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: ms(20),
  },
});
