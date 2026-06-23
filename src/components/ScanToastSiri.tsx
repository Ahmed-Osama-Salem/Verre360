import { Platform, PlatformColor, StyleSheet, Text, View } from 'react-native';
import React from 'react';
import {
  LiquidGlassView,
  isLiquidGlassSupported,
} from '@callstack/liquid-glass';
import type { ScanBannerVariant } from '../vision/scanSessionCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const PILL_RADIUS = ms(28);

type ScanToastSiriProps = {
  message: string;
  topInset?: number;
  visible?: boolean;
  variant?: ScanBannerVariant;
};

const ScanToastSiri = ({
  message,
  topInset = 0,
  visible = true,
  variant = 'default',
}: ScanToastSiriProps) => {
  if (!visible) {
    return null;
  }

  const glassVariantStyle =
    variant === 'ready'
      ? styles.glassReady
      : variant === 'warn'
      ? styles.glassWarn
      : null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { top: topInset + ms(8) }]}
    >
      <LiquidGlassView
        style={[
          styles.glass,
          !isLiquidGlassSupported && styles.glassFallback,
          glassVariantStyle,
        ]}
        interactive
        effect="regular"
        colorScheme="system"
      >
        <Text
          style={[
            styles.text,
            Platform.OS === 'ios' && isLiquidGlassSupported
              ? { color: PlatformColor('labelColor') }
              : styles.textFallback,
          ]}
        >
          {message}
        </Text>
      </LiquidGlassView>
    </View>
  );
};

export default ScanToastSiri;

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1000,
    alignItems: 'center',
    paddingHorizontal: ms(16),
  },
  glass: {
    width: '92%',
    maxWidth: ms(380),
    minHeight: ms(52),
    borderRadius: PILL_RADIUS,
    paddingHorizontal: ms(18),
    paddingVertical: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: ms(10),
    elevation: 6,
  },
  glassFallback: {
    backgroundColor: 'rgba(14, 18, 16, 0.88)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  glassReady: {
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.28,
  },
  glassWarn: {
    borderColor: colors.warning,
    shadowColor: colors.warning,
    shadowOpacity: 0.22,
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    lineHeight: ms(20),
    textAlign: 'center',
  },
  textFallback: {
    color: colors.white,
  },
});
