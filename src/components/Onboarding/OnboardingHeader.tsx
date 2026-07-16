import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';
import { typography } from '../../theme/typography';

type OnboardingHeaderProps = {
  onSkip: () => void;
};

const OnboardingHeader = ({ onSkip }: OnboardingHeaderProps) => {
  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
      <View style={styles.brandRow}>
        {/* <Image
          source={require('../../Assets/images/verre_logo.png')}
          style={styles.logo}
        /> */}
        <Text style={styles.brandName}>Verre 360</Text>
      </View>
      <Pressable
        onPress={onSkip}
        hitSlop={12}
        style={({ pressed }) => [
          styles.skipButton,
          pressed && styles.skipPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Skip onboarding"
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
    </Animated.View>
  );
};

export default OnboardingHeader;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    paddingBottom: ms(8),
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  logo: {
    width: ms(36),
    height: ms(36),
  },
  brandName: {
    ...typography.brand,
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: colors.primaryDark,
  },
  skipButton: {
    paddingVertical: ms(6),
    paddingHorizontal: ms(4),
  },
  skipPressed: {
    opacity: 0.6,
  },
  skipText: {
    fontFamily: typography.sectionSubtitle.fontFamily,
    fontSize: ms(15),
    color: colors.textMuted,
  },
});
