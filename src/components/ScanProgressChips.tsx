import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { DistanceGuidanceState } from '../vision/scanCaptureReadiness';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { hudMs, ms } from '../theme/scale';

type StepStatus = 'upcoming' | 'current' | 'warn' | 'done' | 'capture';

type ScanProgressChipsProps = {
  cardFound: boolean;
  lidFound: boolean;
  distanceGood: boolean;
  distanceState: DistanceGuidanceState;
  isBurstCapturing: boolean;
  /** False before user taps Start — keeps Snap step idle. */
  scanActive?: boolean;
  compact?: boolean;
  enhanced?: boolean;
  /** Icon-only pipeline for compact phone layouts. */
  minimal?: boolean;
  /** Icon above label — compact HUD with readable step names. */
  labeledCompact?: boolean;
  variant?: 'dark' | 'light';
};

type StepConfig = {
  key: string;
  label: string;
  status: StepStatus;
};

function stepIcon(
  stepKey: string,
  status: StepStatus,
): string {
  if (status === 'done') {
    return SCAN_GUIDE_COPY.scanChipDone;
  }
  switch (stepKey) {
    case 'card':
      return SCAN_GUIDE_COPY.scanChipIconCard;
    case 'lid':
      return SCAN_GUIDE_COPY.scanChipIconLid;
    case 'distance':
      return SCAN_GUIDE_COPY.scanChipIconDistance;
    case 'capture':
      return status === 'capture'
        ? SCAN_GUIDE_COPY.scanChipIconSnap
        : SCAN_GUIDE_COPY.scanChipIconSnap;
    default:
      return '•';
  }
}

function resolveSteps({
  cardFound,
  lidFound,
  distanceGood,
  isBurstCapturing,
  scanActive = false,
}: ScanProgressChipsProps): StepConfig[] {
  const cardStatus: StepStatus = cardFound ? 'done' : 'current';
  const lidStatus: StepStatus = !cardFound
    ? 'upcoming'
    : lidFound
      ? 'done'
      : 'current';
  const captureStatus: StepStatus = !scanActive
    ? 'upcoming'
    : isBurstCapturing
      ? 'capture'
      : cardFound && lidFound
        ? 'current'
        : 'upcoming';

  return [
    { key: 'card', label: SCAN_GUIDE_COPY.scanChipCard, status: cardStatus },
    { key: 'lid', label: SCAN_GUIDE_COPY.scanChipLid, status: lidStatus },
    {
      key: 'capture',
      label: SCAN_GUIDE_COPY.scanChipCapturing,
      status: captureStatus,
    },
  ];
}

function progressFraction(steps: StepConfig[]): number {
  const doneCount = steps.filter(
    step => step.status === 'done' || step.status === 'capture',
  ).length;
  if (steps[2]?.status === 'capture') {
    return 1;
  }
  return Math.min(1, doneCount / steps.length);
}

function progressHint(
  steps: StepConfig[],
  isBurstCapturing: boolean,
  scanActive: boolean,
  cardFound: boolean,
  lidFound: boolean,
): string {
  if (isBurstCapturing) {
    return SCAN_GUIDE_COPY.holdStillDontMove;
  }
  if (!scanActive && !cardFound && !lidFound) {
    return SCAN_GUIDE_COPY.scanProgressHintIdle;
  }
  const current = steps.find(
    step =>
      step.status === 'current' ||
      step.status === 'warn' ||
      step.status === 'capture',
  );
  if (current == null) {
    return SCAN_GUIDE_COPY.scanProgressHintReady;
  }
  switch (current.key) {
    case 'card':
      return SCAN_GUIDE_COPY.scanProgressHintCard;
    case 'lid':
      return SCAN_GUIDE_COPY.scanProgressHintLid;
    case 'capture':
      return SCAN_GUIDE_COPY.holdStillDontMove;
    default:
      return SCAN_GUIDE_COPY.scanProgressHintReady;
  }
}

export function getScanProgressSummary(
  props: Omit<ScanProgressChipsProps, 'compact' | 'enhanced' | 'variant'>,
) {
  const steps = resolveSteps(props);
  const completed = steps.filter(step => step.status === 'done').length;
  const capturing = props.isBurstCapturing;
  const scanActive = props.scanActive ?? false;
  return {
    steps,
    completed: capturing ? steps.length : completed,
    total: steps.length,
    fill: progressFraction(steps),
    hint: progressHint(
      steps,
      capturing,
      scanActive,
      props.cardFound,
      props.lidFound,
    ),
  };
}

type StepChipProps = {
  stepKey: string;
  label: string;
  status: StepStatus;
  variant: 'dark' | 'light';
  compact: boolean;
  enhanced: boolean;
  minimal: boolean;
  labeledCompact: boolean;
};

