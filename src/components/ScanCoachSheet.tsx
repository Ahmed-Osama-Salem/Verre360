import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import ScanSetupCompare from './ScanSetupCompare';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanCoachSheetProps = {
  onStart: () => void;
};

const ScanCoachSheet = ({ onStart }: ScanCoachSheetProps) => {
  const insets = useSafeAreaInsets();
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

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.introTitle}>{SCAN_GUIDE_COPY.coachTitle}</Text>
          <Text style={styles.introSubtitle}>
            {SCAN_GUIDE_COPY.coachSubtitle}
          </Text>

          <ScanSetupCompare />
        </ScrollView>

        <Animated.View style={[styles.buttonWrap, buttonStyle]}>
          <TouchableOpacity
            style={styles.startButton}
            onPress={onStart}
            accessibilityLabel="Continue to camera"
            activeOpacity={0.88}
          >
            <Text style={styles.startButtonText}>
              {SCAN_GUIDE_COPY.coachButton}
            </Text>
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
