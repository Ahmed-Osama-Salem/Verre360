import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { PhoneTiltState } from '../hooks/usePhoneTiltMonitor';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import {
  bullseyeDotOffsetPx,
  bullseyePhoneRotationDeg,
  lateralFractionToTiltDegrees,
} from '../vision/phoneTilt';

type PhoneLevelIndicatorProps = {
  tilt: PhoneTiltState;
};

const BULLSEYE_SIZE = ms(44);
const RING_OUTER = BULLSEYE_SIZE;
const RING_INNER = ms(28);
const PHONE_W = ms(9);
const PHONE_H = ms(15);

const PhoneLevelIndicator = ({ tilt }: PhoneLevelIndicatorProps) => {
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const rotation = useSharedValue(0);

  const tone = useMemo(() => {
    if (!tilt.sensorAvailable) {
      return 'muted' as const;
    }
    if (tilt.instantParallel) {
      return 'good' as const;
    }
    return 'bad' as const;
  }, [tilt.instantParallel, tilt.sensorAvailable]);

  const degreesText = tilt.sensorAvailable
    ? `${lateralFractionToTiltDegrees(tilt.lateralGravityFraction).toFixed(1)}°`
    : '—°';

  useEffect(() => {
    const offset = bullseyeDotOffsetPx(
      tilt.gravityX,
      tilt.gravityY,
      BULLSEYE_SIZE / 2,
    );
    offsetX.value = withSpring(offset.x, { damping: 16, stiffness: 220 });
    offsetY.value = withSpring(offset.y, { damping: 16, stiffness: 220 });
    rotation.value = withSpring(
      bullseyePhoneRotationDeg(tilt.gravityX, tilt.gravityY),
      { damping: 18, stiffness: 200 },
    );
  }, [offsetX, offsetY, rotation, tilt.gravityX, tilt.gravityY]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value },
      { translateY: offsetY.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const hint =
    tone === 'bad'
      ? SCAN_GUIDE_COPY.phoneLevelTiltBack
      : tone === 'good'
        ? SCAN_GUIDE_COPY.phoneLevelParallel
        : SCAN_GUIDE_COPY.phoneLevelSensorOff;

  return (
    <View
      style={styles.root}
      accessibilityRole="text"
      accessibilityLabel={`${SCAN_GUIDE_COPY.phoneLevelTitle}. ${degreesText}. ${hint}`}
    >
      <View style={styles.textCol}>
        <Text style={styles.label}>{SCAN_GUIDE_COPY.phoneLevelTitle}</Text>
        <Text
          style={[
            styles.degrees,
            tone === 'good' && styles.degreesGood,
            tone === 'bad' && styles.degreesBad,
            tone === 'muted' && styles.degreesMuted,
          ]}
        >
          {degreesText}
        </Text>
        {tone === 'bad' ? (
          <Text style={styles.hint} numberOfLines={1}>
            {SCAN_GUIDE_COPY.phoneLevelTiltBack}
          </Text>
        ) : null}
      </View>

      <View style={styles.bullseye}>
        <View
          style={[
            styles.ringOuter,
            tone === 'good' && styles.ringGood,
            tone === 'bad' && styles.ringBad,
          ]}
        />
        <View
          style={[
            styles.ringInner,
            tone === 'good' && styles.ringGood,
            tone === 'bad' && styles.ringBad,
          ]}
        />
        <Animated.View
          style={[
            styles.phoneMarker,
            tone === 'good' && styles.phoneGood,
            tone === 'bad' && styles.phoneBad,
            tone === 'muted' && styles.phoneMuted,
            phoneStyle,
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: ms(200),
    minHeight: ms(56),
    paddingVertical: ms(8),
    paddingHorizontal: ms(12),
    borderRadius: ms(12),
    backgroundColor: 'rgba(28, 30, 30, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  textCol: {
    flex: 1,
    gap: ms(2),
    paddingRight: ms(8),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: ms(9),
    letterSpacing: 0.8,
    color: 'rgba(255, 255, 255, 0.55)',
    textTransform: 'uppercase',
  },
  degrees: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    lineHeight: ms(26),
    color: colors.white,
  },
  degreesGood: {
    color: colors.primaryLight,
  },
  degreesBad: {
    color: '#F0A8A8',
  },
  degreesMuted: {
    color: 'rgba(255, 255, 255, 0.35)',
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    lineHeight: ms(13),
    color: '#F0A8A8',
  },
  bullseye: {
    width: BULLSEYE_SIZE,
    height: BULLSEYE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    position: 'absolute',
    width: RING_OUTER,
    height: RING_OUTER,
    borderRadius: RING_OUTER / 2,
    borderWidth: ms(1.5),
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  ringInner: {
    position: 'absolute',
    width: RING_INNER,
    height: RING_INNER,
    borderRadius: RING_INNER / 2,
    borderWidth: ms(1),
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  ringGood: {
    borderColor: 'rgba(168, 196, 176, 0.55)',
  },
  ringBad: {
    borderColor: 'rgba(240, 168, 168, 0.45)',
  },
  phoneMarker: {
    width: PHONE_W,
    height: PHONE_H,
    borderRadius: ms(2),
    borderWidth: ms(1.5),
    borderColor: colors.white,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  phoneGood: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.primaryLight,
  },
  phoneBad: {
    borderColor: colors.error,
    backgroundColor: colors.error,
  },
  phoneMuted: {
    borderColor: 'rgba(255, 255, 255, 0.25)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
});

export default PhoneLevelIndicator;
