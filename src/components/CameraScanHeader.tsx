import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ProductScanSession } from '../types/productScanSession';
import { getProductSessionDisplay } from '../utils/productSessionDisplay';
import type { ScanBannerVariant } from '../vision/scanSessionCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export const CAMERA_HEADER_ROW_HEIGHT = ms(36);
export const CAMERA_HEADER_PRODUCT_HEIGHT = ms(48);
export const CAMERA_HEADER_SUBTITLE_HEIGHT = ms(28);

type CameraScanHeaderProps = {
  topInset: number;
  onBack: () => void;
  onOpenSetupGuide?: () => void;
  showSetupGuide?: boolean;
  title?: string;
  subtitle?: string;
  showSubtitle?: boolean;
  subtitleVariant?: ScanBannerVariant;
  productSession?: ProductScanSession;
};

const CameraScanHeader = ({
  topInset,
  onBack,
  title = SCAN_GUIDE_COPY.cameraTitle,
  subtitle = SCAN_GUIDE_COPY.cameraSubtitle,
  showSubtitle = true,
  productSession,
}: CameraScanHeaderProps) => {
  const productDisplay = useMemo(
    () =>
      productSession != null ? getProductSessionDisplay(productSession) : null,
    [productSession],
  );

  const showProductRow = productDisplay != null;
  const showSubtitleRow =
    showSubtitle && !showProductRow && subtitle.length > 0;

  return (
    <View style={[styles.header, { paddingTop: topInset + ms(6) }]}>
      <View style={styles.toolbar}>
        <TouchableOpacity
          onPress={onBack}
          accessibilityLabel="Go back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.88}
          style={styles.backBtn}
        >
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {showProductRow && productDisplay != null ? (
        <View
          style={styles.productCard}
          accessibilityLabel={
            productDisplay.isUnknown
              ? `New jar barcode ${productDisplay.barcode}`
              : `${productDisplay.name}${
                  productDisplay.metaLine
                    ? `, ${productDisplay.metaLine}`
                    : ''
                }`
          }
        >
          {productDisplay.imageUrl ? (
            <Image
              source={{ uri: productDisplay.imageUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
              <Text style={styles.placeholderGlyph}>
                {productDisplay.isUnknown ? '▦' : '●'}
              </Text>
            </View>
          )}

          <View style={styles.productText}>
            {productDisplay.eyebrow ? (
              <Text style={styles.productEyebrow} numberOfLines={1}>
                {productDisplay.eyebrow}
              </Text>
            ) : null}
            <Text
              style={[
                styles.productName,
                productDisplay.isUnknown && styles.productBarcode,
              ]}
              numberOfLines={1}
            >
              {productDisplay.name}
            </Text>
            {productDisplay.metaLine ? (
              <Text style={styles.productMeta} numberOfLines={1}>
                {productDisplay.metaLine}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {showSubtitleRow ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};

export function getCameraHeaderHeight(
  topInset: number,
  options?: { hasProduct?: boolean; hasSubtitle?: boolean },
): number {
  const hasProduct = options?.hasProduct ?? false;
  const hasSubtitle = options?.hasSubtitle ?? false;

  return (
    topInset +
    ms(6) +
    CAMERA_HEADER_ROW_HEIGHT +
    (hasProduct ? ms(8) + CAMERA_HEADER_PRODUCT_HEIGHT : 0) +
    (hasSubtitle ? ms(6) + CAMERA_HEADER_SUBTITLE_HEIGHT : 0) +
    ms(6)
  );
}

export default CameraScanHeader;

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 12,
    paddingHorizontal: ms(14),
    gap: ms(8),
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: CAMERA_HEADER_ROW_HEIGHT,
  },
  backBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(22),
    lineHeight: ms(26),
    marginTop: -ms(1),
    color: colors.primaryDark,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    letterSpacing: -0.2,
    color: colors.white,
    paddingHorizontal: ms(10),
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    paddingVertical: ms(8),
    paddingHorizontal: ms(10),
    borderRadius: ms(14),
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    minHeight: CAMERA_HEADER_PRODUCT_HEIGHT,
  },
  thumbnail: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(8),
    backgroundColor: colors.primaryMuted,
  },
  thumbnailPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderGlyph: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.primaryDark,
  },
  productText: {
    flex: 1,
    gap: ms(1),
  },
  productEyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(9),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.primaryDark,
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    lineHeight: ms(16),
    letterSpacing: -0.2,
    color: colors.text,
  },
  productBarcode: {
    fontFamily: fonts.medium,
    letterSpacing: 0.6,
  },
  productMeta: {
    fontFamily: fonts.regular,
    fontSize: ms(11),
    lineHeight: ms(14),
    color: colors.textSecondary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    lineHeight: ms(16),
    textAlign: 'center',
    color: 'rgba(255,255,255,0.88)',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
