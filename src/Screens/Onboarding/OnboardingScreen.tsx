import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import PagerView from 'react-native-pager-view';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInUp,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import OnboardingHeader from '../../components/Onboarding/OnboardingHeader';
import OnboardingFooter from '../../components/Onboarding/OnboardingFooter';
import OnboardingSlideContent from '../../components/Onboarding/OnboardingSlideContent';
import { ONBOARDING_SLIDES, ONBOARDING_SLIDE_COUNT } from './onboardingData';
import type { RootStackParamList } from '../../Navigation/types';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';
import { screenStyles } from '../../theme/screenStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const OnboardingScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const pagerRef = useRef<PagerView>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const scrollProgress = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  const isLastPage = pageIndex === ONBOARDING_SLIDE_COUNT - 1;
  const currentSlide = ONBOARDING_SLIDES[pageIndex];

  const finishOnboarding = useCallback(() => {
    setExiting(true);
    setTimeout(() => {
      navigation.reset({
        index: 0,
        routes: [{ name: 'App' }],
      });
    }, 180);
  }, [navigation]);

  const goNext = useCallback(() => {
    if (isLastPage) {
      finishOnboarding();
      return;
    }
    pagerRef.current?.setPage(pageIndex + 1);
  }, [finishOnboarding, isLastPage, pageIndex]);

  const onPageScroll = useCallback(
    (e: { nativeEvent: { position: number; offset: number } }) => {
      const { position, offset } = e.nativeEvent;
      scrollProgress.value = position + offset;
    },
    [scrollProgress],
  );

  const onPageSelected = useCallback(
    (e: { nativeEvent: { position: number } }) => {
      setPageIndex(e.nativeEvent.position);
    },
    [],
  );

  const buttonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  if (exiting) {
    return (
      <Animated.View
        exiting={FadeOut.duration(180)}
        style={[styles.screen, styles.exiting]}
      />
    );
  }

  return (
    <View
      style={[screenStyles.screen, styles.screen, { paddingTop: insets.top }]}
    >
      <OnboardingHeader onSkip={finishOnboarding} />

      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={0}
        onPageScroll={onPageScroll}
        onPageSelected={onPageSelected}
      >
        {ONBOARDING_SLIDES.map((slide, index) => (
          <View key={slide.id} style={styles.pagerPage} collapsable={false}>
            <OnboardingSlideContent
              slide={slide}
              index={index}
              pageIndex={pageIndex}
              scrollProgress={scrollProgress}
            />
          </View>
        ))}
      </PagerView>

      <Animated.View
        entering={
          pageIndex === 0
            ? FadeInUp.duration(500).delay(820).springify().damping(18)
            : undefined
        }
        style={[styles.bottom, { paddingBottom: insets.bottom + ms(16) }]}
      >
        {/* <OnboardingFooter
          progress={scrollProgress}
          stepLabel={currentSlide.stepLabel}
          footerNote={currentSlide.footerNote}
        /> */}

        <Animated.View style={buttonAnimStyle}>
          <Pressable
            onPress={goNext}
            onPressIn={() => {
              buttonScale.value = withTiming(0.97, { duration: 80 });
            }}
            onPressOut={() => {
              buttonScale.value = withTiming(1, { duration: 120 });
            }}
            style={[screenStyles.primaryButton, styles.onboardingButton]}
            accessibilityRole="button"
            accessibilityLabel={isLastPage ? 'Get started' : 'Continue'}
          >
            <Text style={screenStyles.primaryButtonText}>
              {isLastPage ? 'Get Started' : 'Continue'}
            </Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  screen: {},
  exiting: {
    backgroundColor: colors.background,
  },
  pager: {
    flex: 1,
  },
  pagerPage: {
    flex: 1,
  },
  bottom: {
    paddingHorizontal: ms(24),
    paddingTop: ms(4),
    gap: ms(16),
  },
  onboardingButton: {
    marginTop: ms(4),
  },
});
