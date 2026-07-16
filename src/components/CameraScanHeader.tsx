import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ProductScanSession } from '../types/productScanSession';
import { getProductSessionDisplay } from '../utils/productSessionDisplay';
import type { ScanBannerVariant } from '../vision/scanSessionCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export const CAMERA_HEADER_ROW_HEIGHT = ms(44);
export const CAMERA_HEADER_PRODUCT_HEIGHT = ms(52);
export const CAMERA_HEADER_SUBTITLE_HEIGHT = ms(36);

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
  onOpenSetupGuide,
  showSetupGuide = false,
  title = SCAN_GUIDE_COPY.cameraTitle,
  subtitle = SCAN_GUIDE_COPY.cameraSubtitle,
  showSubtitle = true,
  subtitleVariant: _subtitleVariant = 'default',
  productSession,
}: CameraScanHeaderProps) => {
  const productDisplay = useMemo(
    () =>
      productSession != null ? getProductSessionDisplay(productSession) : null,
    [productSession],
  );

  const productMeta = useMemo(() => {
    if (productDisplay == null) {
      return null;
    }
    const parts: string[] = [];
    if (productDisplay.brand) {
      parts.push(productDisplay.brand);
    }
    if (productDisplay.sizeCode) {
      parts.push(`Size ${productDisplay.sizeCode}`);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  }, [productDisplay]);

  const showProductRow = productDisplay != null;
  const showSubtitleRow =
    showSubtitle && !showProductRow && subtitle.length > 0;

  return (
    <View style={[styles.header, { paddingTop: topInset + ms(8) }]}>
      <View style={styles.panel}>
        <View style={styles.toolbar}>
          <TouchableOpacity
            onPress={onBack}
            accessibilityLabel="Go back"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.88}
            style={styles.backBtn}
          >
            <Text style={styles.backChevron}>‹</Text>
            {/* <Text style={styles.backLabel}>Back</Text> */}
          </TouchableOpacity>

          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>

          {/* {showSetupGuide && onOpenSetupGuide ? (
            <TouchableOpacity
              onPress={onOpenSetupGuide}
              accessibilityLabel="Open setup guide"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.88}
              style={styles.guideBtn}
            >
              <Text style={styles.guideText}>
                {SCAN_GUIDE_COPY.setupGuideButton}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.sideSpacer} />
          )} */}
        </View>

        {showProductRow && productDisplay != null ? (
          <View style={styles.productRow}>
            {productDisplay.imageUrl ? (
              <Image
                source={{ uri: productDisplay.imageUrl }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
                <Text style={styles.placeholderLetter}>
                  {productDisplay.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.productText}>
              <Text style={styles.productName} numberOfLines={1}>
                {productDisplay.name}
              </Text>
              {productMeta ? (
                <Text style={styles.productMeta} numberOfLines={1}>
                  {productMeta}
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
    ms(8) +
    ms(10) +
    CAMERA_HEADER_ROW_HEIGHT +
    (hasProduct ? ms(10) + CAMERA_HEADER_PRODUCT_HEIGHT : 0) +
    (hasSubtitle ? ms(8) + CAMERA_HEADER_SUBTITLE_HEIGHT : 0) +
    ms(10) +
    ms(8)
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
    paddingBottom: ms(8),
  },
  panel: {
    // backgroundColor: colors.primaryMuted,
    borderRadius: ms(16),
    paddingHorizontal: ms(12),
    paddingVertical: ms(10),
    gap: ms(10),
    // flex: 1,
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: ms(4) },
    // shadowOpacity: 0.14,
    // shadowRadius: ms(12),
    // elevation: 6,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: CAMERA_HEADER_ROW_HEIGHT,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(2),
    minHeight: ms(36),
    minWidth: ms(40),
    justifyContent: 'center',
    paddingHorizontal: ms(10),
    paddingVertical: ms(6),
    borderRadius: ms(40),
    backgroundColor: colors.white,
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(24),
    lineHeight: ms(28),
    marginTop: -ms(2),
    color: colors.primary,
  },
  backLabel: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.primaryDark,
  },
  title: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: ms(24),
    color: colors.white,
    // textAlign: 'center',
    paddingHorizontal: ms(10),
  },
  guideBtn: {
    minWidth: ms(72),
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingVertical: ms(4),
  },
  guideText: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.primary,
  },
  sideSpacer: {
    minWidth: ms(72),
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    paddingTop: ms(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  thumbnail: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(8),
    backgroundColor: colors.primaryMuted,
  },
  thumbnailPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderLetter: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.primaryDark,
  },
  productText: {
    flex: 1,
    gap: ms(2),
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    lineHeight: ms(18),
    color: colors.text,
  },
  productMeta: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    lineHeight: ms(16),
    color: colors.textSecondary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(18),
    textAlign: 'center',
    color: colors.textSecondary,
    paddingHorizontal: ms(4),
  },
});