const StepChip = ({
  stepKey,
  label,
  status,
  variant,
  compact,
  enhanced,
  minimal,
  labeledCompact,
}: StepChipProps) => {
  const light = variant === 'light';
  const pop = useSharedValue(1);

  useEffect(() => {
    if (status === 'done') {
      pop.value = withSequence(
        withSpring(1.06, { damping: 14, stiffness: 260 }),
        withSpring(1, { damping: 16, stiffness: 200 }),
      );
      return;
    }
    pop.value = withTiming(1, { duration: 180 });
  }, [pop, status]);

  const chipAnim = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
  }));

  const isDone = status === 'done';
  const isWarn = status === 'warn';
  const isCapture = status === 'capture';
  const isCurrent = status === 'current';
  const icon = stepIcon(stepKey, status);

  return (
    <Animated.View style={[styles.chipWrap, chipAnim]}>
      <View
        style={[
          styles.chip,
          light && styles.chipLight,
          compact && styles.chipCompact,
          enhanced && !labeledCompact && styles.chipEnhanced,
          minimal && styles.chipMinimal,
          labeledCompact && styles.chipLabeledCompact,
          isDone && (light ? styles.chipDoneLight : styles.chipDone),
          isCurrent && (light ? styles.chipCurrentLight : styles.chipCurrent),
          isWarn && (light ? styles.chipWarnLight : styles.chipWarn),
          isCapture && (light ? styles.chipCaptureLight : styles.chipCapture),
        ]}
      >
        <View
          style={[
            styles.icon,
            enhanced && !labeledCompact && styles.iconEnhanced,
            minimal && styles.iconMinimal,
            labeledCompact && styles.iconLabeledCompact,
            light && styles.iconLight,
            isDone && styles.iconDone,
            isCurrent && (light ? styles.iconCurrentLight : styles.iconCurrent),
            isWarn && styles.iconWarn,
            isCapture && styles.iconCapture,
          ]}
        >
          <Text
            style={[
              styles.iconText,
              enhanced && styles.iconTextEnhanced,
              minimal && styles.iconTextMinimal,
              light && styles.iconTextLight,
              (isDone || isCapture) && styles.iconTextActive,
              !isDone && !isCapture && styles.iconGlyph,
            ]}
          >
            {icon}
          </Text>
        </View>
        {!minimal ? (
          <Text
            style={[
              styles.label,
              enhanced && !labeledCompact && styles.labelEnhanced,
              labeledCompact && styles.labelLabeledCompact,
              light && styles.labelLight,
              isDone && (light ? styles.labelDoneLight : styles.labelDone),
              (isCurrent || isCapture) &&
                (light ? styles.labelActiveLight : styles.labelActive),
              isWarn && (light ? styles.labelWarnLight : styles.labelWarn),
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
};

const ScanProgressChips = ({
  compact = false,
  enhanced = false,
  minimal = false,
  labeledCompact = false,
  variant = 'dark',
  ...props
}: ScanProgressChipsProps) => {
  const light = variant === 'light';
  const steps = resolveSteps(props);
  const fill = progressFraction(steps);
  const fillWidth = useSharedValue(0);

  useEffect(() => {
    fillWidth.value = withTiming(fill, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
  }, [fill, fillWidth]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(8, fillWidth.value * 100)}%`,
  }));

  return (
    <View
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        minimal && styles.wrapMinimal,
        labeledCompact && styles.wrapLabeledCompact,
      ]}
    >
      {!compact ? (
        <Text style={[styles.title, light && styles.titleLight]}>
          {SCAN_GUIDE_COPY.scanProgressTitle}
        </Text>
      ) : null}
      <View
        style={[
          styles.trackShell,
          light && styles.trackShellLight,
          compact && styles.trackShellCompact,
          minimal && styles.trackShellMinimal,
        ]}
      >
        <Animated.View
          style={[
            styles.trackFill,
            light && styles.trackFillLight,
            fillStyle,
          ]}
        />
      </View>
      <View
        style={[
          styles.row,
          compact && styles.rowCompact,
          enhanced && styles.rowEnhanced,
          minimal && styles.rowMinimal,
          labeledCompact && styles.rowLabeledCompact,
        ]}
      >
        {steps.map((step, index) => (
          <React.Fragment key={step.key}>
            {enhanced && index > 0 && !minimal && !labeledCompact ? (
              <Text style={[styles.connector, light && styles.connectorLight]}>
                ›
              </Text>
            ) : null}
            <StepChip
              stepKey={step.key}
              label={step.label}
              status={step.status}
              variant={variant}
              compact={compact}
              enhanced={enhanced}
              minimal={minimal}
              labeledCompact={labeledCompact}
            />
          </React.Fragment>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: ms(6),
  },
  wrapLabeledCompact: {
    gap: hudMs(4),
  },
  wrapMinimal: {
    gap: hudMs(3),
  },
  wrapCompact: {
    gap: ms(5),
    width: '100%',
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.75)',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  titleLight: {
    color: colors.textSecondary,
  },
  trackShell: {
    width: ms(268),
    height: ms(4),
    borderRadius: ms(2),
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  trackShellLight: {
    width: '100%',
    backgroundColor: colors.surfaceMuted,
  },
  trackShellCompact: {
    height: ms(3),
  },
  trackShellMinimal: {
    height: hudMs(2),
  },
  trackFill: {
    height: '100%',
    borderRadius: ms(2),
    backgroundColor: colors.primaryLight,
  },
  trackFillLight: {
    backgroundColor: colors.primary,
  },
  row: {
    flexDirection: 'row',
    gap: ms(6),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rowCompact: {
    gap: ms(2),
    justifyContent: 'space-between',
    width: '100%',
  },
  rowEnhanced: {
    alignItems: 'center',
  },
  rowMinimal: {
    gap: hudMs(4),
  },
  connector: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: 'rgba(255, 255, 255, 0.35)',
    marginTop: ms(-2),
    paddingHorizontal: ms(1),
  },
  connectorLight: {
    color: colors.border,
  },
  chipWrap: {
    flex: 1,
    alignItems: 'center',
  },
  chipRing: {
    position: 'absolute',
    top: -ms(2),
    left: ms(1),
    right: ms(1),
    bottom: -ms(2),
    borderRadius: ms(14),
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  chipRingLight: {
    borderColor: colors.primary,
  },
  chipRingCurrent: {
    borderColor: colors.primary,
  },
  chipRingWarn: {
    borderColor: colors.warning,
  },
  chipRingCapture: {
    borderColor: colors.primaryDark,
  },
  chip: {
    width: '100%',
    alignItems: 'center',
    gap: ms(3),
    paddingVertical: ms(6),
    paddingHorizontal: ms(4),
    borderRadius: ms(12),
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  chipCompact: {
    paddingVertical: ms(5),
    minHeight: ms(48),
  },
  chipEnhanced: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(5),
    minHeight: ms(34),
    paddingVertical: ms(5),
    paddingHorizontal: ms(6),
  },
  chipLabeledCompact: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    minHeight: hudMs(46),
    paddingVertical: hudMs(4),
    paddingHorizontal: hudMs(2),
    gap: hudMs(2),
    borderRadius: hudMs(10),
  },
  iconLabeledCompact: {
    width: hudMs(22),
    height: hudMs(22),
    borderRadius: hudMs(11),
  },
  labelLabeledCompact: {
    fontSize: hudMs(10),
    lineHeight: hudMs(12),
    textAlign: 'center',
  },
  chipMinimal: {
    minHeight: hudMs(28),
    paddingVertical: hudMs(3),
    paddingHorizontal: hudMs(4),
    borderRadius: hudMs(10),
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  rowLabeledCompact: {
    gap: hudMs(3),
    alignItems: 'flex-start',
  },
  chipLight: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  chipDone: {
    backgroundColor: 'rgba(122, 158, 135, 0.32)',
    borderColor: 'rgba(168, 196, 176, 0.75)',
  },
  chipDoneLight: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipCurrent: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(168, 196, 176, 0.65)',
  },
  chipCurrentLight: {
    backgroundColor: colors.white,
    borderColor: colors.primary,
    borderWidth: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.18,
    shadowRadius: ms(4),
    elevation: 2,
  },
  chipWarn: {
    backgroundColor: 'rgba(201, 162, 39, 0.18)',
    borderColor: 'rgba(201, 162, 39, 0.7)',
  },
  chipWarnLight: {
    backgroundColor: colors.warningMuted,
    borderColor: colors.warning,
    borderWidth: 2,
  },
  chipCapture: {
    backgroundColor: 'rgba(122, 158, 135, 0.45)',
    borderColor: colors.white,
  },
  chipCaptureLight: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  icon: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  iconEnhanced: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
  },
  iconMinimal: {
    width: hudMs(24),
    height: hudMs(24),
    borderRadius: hudMs(12),
  },
  iconLight: {
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  iconDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconCurrent: {
    borderColor: colors.primaryLight,
    backgroundColor: 'rgba(122, 158, 135, 0.25)',
  },
  iconCurrentLight: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  iconWarn: {
    borderColor: colors.warning,
    backgroundColor: 'rgba(201, 162, 39, 0.25)',
  },
  iconCapture: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.white,
  },
  iconText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: ms(12),
  },
  iconTextEnhanced: {
    fontSize: ms(9),
    lineHeight: ms(11),
  },
  iconTextMinimal: {
    fontSize: ms(11),
    lineHeight: ms(13),
  },
  iconTextLight: {
    color: colors.textSecondary,
  },
  iconTextActive: {
    color: colors.white,
  },
  iconGlyph: {
    fontSize: ms(12),
    lineHeight: ms(14),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.65)',
  },
  labelEnhanced: {
    fontSize: ms(11),
    lineHeight: ms(13),
  },
  labelLight: {
    color: colors.textSecondary,
  },
  labelDone: {
    color: 'rgba(255, 255, 255, 0.95)',
    fontFamily: fonts.semiBold,
  },
  labelDoneLight: {
    color: colors.primaryDark,
    fontFamily: fonts.semiBold,
  },
  labelActive: {
    color: colors.white,
    fontFamily: fonts.semiBold,
  },
  labelActiveLight: {
    color: colors.text,
    fontFamily: fonts.semiBold,
  },
  labelWarn: {
    color: colors.warningMuted,
    fontFamily: fonts.semiBold,
  },
  labelWarnLight: {
    color: '#9A7B12',
    fontFamily: fonts.semiBold,
  },
});

export default ScanProgressChips;
