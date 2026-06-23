import React, { useEffect } from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { ms, mvs } from '../../theme/scale';

type WelcomeSlideHeroProps = {
  active: boolean;
  source: ImageSourcePropType;
};

const WelcomeSlideHero = ({ active, source }: WelcomeSlideHeroProps) => {
  const logoScale = useSharedValue(0.55);
  const logoOpacity = useSharedValue(0);
  const logoRotate = useSharedValue(-8);
  const ringScale = useSharedValue(0.75);
  const ringOpacity = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      logoScale.value = 0.55;
      logoOpacity.value = 0;
      logoRotate.value = -8;
      ringScale.value = 0.75;
      ringOpacity.value = 0;
      return;
    }

    logoOpacity.value = withTiming(1, { duration: 420 });
    logoScale.value = withSpring(1, { damping: 11, stiffness: 95 });
    logoRotate.value = withSpring(0, { damping: 14, stiffness: 120 });

    ringOpacity.value = withDelay(280, withTiming(1, { duration: 500 }));
    ringScale.value = withDelay(
      280,
      withRepeat(
        withSequence(
          withTiming(1.06, {
            duration: 1400,
            easing: Easing.out(Easing.cubic),
          }),
          withTiming(1, {
            duration: 1400,
            easing: Easing.inOut(Easing.cubic),
          }),
        ),
        -1,
        false,
      ),
    );
  }, [active, logoOpacity, logoRotate, logoScale, ringOpacity, ringScale]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { scale: logoScale.value },
      { rotate: `${logoRotate.value}deg` },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value * 0.45,
    transform: [{ scale: ringScale.value }],
  }));

  const ringInnerStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value * 0.25,
    transform: [{ scale: ringScale.value * 0.92 }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.ringOuter, ringStyle]} />
      <Animated.View style={[styles.ringInner, ringInnerStyle]} />
      <Animated.View style={[styles.logoCard, logoStyle]}>
        <Image source={source} style={styles.logo} resizeMode="contain" />
      </Animated.View>
    </View>
  );
};

export default WelcomeSlideHero;

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: mvs(280),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(28),
  },
  ringOuter: {
    position: 'absolute',
    width: mvs(200),
    height: mvs(200),
    borderRadius: mvs(100),
    borderWidth: ms(2),
    borderColor: '#7A9E87',
  },
  ringInner: {
    position: 'absolute',
    width: mvs(168),
    height: mvs(168),
    borderRadius: mvs(84),
    borderWidth: ms(1),
    borderColor: '#A8C4B0',
  },
  logoCard: {
    width: mvs(140),
    height: mvs(140),
    borderRadius: mvs(70),
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7A9E87',
    shadowOffset: { width: 0, height: ms(6) },
    shadowOpacity: 0.18,
    shadowRadius: ms(16),
    elevation: 6,
  },
  logo: {
    width: mvs(88),
    height: mvs(88),
  },
});
