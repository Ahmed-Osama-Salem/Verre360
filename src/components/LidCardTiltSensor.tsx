import { Image, StyleSheet, Text, View } from 'react-native';
import React, { useEffect } from 'react';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { ms, mvs } from '../theme/scale';
import { typography } from '../theme/typography';
import { screenStyles } from '../theme/screenStyles';

// One master timeline (ms) drives every stage below — keeps all the moving
// pieces perfectly synced and lets the whole sequence be retuned in one
// place instead of juggling separate animations.
const TOTAL_MS = 7400;
const T = {
  lidIn: [300, 1000],
  gapIn: [1000, 1700],
  cardIn: [1700, 2500],
  placementOut: [2900, 3200],
  searching: [3200, 4400],
  analyzing: [4400, 5600],
  found: [5600, 6000],
  allOut: [7100, 7400],
} as const;

// Reanimated's `interpolate` extrapolates past its input range by default.
// Every window below must be clamped, otherwise the values run away outside
// their window and `Math.min` picks a negative number (invisible).
function windowOpacity(
  value: number,
  inRange: readonly [number, number],
  outRange: readonly [number, number],
): number {
  'worklet';
  const rise = interpolate(value, inRange, [0, 1], 'clamp');
  const fall = 1 - interpolate(value, outRange, [0, 1], 'clamp');
  return Math.min(rise, fall);
}

// Marker boxes as % of the card — derived from the source image's real
// proportions (lid upper-third, card lower-third). Tune visually if a given
// device crop shifts things.
const LID_BOX = {
  left: '27%',
  top: '15%',
  width: '46%',
  height: '35%',
} as const;
const CARD_BOX = {
  left: '24%',
  top: '56%',
  width: '53%',
  height: '26.5%',
} as const;
const GAP_TOP = '52%';
const CROSSHAIR_SIZE = ms(50);
const CROSSHAIR_LEFT = '50%';
const CROSSHAIR_TOP = '28%';

const LidCardTiltSensor = () => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(TOTAL_MS, { duration: TOTAL_MS, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress]);

  const lidStyle = useAnimatedStyle(() => ({
    opacity: windowOpacity(progress.value, T.lidIn, T.placementOut),
  }));
  const gapStyle = useAnimatedStyle(() => ({
    opacity: windowOpacity(progress.value, T.gapIn, T.placementOut),
  }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: windowOpacity(progress.value, T.cardIn, T.placementOut),
  }));

  const crosshairGroupStyle = useAnimatedStyle(() => ({
    opacity: windowOpacity(progress.value, T.placementOut, T.allOut),
  }));

  const pulseRingStyle = useAnimatedStyle(() => {
    const cycle = interpolate(
      progress.value,
      [T.searching[0], T.searching[1], T.analyzing[1]],
      [0, 1, 0.25],
      'clamp',
    );
    const settling = interpolate(progress.value, T.found, [1, 0], 'clamp');
    return {
      opacity: 0.6 * cycle * settling,
      transform: [{ scale: 1 + cycle * 0.5 }],
    };
  });

  const crosshairColorStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      progress.value,
      [T.searching[0], T.analyzing[1], T.found[1]],
      [colors.primaryLight, colors.primary, colors.scanGo],
    ),
  }));

  const crosshairBarStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [T.searching[0], T.analyzing[1], T.found[1]],
      [colors.primaryLight, colors.primary, colors.scanGo],
    ),
  }));

  const foundLabelStyle = useAnimatedStyle(() => ({
    opacity: windowOpacity(progress.value, T.found, T.allOut),
  }));

  return (
    <View style={styles.previewCard}>
      <Image
        source={require('../Assets/images/lidCardScan2.png')}
        style={styles.previewImage}
        resizeMode="cover"
      />

      {/* Vignette — fades the image edges into the card's own background so
          it reads as a soft preview rather than a hard-edged photo. */}
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="edgeFade" cx="50%" cy="50%" r="65%">
            <Stop offset="0%" stopColor={colors.surfaceMuted} stopOpacity={0} />
            <Stop
              offset="55%"
              stopColor={colors.surfaceMuted}
              stopOpacity={0}
            />
            <Stop
              offset="100%"
              stopColor={colors.surfaceMuted}
              stopOpacity={1}
            />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#edgeFade)" />
      </Svg>

      {/* Placement: lid bracket -> gap tick -> card bracket, built up in
          sequence then faded out together. Corner brackets are plain
          border-based Views — no SVG involved, so there's nothing exotic
          between "opacity animates" and "pixels show up". */}
      <Animated.View
        pointerEvents="none"
        style={[styles.bracketBox, LID_BOX, lidStyle]}
      >
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.gapMarker, { top: GAP_TOP }, gapStyle]}
      >
        <View style={styles.gapDot} />
        <View style={styles.gapDot} />
        <View style={styles.gapDot} />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.bracketBox, CARD_BOX, cardStyle]}
      >
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </Animated.View>

      {/* Crosshair: pulsing ring while searching/analyzing, plus-mark that
          shifts sage -> green and locks solid once "found". */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.crosshair,
          {
            left: CROSSHAIR_LEFT,
            top: CROSSHAIR_TOP,
            marginLeft: -CROSSHAIR_SIZE / 2,
            marginTop: -CROSSHAIR_SIZE / 20,
          },
          crosshairGroupStyle,
        ]}
      >
        <Animated.View style={[styles.pulseRing, pulseRingStyle]} />
        <Animated.View style={[styles.crosshairRing, crosshairColorStyle]} />
        <Animated.View style={[styles.crosshairBarH, crosshairBarStyle]} />
        <Animated.View style={[styles.crosshairBarV, crosshairBarStyle]} />
      </Animated.View>

      <Animated.View style={[styles.foundBadge, foundLabelStyle]}>
        <Text style={styles.foundCheck}>{'✓'}</Text>
        <Text style={styles.foundText}>We found your lid</Text>
      </Animated.View>
    </View>
  );
};

