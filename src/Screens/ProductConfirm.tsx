import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { CompositeNavigationProp, RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { getRecommendationForSizeCode } from '../catalog/lidCatalog';
import { computeMatchPercent } from '../catalog/matchResultFormat';
import type {
  AppStackParamList,
  MainTabParamList,
  ScanFlowParamList,
} from '../Navigation/types';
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

type Route = RouteProp<ScanFlowParamList, 'ProductConfirm'>;
type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'ProductConfirm'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList>,
    NativeStackNavigationProp<AppStackParamList>
  >
>;

/**
 * Post-barcode confirm — sheet decides known/unknown; OFF fills missing name/brand.
 * Known jar → design. Unknown → lid scan (Step 2).
 */
const ProductConfirm = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const { session, inventory } = route.params;
  const isKnown = inventory.found;
  const ctaScale = useSharedValue(1);

  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  const { displayName, displayBrand } = useMemo(() => {
    const name =
      session.inventoryProductName ||
      session.openFoodFacts?.productName ||
      session.barcode;
    const brand =
      session.inventoryBrand || session.openFoodFacts?.brands || '';
    return { displayName: name, displayBrand: brand };
  }, [session]);

  const goToDesignLid = useCallback(() => {
    if (!inventory.found) {
      return;
    }
    const recommendation = getRecommendationForSizeCode(inventory.sizeCode);
    if (recommendation == null) {
      return;
    }
    const matchPercent = computeMatchPercent(recommendation.absDeltaMm, false);
    navigation.navigate('DesignLid', {
      matchedProductId: recommendation.product.id,
      matchPercent,
    });
  }, [inventory, navigation]);

  const goToDiscoveryScan = useCallback(() => {
    navigation.navigate('CameraScan', {
      productSession: {
        ...session,
        flowMode: 'discovery',
      },
    });
  }, [navigation, session]);

  const onPrimary = isKnown ? goToDesignLid : goToDiscoveryScan;

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + ms(16),
          paddingBottom: insets.bottom + ms(28),
        },
      ]}
    >
      <Animated.View entering={premiumFadeIn} style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.backChevron}>‹</Text>
        </Pressable>
      </Animated.View>

      <Animated.View entering={premiumFadeIn} style={styles.hero}>
        <Text style={styles.eyebrow}>
          {isKnown
            ? SCAN_GUIDE_COPY.productConfirmMatchedEyebrow
            : SCAN_GUIDE_COPY.productConfirmNewEyebrow}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          Your <Text style={styles.titleAccent}>jar</Text>
        </Text>
        <Text style={styles.subtitle}>
          {isKnown
            ? SCAN_GUIDE_COPY.productConfirmMatchedSubtitle
            : SCAN_GUIDE_COPY.productConfirmNewBody}
        </Text>
      </Animated.View>

      <Animated.View entering={premiumFadeInUp(90)} style={styles.card}>
        {isKnown ? (
          <Text style={styles.sizeLabel}>
            {SCAN_GUIDE_COPY.productConfirmSizeLabel(inventory.sizeCode)}
          </Text>
        ) : null}

        <Text style={styles.productName} numberOfLines={3}>
          {displayName}
        </Text>

        {displayBrand ? (
          <Text style={styles.brand} numberOfLines={1}>
            {displayBrand}
          </Text>
        ) : null}

        <View style={styles.barcodeBlock}>
          <Text style={styles.barcodeLabel}>Barcode</Text>
          <Text style={styles.barcodeValue}>{session.barcode}</Text>
        </View>
      </Animated.View>

      <View style={styles.breathingRoom} />

      <Animated.View entering={premiumFadeInUp(160)} style={styles.footer}>
        <Animated.View style={ctaAnimStyle}>
          <Pressable
            onPress={onPrimary}
            onPressIn={() => pressScaleIn(ctaScale)}
            onPressOut={() => pressScaleOut(ctaScale)}
            style={styles.primaryButton}
            accessibilityRole="button"
            accessibilityLabel={
              isKnown
                ? SCAN_GUIDE_COPY.productConfirmDesignLid
                : SCAN_GUIDE_COPY.productConfirmScanLid
            }
          >
            <Text style={styles.primaryButtonText}>
              {isKnown
                ? SCAN_GUIDE_COPY.productConfirmDesignLid
                : SCAN_GUIDE_COPY.productConfirmScanLid}
            </Text>
          </Pressable>
        </Animated.View>

        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.secondaryLink}
          accessibilityRole="button"
          accessibilityLabel={SCAN_GUIDE_COPY.productConfirmNotMyJar}
        >
          <Text style={styles.secondaryLinkText}>
            {SCAN_GUIDE_COPY.productConfirmNotMyJar}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default ProductConfirm;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
  },
  topBar: {
    marginBottom: ms(18),
  },
  backBtn: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(28),
    lineHeight: ms(32),
    marginTop: -ms(2),
    color: colors.primaryDark,
  },
  hero: {
    marginBottom: ms(28),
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: ms(28),
    paddingHorizontal: ms(24),
    gap: ms(6),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.06,
    shadowRadius: ms(20),
    elevation: 4,
  },
  sizeLabel: {
    fontFamily: fonts.bold,
    fontSize: ms(28),
    lineHeight: ms(34),
    color: colors.primaryDark,
    marginBottom: ms(4),
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    lineHeight: ms(28),
    color: colors.text,
  },
  brand: {
    fontFamily: fonts.medium,
    fontSize: ms(16),
    lineHeight: ms(22),
    color: colors.textSecondary,
  },
  barcodeBlock: {
    marginTop: ms(16),
    paddingTop: ms(16),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: ms(4),
  },
  barcodeLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  barcodeValue: {
    fontFamily: fonts.medium,
    fontSize: ms(17),
    letterSpacing: ms(1.5),
    color: colors.text,
  },
  breathingRoom: {
    flex: 1,
  },
  footer: {
    gap: ms(12),
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: ms(16),
    paddingHorizontal: ms(32),
    borderRadius: ms(50),
    alignItems: 'center',
    minHeight: ms(54),
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
  },
  secondaryLink: {
    alignSelf: 'center',
    paddingVertical: ms(10),
  },
  secondaryLinkText: {
    fontFamily: fonts.medium,
    fontSize: ms(15),
    color: colors.textSecondary,
  },
});
