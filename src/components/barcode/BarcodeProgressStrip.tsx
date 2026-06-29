import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SCAN_GUIDE_COPY } from '../../copy/scanGuideCopy';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';

type BarcodeProgressStripProps = {
  activeIndex?: number;
  /** Optional headline under the step counter — defaults to the active step label. */
  headline?: string;
};

const STEPS = SCAN_GUIDE_COPY.barcodeHubProgress;
const STEP_COUNT = STEPS.length;
const CIRCLE_SIZE = ms(32);
const ACTIVE_RING_SIZE = ms(44);
const CONNECTOR_HEIGHT = ms(3);
/** Vertical center of circles within the track row. */
const CIRCLE_ROW_HEIGHT = ACTIVE_RING_SIZE;

type StepState = 'done' | 'active' | 'upcoming';

type ConnectorProps = {
  filled: boolean;
};

const AnimatedConnector = ({ filled }: ConnectorProps) => {
  const progress = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(filled ? 1 : 0, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
    });
  }, [filled, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.connectorTrack}>
      <Animated.View style={[styles.connectorFill, fillStyle]} />
    </View>
  );
};

type StepCircleProps = {
  number: number;
  state: StepState;
};

const StepCircle = ({ number, state }: StepCircleProps) => {
  const scale = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.35);

  useEffect(() => {
    scale.value = withSpring(state === 'active' ? 1.06 : 1, {
      damping: 14,
      stiffness: 220,
    });
  }, [scale, state]);

  useEffect(() => {
    if (state !== 'active') {
      ringScale.value = 1;
      ringOpacity.value = 0;
      return;
    }
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.16, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0.65, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [ringOpacity, ringScale, state]);

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  return (
    <View style={styles.circleHost}>
      {state === 'active' ? (
        <Animated.View style={[styles.activeRing, ringStyle]} />
      ) : null}
      <Animated.View
        style={[
          styles.circle,
          state === 'done' && styles.circleDone,
          state === 'active' && styles.circleActive,
          state === 'upcoming' && styles.circleUpcoming,
          circleStyle,
        ]}
      >
        {state === 'done' ? (
          <Text style={styles.checkmark}>✓</Text>
        ) : (
          <Text
            style={[
              styles.stepNumber,
              state === 'upcoming' && styles.stepNumberUpcoming,
            ]}
          >
            {number}
          </Text>
        )}
      </Animated.View>
    </View>
  );
};

type StepLabelProps = {
  label: string;
  state: StepState;
};

const StepLabel = ({ label, state }: StepLabelProps) => {
  const opacity = useSharedValue(state === 'upcoming' ? 0.6 : 1);

  useEffect(() => {
    opacity.value = withTiming(state === 'upcoming' ? 0.6 : 1, { duration: 280 });
  }, [opacity, state]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text
      style={[
        styles.label,
        state === 'active' && styles.labelActive,
        state === 'done' && styles.labelDone,
        animatedStyle,
      ]}
      numberOfLines={2}
      adjustsFontSizeToFit
      minimumFontScale={0.85}
    >
      {label}
    </Animated.Text>
  );
};

type ProgressStepProps = {
  index: number;
  label: string;
  state: StepState;
};

const ProgressStep = ({ index, label, state }: ProgressStepProps) => (
  <View style={styles.stepColumn}>
    <StepCircle number={index + 1} state={state} />
    <StepLabel label={label} state={state} />
  </View>
);

const BarcodeProgressStrip = ({
  activeIndex = 0,
  headline,
}: BarcodeProgressStripProps) => {
  const activeLabel = headline ?? STEPS[activeIndex] ?? STEPS[0];

  return (
    <Animated.View entering={FadeInDown.duration(420).springify()} style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.stepEyebrow}>
          Step {activeIndex + 1} of {STEP_COUNT}
        </Text>
        <Text style={styles.stepCurrent}>{activeLabel}</Text>
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.connectorLayer,
            { top: CIRCLE_ROW_HEIGHT / 2 - CONNECTOR_HEIGHT / 2 },
          ]}
          pointerEvents="none"
        >
          {STEPS.slice(0, -1).map((stepLabel, index) => (
            <View
              key={`connector-${stepLabel}`}
              style={[
                styles.connectorSlot,
                {
                  left: `${((index + 0.5) / STEP_COUNT) * 100}%`,
                  width: `${(1 / STEP_COUNT) * 100}%`,
                },
              ]}
            >
              <AnimatedConnector filled={index < activeIndex} />
            </View>
          ))}
        </View>

        <View style={styles.stepsRow}>
          {STEPS.map((label, index) => {
            const state: StepState =
              index < activeIndex
                ? 'done'
                : index === activeIndex
                  ? 'active'
                  : 'upcoming';

            return (
              <View key={label} style={styles.stepColumnWrap}>
                <ProgressStep index={index} label={label} state={state} />
              </View>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
};

export default BarcodeProgressStrip;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: ms(12),
    paddingTop: ms(14),
    paddingBottom: ms(14),
    gap: ms(14),
  },
  headerRow: {
    gap: ms(2),
    paddingHorizontal: ms(2),
  },
  stepEyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.primaryDark,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  stepCurrent: {
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    color: colors.text,
    lineHeight: ms(22),
  },
  track: {
    position: 'relative',
  },
  connectorLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: CONNECTOR_HEIGHT,
    zIndex: 0,
  },
  connectorSlot: {
    position: 'absolute',
    height: CONNECTOR_HEIGHT,
    paddingHorizontal: ms(4),
  },
  connectorTrack: {
    flex: 1,
    height: CONNECTOR_HEIGHT,
    borderRadius: ms(2),
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  connectorFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: ms(2),
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    zIndex: 1,
  },
  stepColumnWrap: {
    flex: 1,
    alignItems: 'center',
  },
  stepColumn: {
    alignItems: 'center',
    width: '100%',
    gap: ms(8),
    minHeight: CIRCLE_ROW_HEIGHT + ms(36),
  },
  circleHost: {
    width: ACTIVE_RING_SIZE,
    height: CIRCLE_ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRing: {
    position: 'absolute',
    width: ACTIVE_RING_SIZE,
    height: ACTIVE_RING_SIZE,
    borderRadius: ACTIVE_RING_SIZE / 2,
    borderWidth: ms(2),
    borderColor: colors.primaryLight,
    backgroundColor: colors.primaryMuted,
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: colors.primaryDark,
  },
  circleActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.22,
    shadowRadius: ms(4),
    elevation: 2,
  },
  circleUpcoming: {
    backgroundColor: colors.surface,
    borderWidth: ms(2),
    borderColor: colors.border,
  },
  stepNumber: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    lineHeight: ms(18),
    color: colors.white,
    textAlign: 'center',
  },
  stepNumberUpcoming: {
    color: colors.textSecondary,
  },
  checkmark: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    lineHeight: ms(18),
    color: colors.white,
    textAlign: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    lineHeight: ms(14),
    color: colors.textSecondary,
    textAlign: 'center',
    width: '100%',
    paddingHorizontal: ms(2),
  },
  labelActive: {
    fontFamily: fonts.semiBold,
    color: colors.text,
  },
  labelDone: {
    color: colors.primaryDark,
  },
});
