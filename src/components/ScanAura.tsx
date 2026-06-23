import React, { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  edgeShimmer,
  useScanAura,
  type ScanAuraMotion,
  type ScanAuraStatus,
} from '../hooks/useScanAura';
import { colors } from '../theme/colors';
import { AURA_EDGE_DEPTH, AURA_SCREEN, AURA_SIDE_DEPTH } from './scanAuraGeometry';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const aura = colors.scanAura;
const { width: W, height: H } = AURA_SCREEN;
const D = AURA_EDGE_DEPTH;
const DS = AURA_SIDE_DEPTH;

type ScanAuraProps = {
  status?: ScanAuraStatus;
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

type VignetteProps = {
  motion: ScanAuraMotion;
  gradientId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  phaseOffset: number;
  layerStrength: number;
  ready: boolean;
};

function Vignette({
  motion,
  gradientId,
  x,
  y,
  width,
  height,
  phaseOffset,
  layerStrength,
  ready,
}: VignetteProps) {
  const animatedProps = useAnimatedProps(() => {
    const shimmer =
      motion.syncBloom.value > 0.5
        ? 1
        : edgeShimmer(
            motion.shimmer.value,
            phaseOffset,
            motion.breathe.value,
            motion.pulse.value,
          );
    const flashBoost = motion.flash.value * 0.55;
    const mix = ready ? motion.greenMix.value : 1 - motion.greenMix.value;
    const opacity =
      motion.intensity.value *
        motion.fade.value *
        shimmer *
        layerStrength *
        mix +
      flashBoost * mix;
    return { opacity: Math.min(1, Math.max(0, opacity)) };
  });

  return (
    <AnimatedRect
      x={x}
      y={y}
      width={width}
      height={height}
      fill={`url(#${gradientId})`}
      animatedProps={animatedProps}
    />
  );
}

const ScanAura = ({
  status = 'searching',
  enabled = true,
  style,
}: ScanAuraProps) => {
  const effectiveStatus: ScanAuraStatus = enabled ? status : 'idle';
  const motion = useScanAura(effectiveStatus);

  if (!enabled && effectiveStatus === 'idle') {
    return null;
  }

  return (
    <View style={[styles.root, style]} pointerEvents="none" collapsable={false}>
      <Svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={styles.svg}
      >
        <Defs>
          <LinearGradient id="aura-top-dark" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={aura.blobDark} stopOpacity="0.72" />
            <Stop offset="40%" stopColor={aura.blobPrimary} stopOpacity="0.32" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-top-light" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={aura.blobLight} stopOpacity="0.55" />
            <Stop offset="55%" stopColor={aura.blobPrimary} stopOpacity="0.18" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-bottom-dark" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.blobDark} stopOpacity="0.72" />
            <Stop offset="40%" stopColor={aura.blobPrimary} stopOpacity="0.32" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-bottom-light" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.blobLight} stopOpacity="0.55" />
            <Stop offset="55%" stopColor={aura.blobPrimary} stopOpacity="0.18" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-left-dark" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={aura.blobDark} stopOpacity="0.68" />
            <Stop offset="48%" stopColor={aura.blobPrimary} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-left-light" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={aura.blobLight} stopOpacity="0.5" />
            <Stop offset="60%" stopColor={aura.blobPrimary} stopOpacity="0.14" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-right-dark" x1="1" y1="0" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.blobDark} stopOpacity="0.68" />
            <Stop offset="48%" stopColor={aura.blobPrimary} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-right-light" x1="1" y1="0" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.blobLight} stopOpacity="0.5" />
            <Stop offset="60%" stopColor={aura.blobPrimary} stopOpacity="0.14" />
            <Stop offset="100%" stopColor={aura.blobPrimary} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-top-ready" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={aura.readyPrimary} stopOpacity="0.75" />
            <Stop offset="45%" stopColor={aura.readyLight} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={aura.readyLight} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-bottom-ready" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.readyPrimary} stopOpacity="0.75" />
            <Stop offset="45%" stopColor={aura.readyLight} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={aura.readyLight} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-left-ready" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={aura.readyPrimary} stopOpacity="0.72" />
            <Stop offset="50%" stopColor={aura.readyLight} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={aura.readyLight} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="aura-right-ready" x1="1" y1="0" x2="0" y2="0">
            <Stop offset="0%" stopColor={aura.readyPrimary} stopOpacity="0.72" />
            <Stop offset="50%" stopColor={aura.readyLight} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={aura.readyLight} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        <Vignette motion={motion} gradientId="aura-top-dark" x={0} y={0} width={W} height={D} phaseOffset={0} layerStrength={1} ready={false} />
        <Vignette motion={motion} gradientId="aura-top-light" x={0} y={0} width={W} height={D} phaseOffset={0.22} layerStrength={0.72} ready={false} />
        <Vignette motion={motion} gradientId="aura-bottom-dark" x={0} y={H - D} width={W} height={D} phaseOffset={0.5} layerStrength={1} ready={false} />
        <Vignette motion={motion} gradientId="aura-bottom-light" x={0} y={H - D} width={W} height={D} phaseOffset={0.72} layerStrength={0.72} ready={false} />
        <Vignette motion={motion} gradientId="aura-left-dark" x={0} y={0} width={DS} height={H} phaseOffset={0.12} layerStrength={0.95} ready={false} />
        <Vignette motion={motion} gradientId="aura-left-light" x={0} y={0} width={DS} height={H} phaseOffset={0.38} layerStrength={0.65} ready={false} />
        <Vignette motion={motion} gradientId="aura-right-dark" x={W - DS} y={0} width={DS} height={H} phaseOffset={0.62} layerStrength={0.95} ready={false} />
        <Vignette motion={motion} gradientId="aura-right-light" x={W - DS} y={0} width={DS} height={H} phaseOffset={0.88} layerStrength={0.65} ready={false} />

        <Vignette motion={motion} gradientId="aura-top-ready" x={0} y={0} width={W} height={D} phaseOffset={0.08} layerStrength={1} ready />
        <Vignette motion={motion} gradientId="aura-bottom-ready" x={0} y={H - D} width={W} height={D} phaseOffset={0.58} layerStrength={1} ready />
        <Vignette motion={motion} gradientId="aura-left-ready" x={0} y={0} width={DS} height={H} phaseOffset={0.28} layerStrength={0.95} ready />
        <Vignette motion={motion} gradientId="aura-right-ready" x={W - DS} y={0} width={DS} height={H} phaseOffset={0.78} layerStrength={0.95} ready />
      </Svg>
    </View>
  );
};

export default memo(ScanAura);

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 6,
    elevation: 6,
  },
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
