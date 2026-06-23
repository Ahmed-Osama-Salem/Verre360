import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ms } from '../../theme/scale';
import { fonts } from '../../theme/fonts';

type ScanFrameOverlayProps = {
  active: boolean;
};

const ScanFrameOverlay = ({ active }: ScanFrameOverlayProps) => {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!active) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 900 }),
        withTiming(1, { duration: 900 }),
      ),
      -1,
      false,
    );
  }, [active, pulse]);

  const bracketStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: 0.7 + pulse.value * 0.3,
  }));

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Animated.View style={[styles.pill, pillStyle]}>
        <View style={styles.pillDot} />
        <Text style={styles.pillText}>ANALYZING LID</Text>
      </Animated.View>
      <Animated.View style={[styles.bracket, styles.topLeft, bracketStyle]} />
      <Animated.View style={[styles.bracket, styles.topRight, bracketStyle]} />
      <Animated.View style={[styles.bracket, styles.bottomLeft, bracketStyle]} />
      <Animated.View style={[styles.bracket, styles.bottomRight, bracketStyle]} />
    </View>
  );
};

export default ScanFrameOverlay;

const BRACKET = ms(28);
const STROKE = ms(3);

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  pill: {
    position: 'absolute',
    top: ms(14),
    alignSelf: 'center',
    left: '20%',
    right: '20%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(6),
    backgroundColor: 'rgba(45, 74, 56, 0.88)',
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
  },
  pillDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#8BC49A',
  },
  pillText: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: '#fff',
    letterSpacing: 0.8,
  },
  bracket: {
    position: 'absolute',
    width: BRACKET,
    height: BRACKET,
    borderColor: '#7A9E87',
  },
  topLeft: {
    top: '18%',
    left: '12%',
    borderTopWidth: STROKE,
    borderLeftWidth: STROKE,
    borderTopLeftRadius: ms(4),
  },
  topRight: {
    top: '18%',
    right: '12%',
    borderTopWidth: STROKE,
    borderRightWidth: STROKE,
    borderTopRightRadius: ms(4),
  },
  bottomLeft: {
    bottom: '18%',
    left: '12%',
    borderBottomWidth: STROKE,
    borderLeftWidth: STROKE,
    borderBottomLeftRadius: ms(4),
  },
  bottomRight: {
    bottom: '18%',
    right: '12%',
    borderBottomWidth: STROKE,
    borderRightWidth: STROKE,
    borderBottomRightRadius: ms(4),
  },
});
