import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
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

const BADGE_SIZE = hudMs(36);
const BADGE_STROKE = hudMs(3);
const BADGE_RADIUS = BADGE_SIZE / 2 - BADGE_STROKE / 2;
const BADGE_CIRCUMFERENCE = 2 * Math.PI * BADGE_RADIUS;

const StepProgressBadge = ({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) => {
  const fraction = total > 0 ? Math.min(1, completed / total) : 0;
  const dashOffset = BADGE_CIRCUMFERENCE * (1 - fraction);

  return (
    <View style={styles.badge}>
      <Svg width={BADGE_SIZE} height={BADGE_SIZE} style={styles.badgeSvg}>
        <Circle
          cx={BADGE_SIZE / 2}
          cy={BADGE_SIZE / 2}
          r={BADGE_RADIUS}
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth={BADGE_STROKE}
          fill="none"
        />
        <Circle
          cx={BADGE_SIZE / 2}
          cy={BADGE_SIZE / 2}
          r={BADGE_RADIUS}
          stroke={colors.primaryLight}
          strokeWidth={BADGE_STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${BADGE_CIRCUMFERENCE}, ${BADGE_CIRCUMFERENCE}`}
          strokeDashoffset={dashOffset}
          rotation={-90}
          origin={`${BADGE_SIZE / 2}, ${BADGE_SIZE / 2}`}
        />
      </Svg>
      <Text style={styles.badgeText}>
        {completed}/{total}
      </Text>
    </View>
  );
};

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

  const screenTitle =
    productDisplay != null && density !== 'regular'
      ? productDisplay.name
      : title;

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

          <StepProgressBadge completed={progress.completed} total={progress.total} />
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
              <Text style={styles.productName} numberOfLines={1}>
                {productDisplay.name}
              </Text>
              {productDisplay.metaLine ? (
                <Text style={styles.productMetaLine} numberOfLines={1}>
                  {productDisplay.metaLine}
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
          style={[styles.panel, density === 'tight' && styles.panelTight]}
        >
          <Text
            style={[styles.hint, hintEmphasis && styles.hintProminent]}
            numberOfLines={2}
          >
            {progress.hint}
          </Text>

          <ScanProgressChips
            variant="dark"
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
    gap: hudMs(10),
    minHeight: hudMs(38),
    paddingVertical: hudMs(4),
    paddingHorizontal: hudMs(4),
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
    backgroundColor: 'rgba(20, 22, 20, 0.62)',
    borderRadius: hudMs(18),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: hudMs(10),
    paddingBottom: hudMs(10),
    paddingHorizontal: hudMs(14),
    gap: hudMs(8),
    overflow: 'hidden',
  },
  panelTight: {
    gap: hudMs(5),
    paddingTop: hudMs(8),
    paddingBottom: hudMs(8),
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
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: hudMs(4),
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
  productEyebrow: {
    fontFamily: fonts.medium,
    fontSize: hudMs(9),
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.primaryDark,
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
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSvg: {
    position: 'absolute',
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: hudMs(11),
    color: colors.white,
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: hudMs(13),
    color: colors.white,
    lineHeight: hudMs(18),
    textAlign: 'center',
  },
  hintProminent: {
    fontFamily: fonts.semiBold,
    color: colors.primaryLight,
  },
});

export default ScanSessionHud;
