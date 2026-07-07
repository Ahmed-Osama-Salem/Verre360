import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import ScanLidOverlay from '../components/ScanLidOverlay';
import ScanDebugCopyPanel from '../components/ScanDebugCopyPanel';
import { getLidRecommendation } from '../catalog/lidCatalog';
import { registerBarcodeInInventory } from '../api/barcodeInventoryApi';
import {
  buildCustomerScanSummaryRows,
  computeMatchPercent,
  formatScanTip,
} from '../catalog/matchResultFormat';
import type { AppStackParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, mvs } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';

type ScanResultRoute = RouteProp<AppStackParamList, 'ScanResult'>;
type Navigation = NativeStackNavigationProp<AppStackParamList, 'ScanResult'>;

const ScanResult = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<ScanResultRoute>();
  const insets = useSafeAreaInsets();
  const { filePath, result, productSession, debugLog } = route.params;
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

  const scanSummaryRows = useMemo(
    () =>
      buildCustomerScanSummaryRows({
        result,
        recommendation,
        matchPercent,
      }),
    [result, recommendation, matchPercent],
  );

  const scanTip = formatScanTip(result);
  const scanOverlay = result.scanOverlay ?? result.contourDebug;
  const showLidOverlay = scanOverlay != null;

  const registerStartedRef = useRef(false);

  const productDisplayName = useMemo(() => {
    if (productSession == null) {
      return null;
    }
    if (productSession.openFoodFacts?.productName) {
      return productSession.openFoodFacts.productName;
    }
    if (productSession.inventoryProductName) {
      return productSession.inventoryProductName;
    }
    return productSession.barcode;
  }, [productSession]);

  const productImageUrl = productSession?.openFoodFacts?.imageUrl ?? null;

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
      productSession.openFoodFacts?.brands ??
      productSession.inventoryBrand ??
      '';
    const productName =
      productSession.openFoodFacts?.productName ??
      productSession.inventoryProductName ??
      '';

    void registerBarcodeInInventory({
      barcode: productSession.barcode,
      sizeCode: recommendation.sizeCode,
      brand: brand || undefined,
      productName: productName || undefined,
    }).then(() => {
      // Silent — barcode registration is internal only.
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

  return (
    <View style={screenStyles.screen}>
      <ScreenHeader
        title="Your lid"
        onBack={() => navigation.goBack()}
        style={{ paddingTop: insets.top + ms(8), marginBottom: ms(12) }}
      />

      {debugLog != null && debugLog.length > 0 ? (
        <View style={styles.debugLogTop}>
          <ScanDebugCopyPanel debugLog={debugLog} />
        </View>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + ms(32) },
        ]}
      >

        {success && recommendation != null && matchPercent != null ? (
          <View style={styles.successCard}>
            {matchPercent != null ? (
              <View style={styles.matchBadge}>
                <Text style={styles.matchBadgeText}>{matchPercent}% fit</Text>
              </View>
            ) : null}

            <View style={styles.heroImageFrame}>
              <Image
                source={recommendation.product.image}
                style={styles.heroImage}
                resizeMode="cover"
              />
            </View>

            <Text style={styles.successTitle}>{recommendation.title}</Text>
            <Text style={styles.successSubtitle}>
              {recommendation.subtitle}
            </Text>

            <View style={styles.cardDivider} />

            <TouchableOpacity
              style={[screenStyles.primaryButton, styles.designButton]}
              onPress={goToDesign}
              activeOpacity={0.88}
            >
              <Text style={screenStyles.primaryButtonText}>
                Design your lid
              </Text>
              <Text style={styles.designButtonArrow}>→</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[screenStyles.secondaryButton, styles.rescanButton]}
              onPress={rescan}
              activeOpacity={0.88}
            >
              <Text style={styles.rescanSpark}>✦</Text>
              <Text style={screenStyles.secondaryButtonText}>Rescan</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackTitle}>
              {!result.isCircular
                ? 'We could not detect your lid'
                : needsCard
                ? SCAN_GUIDE_COPY.resultAddCard
                : 'Could not find a fit'}
            </Text>
            <Text style={styles.fallbackBody}>
              {!result.isCircular
                ? result.failureReason ??
                  'Center the lid in the guide on a light flat surface and try again.'
                : needsCard
                ? SCAN_GUIDE_COPY.resultRetryWithCard
                : recommendation?.subtitle ??
                  SCAN_GUIDE_COPY.resultRetrySurface}
            </Text>
            <View style={styles.cardDivider} />
            <TouchableOpacity
              style={[screenStyles.secondaryButton, styles.rescanButton]}
              onPress={rescan}
              activeOpacity={0.88}
            >
              <Text style={styles.rescanSpark}>✦</Text>
              <Text style={screenStyles.secondaryButtonText}>Rescan</Text>
            </TouchableOpacity>
          </View>
        )}

        {productSession != null && productDisplayName != null ? (
          <View style={styles.productCard}>
            <Text style={screenStyles.sectionEyebrow}>
              {SCAN_GUIDE_COPY.resultProductEyebrow}
            </Text>
            {productImageUrl ? (
              <View style={styles.productImageFrame}>
                <Image
                  source={{ uri: productImageUrl }}
                  style={styles.productImage}
                  resizeMode="contain"
                />
              </View>
            ) : null}
            <Text style={styles.productTitle}>{productDisplayName}</Text>
            {productSession.openFoodFacts?.brands ? (
              <Text style={styles.productBrand}>
                {productSession.openFoodFacts.brands}
              </Text>
            ) : null}
            {productSession.expectedSizeCode &&
            productSession.inventoryBrand &&
            productSession.inventoryProductName ? (
              <Text style={styles.productInventoryLine}>
                {SCAN_GUIDE_COPY.resultInventoryLine(
                  productSession.expectedSizeCode,
                  productSession.inventoryBrand,
                  productSession.inventoryProductName,
                )}
              </Text>
            ) : null}
            {sizeMismatch && recommendation != null ? (
              <Text style={styles.sizeComparisonLine}>
                {SCAN_GUIDE_COPY.resultSizeMismatch(
                  productSession.expectedSizeCode!,
                  recommendation.sizeCode,
                )}
              </Text>
            ) : productSession.flowMode === 'validation' &&
              success &&
              recommendation != null &&
              productSession.expectedSizeCode != null &&
              !sizeMismatch ? (
              <Text style={styles.sizeMatchLine}>
                {SCAN_GUIDE_COPY.resultSizeMatch(recommendation.sizeCode)}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.scanSection}>
          <Text style={screenStyles.sectionEyebrow}>Your scan</Text>
          {showLidOverlay ? (
            <ScanLidOverlay
              imageUri={imageUri}
              overlay={scanOverlay!}
              variant="customer"
            />
          ) : (
            <View style={styles.scanImageCard}>
              <Image
                source={{ uri: imageUri }}
                style={styles.scanImage}
                resizeMode="cover"
              />
            </View>
          )}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Scan summary</Text>
            {scanSummaryRows.map(row => (
              <View key={row.label} style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{row.label}</Text>
                <Text
                  style={[
                    styles.summaryValue,
                    row.positive === true && styles.summaryValuePositive,
                    row.positive === false && styles.summaryValueNegative,
                  ]}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          {scanTip ? (
            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>Tip</Text>
              <Text style={styles.tipText}>{scanTip}</Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.homeLink}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
          activeOpacity={0.7}
        >
          <Text style={styles.homeLinkText}>Back to Home</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

export default ScanResult;

const styles = StyleSheet.create({
  debugLogTop: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    marginBottom: ms(12),
  },
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    gap: ms(22),
  },
  successCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(22),
    borderWidth: 1,
    borderColor: colors.border,
    padding: ms(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(6) },
    shadowOpacity: 0.06,
    shadowRadius: ms(16),
    elevation: 3,
  },
  matchBadge: {
    alignSelf: 'center',
    backgroundColor: colors.primaryDark,
    paddingVertical: ms(8),
    paddingHorizontal: ms(22),
    borderRadius: ms(50),
    marginBottom: ms(16),
  },
  matchBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.white,
    letterSpacing: 0.3,
  },
  heroImageFrame: {
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.primaryMuted,
    marginBottom: ms(16),
  },
  heroImage: {
    width: '100%',
    height: mvs(200),
  },
  successTitle: {
    fontFamily: fonts.bold,
    fontSize: ms(26),
    lineHeight: ms(32),
    color: colors.text,
    textAlign: 'center',
    marginBottom: ms(8),
  },
  successSubtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: ms(18),
  },
  designButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    marginBottom: ms(12),
  },
  designButtonArrow: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: colors.white,
  },
  rescanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
  },
  rescanSpark: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.primaryDark,
  },
  fallbackCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(22),
    borderWidth: 1,
    borderColor: colors.border,
    padding: ms(20),
  },
  fallbackTitle: {
    fontFamily: fonts.bold,
    fontSize: ms(24),
    color: colors.text,
    marginBottom: ms(8),
  },
  fallbackBody: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
  },
  scanSection: {
    gap: ms(12),
  },
  scanImageCard: {
    borderRadius: ms(16),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  scanImage: {
    width: '100%',
    height: mvs(240),
  },
  summaryCard: {
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: ms(16),
    gap: ms(12),
  },
  summaryTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.text,
    marginBottom: ms(2),
  },
  summaryRow: {
    gap: ms(4),
  },
  summaryLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(21),
    color: colors.textSecondary,
  },
  summaryValuePositive: {
    color: colors.primaryDark,
    fontFamily: fonts.medium,
  },
  summaryValueNegative: {
    color: colors.error,
    fontFamily: fonts.medium,
  },
  tipCard: {
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    backgroundColor: colors.primaryMuted,
    padding: ms(14),
    gap: ms(4),
  },
  tipTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.primaryDark,
  },
  tipText: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
    lineHeight: ms(20),
  },
  homeLink: {
    alignSelf: 'center',
    paddingVertical: ms(8),
  },
  homeLinkText: {
    fontFamily: fonts.medium,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
  productCard: {
    ...screenStyles.card,
    gap: ms(8),
  },
  productImageFrame: {
    borderRadius: ms(12),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginTop: ms(4),
    marginBottom: ms(4),
  },
  productImage: {
    width: '100%',
    height: mvs(140),
  },
  productTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: colors.text,
  },
  productBrand: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  productInventoryLine: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.primaryDark,
    marginTop: ms(4),
  },
  sizeComparisonLine: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.warning,
    marginTop: ms(6),
  },
  sizeMatchLine: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.primaryDark,
    marginTop: ms(6),
  },
});