export default LidCardTiltSensor;

const CORNER_ARM = ms(18);
const CORNER_STROKE = ms(2.5);

const styles = StyleSheet.create({
  previewCard: {
    ...screenStyles.cardMuted,
    marginTop: ms(24),
    height: mvs(340),
    marginHorizontal: ms(10),
    borderColor: colors.white,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  bracketBox: {
    position: 'absolute',
  },
  corner: {
    position: 'absolute',
    width: CORNER_ARM,
    height: CORNER_ARM,
    borderColor: colors.primary,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_STROKE,
    borderLeftWidth: CORNER_STROKE,
    borderTopLeftRadius: ms(4),
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_STROKE,
    borderRightWidth: CORNER_STROKE,
    borderTopRightRadius: ms(4),
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_STROKE,
    borderLeftWidth: CORNER_STROKE,
    borderBottomLeftRadius: ms(4),
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_STROKE,
    borderRightWidth: CORNER_STROKE,
    borderBottomRightRadius: ms(4),
  },
  gapMarker: {
    position: 'absolute',
    left: '50%',
    marginLeft: -ms(2),
    height: ms(30),
    marginTop: -ms(15),
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gapDot: {
    width: ms(4),
    height: ms(4),
    borderRadius: ms(2),
    backgroundColor: colors.primaryDark,
  },
  crosshair: {
    position: 'absolute',
    width: CROSSHAIR_SIZE,
    height: CROSSHAIR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: CROSSHAIR_SIZE / 2,
    borderWidth: ms(1.5),
    borderColor: colors.scanGoLight,
  },
  crosshairRing: {
    position: 'absolute',
    width: '70%',
    height: '70%',
    borderRadius: CROSSHAIR_SIZE / 2,
    borderWidth: ms(2),
  },
  crosshairBarH: {
    position: 'absolute',
    width: '38%',
    height: ms(2),
    borderRadius: ms(1),
  },
  crosshairBarV: {
    position: 'absolute',
    width: ms(2),
    height: '38%',
    borderRadius: ms(1),
  },
  foundBadge: {
    position: 'absolute',
    left: ms(12),
    bottom: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: colors.scanGo,
    paddingHorizontal: ms(10),
    paddingVertical: ms(6),
    borderRadius: ms(8),
  },
  foundCheck: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  foundText: {
    ...typography.caption,
    color: colors.white,
  },
});
