import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import WelcomeSlideHero from '../components/Onboarding/WelcomeSlideHero';
import type { RootStackParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import {
  premiumFadeIn,
  premiumFadeInUp,
  pressScaleIn,
  pressScaleOut,
} from '../theme/motion';
import { ms } from '../theme/scale';
import { screenStyles } from '../theme/screenStyles';

const LOGO = require('../Assets/images/verre_logo_notext.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Launch'>;

/**
 * Screen 1 of the guided funnel — pure branding.
 * Logo + wordmark + a single Start action. No onboarding carousel, no tabs.
 */
const Launch = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const buttonScale = useSharedValue(1);

  const start = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'App' }],
    });
  }, [navigation]);

  const buttonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  return (
    <View
      style={[
        screenStyles.screen,
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom + ms(24) },
      ]}
    >
      <Animated.View entering={premiumFadeIn} style={styles.brandBlock}>
        <WelcomeSlideHero active source={LOGO} />
        <Text style={styles.wordmark} accessibilityRole="header">
          Verre360 <Text style={styles.wordmarkSub}>Design</Text>
        </Text>
      </Animated.View>

      <Animated.View
        entering={premiumFadeInUp(280)}
        style={[buttonAnimStyle, styles.buttonWrap]}
      >
        <Pressable
          onPress={start}
          onPressIn={() => pressScaleIn(buttonScale, 0.97)}
          onPressOut={() => pressScaleOut(buttonScale)}
          style={screenStyles.primaryButton}
          accessibilityRole="button"
          accessibilityLabel="Start"
        >
          <Text style={screenStyles.primaryButtonText}>Start</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default Launch;

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkSub: {
    fontFamily: fonts.medium,
    fontSize: ms(28),
    color: colors.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  wordmark: {
    fontFamily: fonts.bold,
    fontSize: ms(28),
    color: colors.primaryDark,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  buttonWrap: {
    alignSelf: 'stretch',
  },
});
