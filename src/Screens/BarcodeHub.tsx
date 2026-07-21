import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  AnimatedBarcodeScanIcon,
  AnimatedKeypadIcon,
} from '../components/barcode/BarcodeHubIcons';
import type { MainTabParamList, ScanFlowParamList } from '../Navigation/types';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import {
  premiumFadeIn,
  premiumFadeInUp,
  pressScaleIn,
  pressScaleOut,
} from '../theme/motion';
import { ms } from '../theme/scale';
import { SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';

type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'BarcodeHub'>,
  NativeStackNavigationProp<MainTabParamList>
>;

/**
 * Funnel Step 1 — barcode only. Premium single-job screen:
 * eyebrow → title → one line → primary scan → secondary enter.
 * Empty lower space is intentional breathing room.
 */
const BarcodeHub = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const scanScale = useSharedValue(1);
  const enterScale = useSharedValue(1);

  const scanAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scanScale.value }],
  }));

  const enterAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: enterScale.value }],
  }));

  const goScan = useCallback(() => {
    navigation.navigate('BarcodeScan');
  }, [navigation]);

  const goEnter = useCallback(() => {
    navigation.navigate('BarcodeManualEntry');
  }, [navigation]);

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + ms(28),
          paddingBottom: insets.bottom + ms(28),
        },
      ]}
    >
      <Animated.View entering={premiumFadeIn} style={styles.hero}>
        <Text style={styles.eyebrow}>{SCAN_GUIDE_COPY.barcodeHubStepBadge}</Text>
        <Text style={styles.title} accessibilityRole="header">
          Your jar’s{' '}
          <Text style={styles.titleAccent}>barcode</Text>
        </Text>
        <Text style={styles.subtitle}>{SCAN_GUIDE_COPY.barcodeHubSubtitle}</Text>
      </Animated.View>

      <Animated.View entering={premiumFadeInUp(90)} style={styles.actions}>
        <Animated.View style={scanAnimStyle}>
          <Pressable
            onPress={goScan}
            onPressIn={() => pressScaleIn(scanScale, 0.98)}
            onPressOut={() => pressScaleOut(scanScale)}
            style={styles.primaryCard}
            accessibilityRole="button"
            accessibilityLabel={SCAN_GUIDE_COPY.barcodeHubScanCard}
          >
            <View style={styles.primaryIconWrap}>
              <AnimatedBarcodeScanIcon />
            </View>
            <Text style={styles.primaryTitle}>
              {SCAN_GUIDE_COPY.barcodeHubScanCard}
            </Text>
            <Text style={styles.primaryBody}>
              {SCAN_GUIDE_COPY.barcodeHubScanCardBody}
            </Text>
          </Pressable>
        </Animated.View>

        <Text style={styles.orLabel}>{SCAN_GUIDE_COPY.barcodeHubOr}</Text>

        <Animated.View style={enterAnimStyle}>
          <Pressable
            onPress={goEnter}
            onPressIn={() => pressScaleIn(enterScale, 0.985)}
            onPressOut={() => pressScaleOut(enterScale)}
            style={styles.secondaryRow}
            accessibilityRole="button"
            accessibilityLabel={SCAN_GUIDE_COPY.barcodeHubEnterCard}
          >
            <View style={styles.secondaryIconWrap}>
              <AnimatedKeypadIcon />
            </View>
            <View style={styles.secondaryTextBlock}>
              <Text style={styles.secondaryTitle}>
                {SCAN_GUIDE_COPY.barcodeHubEnterCard}
              </Text>
              <Text style={styles.secondaryBody}>
                {SCAN_GUIDE_COPY.barcodeHubEnterCardBody}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>

      <View style={styles.breathingRoom} />
    </View>
  );
};

export default BarcodeHub;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
  },
  hero: {
    marginBottom: ms(36),
  },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.primaryDark,
    marginBottom: ms(10),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: ms(32),
    lineHeight: ms(38),
    letterSpacing: -0.8,
    color: colors.text,
    marginBottom: ms(10),
  },
  titleAccent: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(17),
    lineHeight: ms(25),
    color: colors.textSecondary,
    maxWidth: ms(320),
  },
  actions: {
    gap: ms(14),
  },
  primaryCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: ms(36),
    paddingHorizontal: ms(28),
    alignItems: 'center',
    gap: ms(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.06,
    shadowRadius: ms(20),
    elevation: 4,
  },
  primaryIconWrap: {
    width: ms(72),
    height: ms(72),
    borderRadius: ms(36),
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(8),
  },
  primaryTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    lineHeight: ms(28),
    color: colors.text,
    textAlign: 'center',
  },
  primaryBody: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: ms(240),
  },
  orLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.textMuted,
    textAlign: 'center',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(18),
    paddingVertical: ms(16),
    paddingHorizontal: ms(16),
    gap: ms(14),
  },
  secondaryIconWrap: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryTextBlock: {
    flex: 1,
    gap: ms(2),
  },
  secondaryTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    lineHeight: ms(20),
    color: colors.text,
  },
  secondaryBody: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(18),
    color: colors.textSecondary,
  },
  chevron: {
    fontFamily: fonts.regular,
    fontSize: ms(26),
    lineHeight: ms(28),
    color: colors.textMuted,
  },
  breathingRoom: {
    flex: 1,
  },
});
