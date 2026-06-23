import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import ScanCoachSurfaceTips from './ScanCoachSurfaceTips';
import ScanAlignDemo from './ScanAlignDemo';
import ScanSetupCompare from './ScanSetupCompare';
import ScanSuccessDemo from './ScanSuccessDemo';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanCoachSheetProps = {
  onStart: () => void;
};

type CoachPage = 0 | 1 | 2;

const PAGE_LABELS = [
  SCAN_GUIDE_COPY.coachPageLabelSetup,
  SCAN_GUIDE_COPY.coachPageLabelAlign,
  SCAN_GUIDE_COPY.coachPageLabelDemo,
] as const;

const ScanCoachSheet = ({ onStart }: ScanCoachSheetProps) => {
  const insets = useSafeAreaInsets();
  const [coachPage, setCoachPage] = useState<CoachPage>(0);
  const buttonGlow = useSharedValue(0.35);

  React.useEffect(() => {
    buttonGlow.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 1400 }),
        withTiming(0.35, { duration: 1400 }),
      ),
      -1,
      false,
    );
  }, [buttonGlow]);

  const buttonStyle = useAnimatedStyle(() => ({
    shadowOpacity: buttonGlow.value,
  }));

  const isLastPage = coachPage === 2;
  const pageLabel = PAGE_LABELS[coachPage];
  const title =
    coachPage === 0
      ? SCAN_GUIDE_COPY.coachTitle
      : coachPage === 1
        ? SCAN_GUIDE_COPY.coachAlignPageTitle
        : SCAN_GUIDE_COPY.coachDemoPageTitle;
  const subtitle =
    coachPage === 0
      ? SCAN_GUIDE_COPY.coachSubtitle
      : coachPage === 1
        ? SCAN_GUIDE_COPY.coachAlignPageSubtitle
        : SCAN_GUIDE_COPY.coachDemoPageSubtitle;
  const primaryLabel = isLastPage
    ? SCAN_GUIDE_COPY.coachButton
    : coachPage === 1
      ? SCAN_GUIDE_COPY.coachNextButtonDemo
      : SCAN_GUIDE_COPY.coachNextButton;

  const handlePrimaryPress = () => {
    if (isLastPage) {
      onStart();
      return;
    }
    setCoachPage((coachPage + 1) as CoachPage);
  };

  const handleBack = () => {
    if (coachPage > 0) {
      setCoachPage((coachPage - 1) as CoachPage);
    }
  };

  return (
    <View style={styles.backdrop}>
      <View
        style={[
          styles.sheet,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: insets.bottom + ms(16),
          },
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.pageHeader}>
          <View style={styles.pageTabs}>
            {([0, 1, 2] as const).map((page, index) => (
              <React.Fragment key={page}>
                {index > 0 ? <View style={styles.pageTabLine} /> : null}
                <View
                  style={[
                    styles.pageTab,
                    coachPage === page && styles.pageTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.pageTabText,
                      coachPage === page && styles.pageTabTextActive,
                    ]}
                  >
                    {page + 1}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>
          <Text style={styles.pageLabel}>{pageLabel}</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.introTitle}>{title}</Text>
          <Text style={styles.introSubtitle}>{subtitle}</Text>

          {coachPage === 0 ? (
            <>
              <ScanSetupCompare />
              <ScanCoachSurfaceTips />
            </>
          ) : null}

          {coachPage === 1 ? <ScanAlignDemo step={2} isolated /> : null}

          {coachPage === 2 ? <ScanSuccessDemo step={3} isolated /> : null}
        </ScrollView>

        <Animated.View style={[styles.buttonWrap, buttonStyle]}>
          {coachPage > 0 ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBack}
              accessibilityLabel="Go back one step"
              activeOpacity={0.88}
            >
              <Text style={styles.backButtonText}>
                {SCAN_GUIDE_COPY.coachBackButton}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.startButton}
            onPress={handlePrimaryPress}
            accessibilityLabel={
              isLastPage ? 'Continue to camera' : 'Continue to next step'
            }
            activeOpacity={0.88}
          >
            <Text style={styles.startButtonText}>{primaryLabel}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
};

export default ScanCoachSheet;

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: ms(28),
    borderTopRightRadius: ms(28),
    paddingHorizontal: ms(22),
    maxHeight: '94%',
  },
  handle: {
    alignSelf: 'center',
    width: ms(40),
    height: ms(4),
    borderRadius: ms(2),
    backgroundColor: colors.border,
    marginBottom: ms(10),
  },
  pageHeader: {
    alignItems: 'center',
    marginBottom: ms(16),
    gap: ms(8),
  },
  pageTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  pageTab: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pageTabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  pageTabText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.textMuted,
  },
  pageTabTextActive: {
    color: colors.primaryDark,
  },
  pageTabLine: {
    width: ms(18),
    height: 2,
    backgroundColor: colors.border,
    borderRadius: 1,
  },
  pageLabel: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  content: {
    paddingBottom: ms(12),
  },
  introTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(26),
    color: colors.text,
    textAlign: 'center',
    marginBottom: ms(6),
  },
  introSubtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: ms(16),
    lineHeight: ms(20),
    paddingHorizontal: ms(4),
  },
  buttonWrap: {
    marginTop: ms(6),
    gap: ms(10),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: ms(12),
    elevation: 4,
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: ms(4),
  },
  backButtonText: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: ms(50),
    paddingVertical: ms(16),
    alignItems: 'center',
  },
  startButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
  },
});
