import React, { useEffect, useRef } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const aura = colors.scanAura;
const { height: SCREEN_H } = Dimensions.get('window');
const ENTER_TRAVEL_Y = SCREEN_H * 0.34;

const PILL_RADIUS = ms(22);
const BORDER = ms(3);
const SPIN_SIZE = ms(300);

/** Critically damped — smooth stop, no bounce stutter */
const ENTER_SPRING = {
  damping: 32,
  stiffness: 280,
  mass: 0.72,
  overshootClamping: true,
};

type ScanStatusToastProps = {
  visible: boolean;
  message: string;
  topInset?: number;
};

const ScanBorderGradient = ({ id }: { id: string }) => (
  <Defs>
    <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
      <Stop offset="0%" stopColor={aura.blobDark} />
      <Stop offset="40%" stopColor={aura.blobPrimary} />
      <Stop offset="75%" stopColor={aura.readyLight} />
      <Stop offset="100%" stopColor={aura.blobLight} />
    </LinearGradient>
  </Defs>
);

function useToastBorderMotion(active: boolean) {
  const shimmer = useSharedValue(0);
  const breathe = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(shimmer);
      cancelAnimation(breathe);
      cancelAnimation(spin);
      shimmer.value = 0;
      breathe.value = 0;
      spin.value = 0;
      return;
    }

    const borderDelay = 320;

    shimmer.value = withDelay(
      borderDelay,
      withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.linear }),
        -1,
        false,
      ),
    );
    breathe.value = withDelay(
      borderDelay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
    spin.value = withDelay(
      borderDelay,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.linear }),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(shimmer);
      cancelAnimation(breathe);
      cancelAnimation(spin);
    };
  }, [active, breathe, shimmer, spin]);

  return { shimmer, breathe, spin };
}

function toastShimmer(
  shimmer: number,
  offset: number,
  breathe: number,
): number {
  'worklet';
  const wave = Math.sin((shimmer + offset) * Math.PI * 2) * 0.5 + 0.5;
  return 0.7 + wave * 0.3 + breathe * 0.22;
}

const ScanStatusToast = ({
  visible,
  message,
  topInset = 0,
}: ScanStatusToastProps) => {
  const motion = useToastBorderMotion(visible);
  const enter = useSharedValue(0);
  const textOpacity = useSharedValue(1);
  const skipTextFadeRef = useRef(true);

  useEffect(() => {
    if (!visible) {
      cancelAnimation(enter);
      enter.value = 0;
      skipTextFadeRef.current = true;
      return;
    }
    cancelAnimation(enter);
    enter.value = 0;
    enter.value = withSpring(1, ENTER_SPRING);
  }, [enter, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    if (skipTextFadeRef.current) {
      skipTextFadeRef.current = false;
      textOpacity.value = 1;
      return;
    }
    textOpacity.value = withSequence(
      withTiming(0.15, { duration: 90 }),
      withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
    );
  }, [message, textOpacity, visible]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      {
        translateY: interpolate(enter.value, [0, 1], [ENTER_TRAVEL_Y, 0]),
      },
    ],
  }));

  const decorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(enter.value, [0.55, 1], [0, 1], 'clamp'),
  }));

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${motion.spin.value * 360}deg` }],
    opacity: (0.82 + motion.breathe.value * 0.18) * enter.value,
  }));

  const haloStyle = useAnimatedStyle(() => {
    const shimmer = toastShimmer(motion.shimmer.value, 0, motion.breathe.value);
    return {
      opacity: shimmer * 0.72 * enter.value,
      transform: [{ scale: 0.98 + motion.breathe.value * 0.04 }],
    };
  });

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.host, { top: topInset + ms(8) }, enterStyle]}
      collapsable={false}
    >
      <View style={styles.frameWrap}>
        <Animated.View style={[styles.halo, haloStyle]} />

        <Animated.View style={[styles.borderShell, decorStyle]}>
          <Animated.View style={[styles.spinner, spinStyle]}>
            <Svg
              width={SPIN_SIZE}
              height={SPIN_SIZE}
              viewBox={`0 0 ${SPIN_SIZE} ${SPIN_SIZE}`}
            >
              <ScanBorderGradient id="scan-toast-spin" />
              <Rect
                width={SPIN_SIZE}
                height={SPIN_SIZE}
                fill="url(#scan-toast-spin)"
              />
            </Svg>
          </Animated.View>

          <View style={styles.pill}>
            <Animated.Text style={[styles.message, textStyle]} numberOfLines={2}>
              {message}
            </Animated.Text>
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

export default ScanStatusToast;

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    zIndex: 40,
    alignItems: 'center',
    width: '80%',
    alignSelf: 'center',
  },
  frameWrap: {
    width: '100%',
    position: 'relative',
  },
  halo: {
    ...StyleSheet.absoluteFill,
    borderRadius: PILL_RADIUS + ms(10),
    shadowColor: aura.blobPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: ms(16),
    elevation: 10,
  },
  borderShell: {
    width: '100%',
    borderRadius: PILL_RADIUS + BORDER,
    overflow: 'hidden',
    padding: BORDER,
  },
  spinner: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: SPIN_SIZE,
    height: SPIN_SIZE,
    marginLeft: -SPIN_SIZE / 2,
    marginTop: -SPIN_SIZE / 2,
  },
  pill: {
    borderRadius: PILL_RADIUS,
    backgroundColor: 'rgba(12, 16, 14, 0.88)',
    paddingVertical: ms(13),
    paddingHorizontal: ms(18),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(168, 196, 176, 0.45)',
  },
  message: {
    fontFamily: fonts.medium,
    fontSize: ms(15),
    color: colors.white,
    letterSpacing: 0.1,
    textAlign: 'center',
  },
});
