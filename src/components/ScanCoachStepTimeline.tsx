import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SCAN_GUIDE_STEPS } from './scanCoachContent';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanCoachStepTimelineProps = {
  activeIndex: number;
};

function StepRow({
  step,
  title,
  body,
  active,
}: {
  step: number;
  title: string;
  body: string;
  active: boolean;
}) {
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(active ? 1 : 0, {
      damping: 16,
      stiffness: 140,
    });
  }, [active, progress]);

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.98 + progress.value * 0.02 }],
    opacity: 0.55 + progress.value * 0.45,
    borderColor:
      progress.value > 0.5 ? colors.primaryLight : 'rgba(0,0,0,0)',
    backgroundColor:
      progress.value > 0.5 ? colors.surface : colors.surfaceMuted,
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    backgroundColor:
      progress.value > 0.5 ? colors.primary : colors.primaryMuted,
    transform: [{ scale: 0.92 + progress.value * 0.08 }],
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.max(8, progress.value * 100)}%` as `${number}%`,
    opacity: progress.value,
  }));

  return (
    <Animated.View style={[styles.row, rowStyle]}>
      <Animated.View style={[styles.badge, badgeStyle]}>
        <Text style={[styles.badgeText, active && styles.badgeTextActive]}>
          {step}
        </Text>
      </Animated.View>
      <View style={styles.copy}>
        <Text style={[styles.title, active && styles.titleActive]}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        <View style={styles.barTrack}>
          <Animated.View style={[styles.barFill, barStyle]} />
        </View>
      </View>
    </Animated.View>
  );
}

const ScanCoachStepTimeline = ({ activeIndex }: ScanCoachStepTimelineProps) => {
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Three quick steps</Text>
      <View style={styles.list}>
        {SCAN_GUIDE_STEPS.map((item, index) => (
          <StepRow
            key={item.step}
            step={item.step}
            title={item.title}
            body={item.body}
            active={index === activeIndex}
          />
        ))}
      </View>
    </View>
  );
};

export default ScanCoachStepTimeline;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: ms(8),
  },
  heading: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.text,
    marginBottom: ms(12),
  },
  list: {
    gap: ms(10),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(12),
    paddingVertical: ms(10),
    paddingHorizontal: ms(12),
    borderRadius: ms(14),
    borderWidth: 1,
  },
  badge: {
    width: ms(30),
    height: ms(30),
    borderRadius: ms(15),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: ms(1),
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.primaryDark,
  },
  badgeTextActive: {
    color: colors.white,
  },
  copy: {
    flex: 1,
    gap: ms(3),
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  titleActive: {
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: colors.textSecondary,
    lineHeight: ms(17),
  },
  barTrack: {
    height: ms(3),
    borderRadius: ms(2),
    backgroundColor: colors.border,
    marginTop: ms(6),
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: ms(2),
    backgroundColor: colors.primary,
  },
});
