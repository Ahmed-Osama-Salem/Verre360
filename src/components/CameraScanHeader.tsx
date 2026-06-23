import React from 'react';
import {
  Platform,
  PlatformColor,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  LiquidGlassView,
  isLiquidGlassSupported,
} from '@callstack/liquid-glass';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ScanBannerVariant } from '../vision/scanSessionCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export const CAMERA_HEADER_ROW_HEIGHT = ms(48);
export const CAMERA_HEADER_SUBTITLE_HEIGHT = ms(52);

type CameraScanHeaderProps = {
  topInset: number;
  onGoHome: () => void;
  onOpenSetupGuide?: () => void;
  showSetupGuide?: boolean;
  /** Instruction line — defaults to camera subtitle copy. */
  subtitle?: string;
  showSubtitle?: boolean;
  subtitleVariant?: ScanBannerVariant;
};

const GlassIconButton = ({
  onPress,
  accessibilityLabel,
  children,
  minWidth = ms(40),
}: {
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
  minWidth?: number;
}) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityLabel={accessibilityLabel}
    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
    activeOpacity={0.88}
  >
    <LiquidGlassView
      style={[
        styles.iconButton,
        { minWidth },
        !isLiquidGlassSupported && styles.iconButtonFallback,
      ]}
      interactive
      effect="clear"
      colorScheme="system"
    >
      {children}
    </LiquidGlassView>
  </TouchableOpacity>
);

const CameraScanHeader = ({
  topInset,
  onGoHome,
  onOpenSetupGuide,
  showSetupGuide = false,
  subtitle = SCAN_GUIDE_COPY.cameraSubtitle,
  showSubtitle = true,
  subtitleVariant = 'default',
}: CameraScanHeaderProps) => {
  const labelColor =
    Platform.OS === 'ios' && isLiquidGlassSupported
      ? PlatformColor('labelColor')
      : colors.white;

  const subtitleGlassVariant =
    subtitleVariant === 'ready'
      ? styles.subtitleGlassReady
      : subtitleVariant === 'warn'
        ? styles.subtitleGlassWarn
        : null;

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: topInset + ms(8),
        },
      ]}
    >
      <View style={styles.topRow}>
        <GlassIconButton onPress={onGoHome} accessibilityLabel="Go back to home">
          <Text style={[styles.backIcon, { color: labelColor }]}>←</Text>
        </GlassIconButton>

        <Text style={[styles.title, { color: labelColor }]}>Scan your lid</Text>

        {showSetupGuide && onOpenSetupGuide ? (
          <GlassIconButton
            onPress={onOpenSetupGuide}
            accessibilityLabel="Open setup guide"
            minWidth={ms(72)}
          >
            <Text style={[styles.setupGuideText, { color: labelColor }]}>
              {SCAN_GUIDE_COPY.setupGuideButton}
            </Text>
          </GlassIconButton>
        ) : (
          <View style={styles.sideSpacer} />
        )}
      </View>

      {showSubtitle ? (
        <LiquidGlassView
          style={[
            styles.subtitleGlass,
            !isLiquidGlassSupported && styles.subtitleGlassFallback,
            subtitleGlassVariant,
          ]}
          interactive
          effect="clear"
          colorScheme="system"
        >
          <Text
            style={[
              styles.subtitle,
              Platform.OS === 'ios' && isLiquidGlassSupported
                ? { color: PlatformColor('labelColor') }
                : styles.subtitleFallback,
            ]}
            numberOfLines={3}
          >
            {subtitle}
          </Text>
        </LiquidGlassView>
      ) : null}
    </View>
  );
};

export function getCameraHeaderHeight(
  topInset: number,
  showSubtitle: boolean,
): number {
  return (
    topInset +
    ms(8) +
    CAMERA_HEADER_ROW_HEIGHT +
    (showSubtitle ? CAMERA_HEADER_SUBTITLE_HEIGHT + ms(8) : ms(8))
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
    gap: ms(8),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: CAMERA_HEADER_ROW_HEIGHT,
  },
  iconButton: {
    minHeight: ms(40),
    borderRadius: ms(20),
    paddingHorizontal: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  iconButtonFallback: {
    backgroundColor: 'rgba(14, 18, 16, 0.72)',
  },
  backIcon: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    lineHeight: ms(26),
  },
  title: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    color: colors.white,
    textAlign: 'center',
    paddingHorizontal: ms(6),
  },
  subtitleGlass: {
    width: '100%',
    minHeight: CAMERA_HEADER_SUBTITLE_HEIGHT,
    borderRadius: ms(18),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  subtitleGlassFallback: {
    backgroundColor: 'rgba(14, 18, 16, 0.88)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  subtitleGlassReady: {
    borderColor: colors.primary,
  },
  subtitleGlassWarn: {
    borderColor: colors.warning,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    lineHeight: ms(20),
    textAlign: 'center',
  },
  subtitleFallback: {
    color: colors.white,
  },
  setupGuideText: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    textAlign: 'center',
    lineHeight: ms(12),
  },
  sideSpacer: {
    width: ms(40),
  },
});
