import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import ScanLidOverlay from '../components/ScanLidOverlay';
import { getLidRecommendation } from '../catalog/lidCatalog';
import { registerBarcodeInInventory } from '../api/barcodeInventoryApi';
import {
  computeMatchPercent,
  formatScanTip,
} from '../catalog/matchResultFormat';
import type { AppStackParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import {
  premiumFadeIn,
  premiumFadeInUp,
  pressScaleIn,
  pressScaleOut,
} from '../theme/motion';
import { ms, mvs } from '../theme/scale';
import { SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { formatBarcodeDisplay } from '../utils/productSessionDisplay';

type ScanResultRoute = RouteProp<AppStackParamList, 'ScanResult'>;
type Navigation = NativeStackNavigationProp<AppStackParamList, 'ScanResult'>;

const ScanResult = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<ScanResultRoute>();
  const insets = useSafeAreaInsets();
  const { filePath, result, productSession } = route.params;
  const imageUri = filePath.startsWith('file://')
    ? filePath
    : `file://${filePath}`;

  const recommendation = useMemo(
    () => getLidRecommendation(result.diameterMm),
    [result.diameterMm],
  );

  const lidMeasured = result.isCircular && result.diameterMm != null;
  const cardCalibrated = result.scaleSource === 'card';
  const needsCard = lidMeasured && !cardCalibrated;
  const success = lidMeasured && cardCalibrated && recommendation != null;

  const matchPercent =
    recommendation != null
      ? computeMatchPercent(recommendation.absDeltaMm, recommendation.ambiguous)
      : null;

  const scanTip = formatScanTip(result);
  const scanOverlay = result.scanOverlay ?? result.contourDebug;
  const showLidOverlay = scanOverlay != null;

  const registerStartedRef = useRef(false);

  const ctaScale = useSharedValue(1);
  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  const productDisplayName = useMemo(() => {
    if (productSession == null) {
      return null;
    }
    if (productSession.inventoryProductName) {
      return productSession.inventoryProductName;
    }
    if (productSession.openFoodFacts?.productName) {
      return productSession.openFoodFacts.productName;
    }
    return formatBarcodeDisplay(productSession.barcode);
  }, [productSession]);

  const productBrand =
    productSession?.inventoryBrand ||
    productSession?.openFoodFacts?.brands ||
    '';

  const sizeMismatch =
    success &&
    recommendation != null &&
    productSession?.expectedSizeCode != null &&
    productSession.expectedSizeCode !== recommendation.sizeCode;

  useEffect(() => {
    if (
      registerStartedRef.current ||
      !success ||
      recommendation == null ||
      productSession == null ||
      productSession.inventoryFound === true
    ) {
      return;
    }

    registerStartedRef.current = true;
    const brand =
      productSession.inventoryBrand ||
      productSession.openFoodFacts?.brands ||
      '';
    const productName =
      productSession.inventoryProductName ||
      productSession.openFoodFacts?.productName ||
      '';

    void registerBarcodeInInventory({
      barcode: productSession.barcode,
      sizeCode: recommendation.sizeCode,
      brand: brand || undefined,
      productName: productName || undefined,
    });
  }, [success, recommendation, productSession]);

  const goToDesign = () => {
    if (recommendation == null) {
      return;
    }
    navigation.navigate('DesignLid', {
      matchedProductId: recommendation.product.id,
      matchPercent: matchPercent ?? undefined,
    });
  };

  const rescan = () => navigation.goBack();

  const eyebrow = success
    ? SCAN_GUIDE_COPY.resultEyebrowSuccess
    : SCAN_GUIDE_COPY.resultEyebrowRetry;

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + ms(12),
          paddingBottom: insets.bottom + ms(20),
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View entering={premiumFadeIn} style={styles.hero}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.title} accessibilityRole="header">
            Your <Text style={styles.titleAccent}>lid</Text>
          </Text>
          {success && recommendation != null && matchPercent != null ? (
            <Text style={styles.subtitle}>
              {recommendation.subtitle}
            </Text>
          ) : (
            <Text style={styles.subtitle}>
              {!result.isCircular
                ? result.failureReason ??
                  'Center the lid in the guide and try again.'
                : needsCard
                ? SCAN_GUIDE_COPY.resultRetryWithCard
                : recommendation?.subtitle ??
                  SCAN_GUIDE_COPY.resultRetrySurface}
            </Text>
          )}
        </Animated.View>

        {success && recommendation != null && matchPercent != null ? (
          <Animated.View entering={premiumFadeInUp(70)} style={styles.card}>
            <View style={styles.matchPill}>
              <Text style={styles.matchPillText}>{matchPercent}% fit</Text>
            </View>

            <View style={styles.heroImageFrame}>
              <Image
                source={recommendation.product.image}
                style={styles.heroImage}
                resizeMode="cover"
              />
            </View>

            <Text style={styles.sizeLabel}>{recommendation.title}</Text>

            {productSession != null && productDisplayName != null ? (
              <View style={styles.productBlock}>
                <Text style={styles.productLabel}>Jar</Text>
                <Text style={styles.productName} numberOfLines={2}>
                  {productDisplayName}
                </Text>
                {productBrand ? (
                  <Text style={styles.productBrand} numberOfLines={1}>
                    {productBrand}
                  </Text>
                ) : null}
                {sizeMismatch ? (
                  <Text style={styles.warnLine}>
                    {SCAN_GUIDE_COPY.resultSizeMismatch(
                      productSession.expectedSizeCode!,
                      recommendation.sizeCode,
                    )}
                  </Text>
                ) : productSession.flowMode === 'validation' &&
                  productSession.expectedSizeCode != null ? (
                  <Text style={styles.saveLine}>
                    {SCAN_GUIDE_COPY.resultSizeMatch(recommendation.sizeCode)}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </Animated.View>
        ) : (
          <Animated.View entering={premiumFadeInUp(70)} style={styles.card}>
            <Text style={styles.fallbackTitle}>
              {!result.isCircular
                ? 'Couldn’t detect your lid'
                : needsCard
                ? SCAN_GUIDE_COPY.resultAddCard
                : 'No fit found'}
            </Text>
            {showLidOverlay ? (
              <View style={styles.scanPreview}>
                <ScanLidOverlay
                  imageUri={imageUri}
                  overlay={scanOverlay!}
                  variant="customer"
                />
              </View>
            ) : (
              <View style={styles.scanPreview}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.scanImage}
                  resizeMode="cover"
                />
              </View>
            )}
            {scanTip ? <Text style={styles.tipText}>{scanTip}</Text> : null}
          </Animated.View>
        )}
      </ScrollView>

      <Animated.View entering={premiumFadeInUp(140)} style={styles.footer}>
        {success && recommendation != null ? (
          <Animated.View style={ctaAnimStyle}>
            <Pressable
              onPress={goToDesign}
              onPressIn={() => pressScaleIn(ctaScale)}
              onPressOut={() => pressScaleOut(ctaScale)}
              style={styles.primaryButton}
              accessibilityRole="button"
              accessibilityLabel="Design your lid"
            >
              <Text style={styles.primaryButtonText}>Design your lid</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        <Pressable
          onPress={rescan}
          style={styles.secondaryLink}
          accessibilityRole="button"
          accessibilityLabel="Rescan"
        >
          <Text style={styles.secondaryLinkText}>Rescan</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default ScanResult;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
  },
  topBar: {
    marginBottom: ms(12),
  },
  backBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(24),
    lineHeight: ms(28),
    marginTop: -ms(2),
    color: colors.primaryDark,
  },
  scrollContent: {
    gap: ms(18),
    paddingBottom: ms(12),
  },
  hero: {
    marginBottom: ms(4),
  },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.primaryDark,
    marginBottom: ms(8),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: ms(28),
    lineHeight: ms(34),
    letterSpacing: -0.7,
    color: colors.text,
    marginBottom: ms(8),
  },
  titleAccent: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    maxWidth: ms(320),
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: ms(18),
    paddingHorizontal: ms(18),
    gap: ms(10),
  },
  matchPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryMuted,
    paddingVertical: ms(5),
    paddingHorizontal: ms(10),
    borderRadius: ms(20),
  },
  matchPillText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    letterSpacing: 0.2,
    color: colors.primaryDark,
  },
  heroImageFrame: {
    borderRadius: ms(14),
    overflow: 'hidden',
    backgroundColor: colors.primaryMuted,
  },
  heroImage: {
    width: '100%',
    height: mvs(160),
  },
  sizeLabel: {
    fontFamily: fonts.bold,
    fontSize: ms(22),
    lineHeight: ms(28),
    letterSpacing: -0.4,
    color: colors.text,
  },
  productBlock: {
    marginTop: ms(4),
    paddingTop: ms(12),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: ms(3),
  },
  productLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: ms(2),
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    lineHeight: ms(20),
    color: colors.text,
  },
  productBrand: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: colors.textSecondary,
  },
  saveLine: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.primaryDark,
    marginTop: ms(4),
  },
  warnLine: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.warning,
    marginTop: ms(4),
  },
  fallbackTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    lineHeight: ms(24),
    color: colors.text,
  },
  scanPreview: {
    borderRadius: ms(14),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  scanImage: {
    width: '100%',
    height: mvs(180),
  },
  tipText: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(19),
    color: colors.textSecondary,
  },
  footer: {
    gap: ms(8),
    paddingTop: ms(8),
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: ms(14),
    paddingHorizontal: ms(28),
    borderRadius: ms(50),
    alignItems: 'center',
    minHeight: ms(50),
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.white,
  },
  secondaryLink: {
    alignSelf: 'center',
    paddingVertical: ms(8),
  },
  secondaryLinkText: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
});
