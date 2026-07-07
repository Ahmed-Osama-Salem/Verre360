import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import {
  useScanHudDensity,
  type ScanHudDensity,
} from '../hooks/useScanHudDensity';
import type { ProductScanSession } from '../types/productScanSession';
import { getProductSessionDisplay } from '../utils/productSessionDisplay';
import type { DistanceGuidanceState } from '../vision/scanCaptureReadiness';
import ScanProgressChips, { getScanProgressSummary } from './ScanProgressChips';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { hudMs } from '../theme/scale';

type ScanSessionHudProps = {
  topInset: number;
  /** Y position for the progress panel (above guide frame). */
  panelTop: number;
  frameSideInset?: number;
  onBack: () => void;
  title?: string;
  productSession?: ProductScanSession;
  scanActive: boolean;
  cardFound: boolean;
  lidFound: boolean;
  distanceGood: boolean;
  distanceState: DistanceGuidanceState;
  isBurstCapturing: boolean;
};

function topPaddingFor(density: ScanHudDensity, topInset: number): number {
  return topInset + (density === 'tight' ? hudMs(2) : hudMs(4));
}

const ScanSessionHud = ({
  topInset,
  panelTop,
  frameSideInset = 0,
  onBack,
  title = SCAN_GUIDE_COPY.cameraTitle,
  productSession,
  scanActive,
  cardFound,
  lidFound,
  distanceGood,
  distanceState,
  isBurstCapturing,
}: ScanSessionHudProps) => {
  const density = useScanHudDensity();

  const progress = useMemo(
    () =>
      getScanProgressSummary({
        scanActive,
        cardFound,
        lidFound,
        distanceGood,
        distanceState,
        isBurstCapturing,
      }),
    [
      scanActive,
      cardFound,
      distanceGood,
      distanceState,
      isBurstCapturing,
      lidFound,
    ],
  );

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

  const screenTitle =
    productDisplay != null && density !== 'regular'
      ? productDisplay.name
      : title;

  const badgeLabel = SCAN_GUIDE_COPY.scanProgressStep(
    progress.completed,
    progress.total,
  );

  const hintEmphasis =
    isBurstCapturing || (scanActive && cardFound && lidFound && distanceGood);

  const sideInset = Math.max(hudMs(8), frameSideInset);

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View
        style={[
          styles.headerHost,
          { paddingTop: topPaddingFor(density, topInset) },
        ]}
        pointerEvents="box-none"
      >
        <View style={[styles.headerBar, { marginHorizontal: sideInset }]}>
          <TouchableOpacity
            onPress={onBack}
            accessibilityLabel="Go back"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.88}
            style={styles.backBtn}
          >
            <Text style={styles.backChevron}>‹</Text>
            <Text style={styles.backLabel}>Back</Text>
          </TouchableOpacity>

          <View style={styles.titleCluster}>
            <Text style={styles.screenTitle} numberOfLines={1}>
              {screenTitle}
            </Text>
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badgeLabel}</Text>
          </View>
        </View>

        {productDisplay != null && density === 'regular' ? (
          <View style={[styles.productRow, { marginHorizontal: sideInset }]}>
            {productDisplay.imageUrl ? (
              <Image
                source={{ uri: productDisplay.imageUrl }}
                style={styles.productThumb}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.productThumb, styles.thumbnailPlaceholder]}>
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
                <Text style={styles.productMetaLine} numberOfLines={1}>
                  {productMeta}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>

      <View
        style={[styles.panelHost, { top: panelTop - 80 }]}
        pointerEvents="box-none"
      >
        <View
          style={[
            styles.panel,
            styles.panelMinimal,
            density === 'tight' && styles.panelTight,
          ]}
        >
          <View style={styles.accentBar} />

          <Text
            style={[
              styles.hint,
              styles.hintMinimal,
              hintEmphasis && styles.hintProminent,
            ]}
            numberOfLines={2}
          >
            {progress.hint}
          </Text>

          <ScanProgressChips
            variant="light"
            compact
            labeledCompact
            scanActive={scanActive}
            cardFound={cardFound}
            lidFound={lidFound}
            distanceGood={distanceGood}
            distanceState={distanceState}
            isBurstCapturing={isBurstCapturing}
          />

        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 11,
  },
  headerHost: {
    // position: 'absolute',
    // top: 0,
    // left: 0,
    // right: 0,
    alignSelf: 'center',
    paddingHorizontal: hudMs(16),
    pointerEvents: 'box-none',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hudMs(6),
    minHeight: hudMs(38),
    paddingVertical: hudMs(4),
    paddingHorizontal: hudMs(4),
    // backgroundColor: 'rgba(31, 30, 30, 0.92)',
    // borderRadius: hudMs(14),
    // borderWidth: 1,
    // borderColor: 'rgba(255, 255, 255, 0.7)',
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: hudMs(2) },
    // shadowOpacity: 0.1,
    // shadowRadius: hudMs(6),
    // elevation: 4,
    width: '100%',
  },
  panelHost: {
    position: 'absolute',
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: hudMs(16),
  },
  panel: {
    width: '100%',
    alignSelf: 'center',
    // backgroundColor: 'rgba(255, 255, 255, 0.98)',
    // borderRadius: hudMs(14),
    paddingTop: hudMs(8),
    paddingBottom: hudMs(8),
    paddingHorizontal: hudMs(16),
    gap: hudMs(6),
    borderWidth: 0,

    // borderColor: colors.primaryLight,
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: hudMs(5) },
    // shadowOpacity: 0.16,
    // shadowRadius: hudMs(12),
    // elevation: 10,
    overflow: 'hidden',
  },
  panelMinimal: {
    paddingTop: hudMs(6),
    paddingBottom: hudMs(6),
    paddingHorizontal: hudMs(8),
    gap: hudMs(4),
    borderRadius: hudMs(12),
  },
  panelTight: {
    gap: hudMs(3),
    paddingTop: hudMs(5),
    paddingBottom: hudMs(5),
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: hudMs(2),
    // backgroundColor: colors.primary,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hudMs(1),
    minHeight: hudMs(40),
    paddingHorizontal: hudMs(10),
    paddingVertical: hudMs(5),
    borderRadius: hudMs(17),
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: hudMs(22),
    lineHeight: hudMs(24),
    marginTop: -hudMs(2),
    marginRight: -hudMs(1),
    color: colors.primaryDark,
  },
  backLabel: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(13),
    color: colors.primaryDark,
  },
  titleCluster: {
    flex: 1,
    minWidth: 0,
  },
  screenTitle: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(20),
    color: colors.white,
    textAlign: 'center',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hudMs(8),
    marginTop: hudMs(6),
  },
  productThumb: {
    width: hudMs(32),
    height: hudMs(32),
    borderRadius: hudMs(7),
    backgroundColor: colors.primaryMuted,
  },
  productText: {
    flex: 1,
    gap: hudMs(1),
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(12),
    lineHeight: hudMs(16),
    color: colors.text,
  },
  productMetaLine: {
    fontFamily: fonts.regular,
    fontSize: hudMs(10),
    lineHeight: hudMs(13),
    color: colors.textSecondary,
  },
  thumbnailPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderLetter: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(12),
    color: colors.primaryDark,
  },
  badge: {
    minWidth: hudMs(40),
    paddingVertical: hudMs(6),
    paddingHorizontal: hudMs(8),
    borderRadius: hudMs(12),
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    alignItems: 'center',
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(16),
    color: colors.primaryDark,
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: hudMs(11),
    color: colors.white,
    lineHeight: hudMs(15),
    textAlign: 'center',
    marginTop: -hudMs(2),
  },
  hintMinimal: {
    fontSize: hudMs(12),
    lineHeight: hudMs(16),
    textAlign: 'center',
    marginTop: 0,
  },
  hintProminent: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(15),
    lineHeight: hudMs(20),
    color: colors.primaryDark,
    backgroundColor: colors.primaryMuted,
    paddingVertical: hudMs(6),
    paddingHorizontal: hudMs(8),
    borderRadius: hudMs(10),
    overflow: 'hidden',
  },
});

export default ScanSessionHud;
