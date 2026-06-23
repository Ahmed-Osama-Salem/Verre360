import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SCAN_SURFACE_TIPS } from './scanCoachContent';
import ScanCoachSection from './ScanCoachSection';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const ROTATE_MS = 4200;

function SurfaceMiniScene({
  lidColor,
  surfaceColor,
}: {
  lidColor: string;
  surfaceColor: string;
}) {
  const lidY = useSharedValue(0);

  useEffect(() => {
    lidY.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [lidY]);

  const lidStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lidY.value }],
  }));

  return (
    <View style={[styles.scene, { backgroundColor: surfaceColor }]}>
      <Animated.View
        style={[styles.lidDisc, { backgroundColor: lidColor }, lidStyle]}
      />
      <View style={styles.cardStub} />
    </View>
  );
}

const ScanCoachSurfaceTips = () => {
  const [index, setIndex] = useState(0);
  const tip = SCAN_SURFACE_TIPS[index]!;

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex(current => (current + 1) % SCAN_SURFACE_TIPS.length);
    }, ROTATE_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <ScanCoachSection
      step={2}
      title={SCAN_GUIDE_COPY.coachSurfaceStepTitle}
      subtitle={SCAN_GUIDE_COPY.coachSurfaceStepSubtitle}
    >
      <Animated.View
        key={tip.id}
        entering={FadeIn.duration(380)}
        exiting={FadeOut.duration(280)}
        style={styles.card}
      >
        <SurfaceMiniScene
          lidColor={tip.lidColor}
          surfaceColor={tip.surfaceColor}
        />
        <View style={styles.copy}>
          <View style={styles.tagRow}>
            <View style={styles.tag}>
              <View style={[styles.swatch, { backgroundColor: tip.lidColor }]} />
              <Text style={styles.tagText}>{tip.lidLabel}</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
            <View style={styles.tag}>
              <View
                style={[styles.swatch, { backgroundColor: tip.surfaceColor }]}
              />
              <Text style={styles.tagText}>{tip.surfaceLabel}</Text>
            </View>
          </View>
          <Text style={styles.body}>{tip.body}</Text>
        </View>
      </Animated.View>
      <View style={styles.dots}>
        {SCAN_SURFACE_TIPS.map((item, i) => (
          <View
            key={item.id}
            style={[styles.dot, i === index && styles.dotActive]}
          />
        ))}
      </View>
    </ScanCoachSection>
  );
};

export default ScanCoachSurfaceTips;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: ms(14),
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    padding: ms(12),
    alignItems: 'center',
  },
  scene: {
    width: ms(88),
    height: ms(72),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lidDisc: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    marginBottom: ms(6),
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  cardStub: {
    width: ms(28),
    height: ms(18),
    borderRadius: ms(3),
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  copy: {
    flex: 1,
    gap: ms(8),
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: ms(6),
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
  },
  swatch: {
    width: ms(12),
    height: ms(12),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  tagText: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: colors.text,
  },
  arrow: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.primary,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: colors.textSecondary,
    lineHeight: ms(17),
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: ms(6),
    marginTop: ms(10),
  },
  dot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: colors.border,
  },
  dotActive: {
    width: ms(18),
    backgroundColor: colors.primary,
  },
});
