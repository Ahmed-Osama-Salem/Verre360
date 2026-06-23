import React, { useEffect } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { OnboardingSlide } from '../../Screens/Onboarding/onboardingData';
import MatchSlideHero from './MatchSlideHero';
import ScanSlideHero from './ScanSlideHero';
import WelcomeSlideHero from './WelcomeSlideHero';
import { colors } from '../../theme/colors';
import { ms, mvs } from '../../theme/scale';
import { typography } from '../../theme/typography';
import { fonts } from '../../theme/fonts';

type OnboardingSlideContentProps = {
  slide: OnboardingSlide;
  index: number;
  pageIndex: number;
  scrollProgress: SharedValue<number>;
};

const OnboardingSlideContent = ({
  slide,
  index,
  pageIndex,
  scrollProgress,
}: OnboardingSlideContentProps) => {
  const { width } = useWindowDimensions();
  const isActive = pageIndex === index;
  const isWelcome = slide.variant === 'welcome';

  const enterOpacity = useSharedValue(isActive && !isWelcome ? 1 : 0);
  const enterY = useSharedValue(isActive && !isWelcome ? 0 : 24);

  const eyebrowOpacity = useSharedValue(0);
  const eyebrowY = useSharedValue(20);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(24);
  const bodyOpacity = useSharedValue(0);
  const bodyY = useSharedValue(20);

  useEffect(() => {
    if (!isActive) {
      enterOpacity.value = 0;
      enterY.value = 24;
      eyebrowOpacity.value = 0;
      eyebrowY.value = 20;
      titleOpacity.value = 0;
      titleY.value = 24;
      bodyOpacity.value = 0;
      bodyY.value = 20;
      return;
    }

    if (isWelcome) {
      eyebrowOpacity.value = withDelay(380, withTiming(1, { duration: 400 }));
      eyebrowY.value = withDelay(380, withSpring(0, { damping: 16, stiffness: 140 }));
      titleOpacity.value = withDelay(520, withTiming(1, { duration: 450 }));
      titleY.value = withDelay(520, withSpring(0, { damping: 15, stiffness: 130 }));
      bodyOpacity.value = withDelay(680, withTiming(1, { duration: 450 }));
      bodyY.value = withDelay(680, withSpring(0, { damping: 16, stiffness: 140 }));
      return;
    }

    enterOpacity.value = withSpring(1, { damping: 16, stiffness: 140 });
    enterY.value = withSpring(0, { damping: 16, stiffness: 140 });
  }, [
    isActive,
    isWelcome,
    enterOpacity,
    enterY,
    eyebrowOpacity,
    eyebrowY,
    titleOpacity,
    titleY,
    bodyOpacity,
    bodyY,
  ]);

  const textStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ translateY: enterY.value }],
  }));

  const eyebrowStyle = useAnimatedStyle(() => ({
    opacity: eyebrowOpacity.value,
    transform: [{ translateY: eyebrowY.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const bodyStyle = useAnimatedStyle(() => ({
    opacity: bodyOpacity.value,
    transform: [{ translateY: bodyY.value }],
  }));

  const imageParallax = useAnimatedStyle(() => {
    const offset = (scrollProgress.value - index) * width * 0.15;
    const scale = 0.94 + Math.max(0, 1 - Math.abs(scrollProgress.value - index)) * 0.06;
    return {
      transform: [{ translateX: -offset }, { scale }],
    };
  });

  const isImpact = slide.variant === 'impact';
  const isScan = slide.variant === 'scan';

  const hero = isWelcome ? (
    <WelcomeSlideHero active={isActive} source={slide.image} />
  ) : isScan ? (
    <ScanSlideHero active={isActive} />
  ) : isImpact ? (
    <MatchSlideHero active={isActive} />
  ) : (
    <Animated.View style={[styles.imageWrap, imageParallax]}>
      <Image source={slide.image} style={styles.image} resizeMode="cover" />
    </Animated.View>
  );

  const welcomeText = (
    <View style={styles.textBlock}>
      {slide.eyebrow ? (
        <Animated.Text style={[styles.eyebrow, eyebrowStyle]}>
          {slide.eyebrow}
        </Animated.Text>
      ) : null}
      <Animated.Text style={[styles.title, titleStyle]}>{slide.title}</Animated.Text>
      <Animated.Text style={[styles.body, bodyStyle]}>{slide.body}</Animated.Text>
    </View>
  );

  const defaultText = (
    <Animated.View style={[styles.textBlock, textStyle]}>
      {slide.eyebrow ? (
        <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
      ) : null}
      <Text style={styles.title}>{slide.title}</Text>
      <Text style={styles.body}>{slide.body}</Text>
    </Animated.View>
  );

  return (
    <ScrollView
      style={[styles.page, { width }]}
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {hero}
      {isWelcome ? welcomeText : defaultText}
    </ScrollView>
  );
};

export default OnboardingSlideContent;

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  pageContent: {
    paddingHorizontal: ms(24),
    paddingBottom: ms(8),
  },
  imageWrap: {
    width: '100%',
    height: mvs(280),
    borderRadius: ms(20),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginBottom: ms(28),
    alignSelf: 'center',
  },
  imageWrapCircle: {
    width: mvs(220),
    height: mvs(220),
    borderRadius: mvs(110),
    marginTop: ms(16),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageCircle: {
    borderRadius: mvs(110),
  },
  impactFrame: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: ms(4),
  },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: colors.primary,
    letterSpacing: 1.2,
    marginBottom: ms(10),
    textAlign: 'center',
  },
  title: {
    ...typography.heroTitle,
    fontSize: ms(30),
    lineHeight: ms(36),
    marginBottom: ms(14),
  },
  body: {
    ...typography.heroSubtitle,
    textAlign: 'center',
  },
});
