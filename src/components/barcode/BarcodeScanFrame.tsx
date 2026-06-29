import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';

type BarcodeScanFrameProps = {
  scanning?: boolean;
  success?: boolean;
};

const BarcodeScanFrame = ({ scanning = true, success = false }: BarcodeScanFrameProps) => {
  const lineY = useSharedValue(0);

  useEffect(() => {
    if (!scanning || success) {
      lineY.value = 0;
      return;
    }
    lineY.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [lineY, scanning, success]);

  const lineStyle = useAnimatedStyle(() => ({
    top: `${lineY.value * 88 + 6}%`,
    opacity: scanning && !success ? 0.95 : 0,
  }));

  const borderColor = success ? colors.primaryLight : colors.white;

  return (
    <View style={styles.frame}>
      <View style={[styles.corner, styles.tl, { borderColor }]} />
      <View style={[styles.corner, styles.tr, { borderColor }]} />
      <View style={[styles.corner, styles.bl, { borderColor }]} />
      <View style={[styles.corner, styles.br, { borderColor }]} />
      <Animated.View style={[styles.scanLine, lineStyle]} />
      {success ? <View style={styles.successGlow} /> : null}
    </View>
  );
};

export default BarcodeScanFrame;

const cornerBase = {
  position: 'absolute' as const,
  width: ms(32),
  height: ms(32),
  borderColor: colors.white,
};

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    width: '78%',
    aspectRatio: 1.55,
    marginTop: ms(16),
  },
  corner: cornerBase,
  tl: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: ms(8),
  },
  tr: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: ms(8),
  },
  bl: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: ms(8),
  },
  br: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: ms(8),
  },
  scanLine: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    height: ms(2),
    backgroundColor: colors.primaryLight,
    shadowColor: colors.primaryLight,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: ms(8),
  },
  successGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ms(12),
    borderWidth: 2,
    borderColor: colors.primaryLight,
    backgroundColor: 'rgba(122, 158, 135, 0.12)',
  },
});
