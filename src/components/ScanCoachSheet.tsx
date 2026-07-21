import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const LID_CARD = require('../Assets/images/lidCardScan.png');

const SHEET = {
  surface: colors.background,
  handle: colors.border,
  text: colors.text,
  textMuted: colors.textSecondary,
  badgeBg: colors.primaryMuted,
  badgeText: colors.primaryDark,
  imageBg: colors.surfaceMuted,
  button: colors.primary,
  buttonText: colors.white,
  border: colors.border,
};

const H_PADDING = ms(22);

type ScanCoachSheetProps = {
  onStart: () => void;
};

const ScanCoachSheet = ({ onStart }: ScanCoachSheetProps) => {
  const insets = useSafeAreaInsets();

  const translateY = useSharedValue(0);
  const backdropOpacity = useSharedValue(1);

  const dismiss = () => {
    translateY.value = withTiming(600, { duration: 220 });
    backdropOpacity.value = withTiming(0, { duration: 200 }, () => {
      runOnJS(onStart)();
    });
  };

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <View style={styles.root} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, backdropStyle]} />
      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + ms(16) },
          sheetStyle,
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.content}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {SCAN_GUIDE_COPY.coachStep2Badge}
            </Text>
          </View>
          <Text style={styles.title}>{SCAN_GUIDE_COPY.coachStep2Title}</Text>
          {/* <Text style={styles.subtitle}>{SCAN_GUIDE_COPY.coachStep2Body}</Text> */}

          <View style={styles.imageWrap}>
            <View style={styles.blackSurface} />
            <Image source={LID_CARD} style={styles.image} resizeMode="cover" />
          </View>
        </View>

        <Pressable
          style={styles.startButton}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel={SCAN_GUIDE_COPY.coachFinalStepButton}
        >
          <Text style={styles.startButtonText}>
            {SCAN_GUIDE_COPY.coachFinalStepButton}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default ScanCoachSheet;

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    backgroundColor: SHEET.surface,
    borderTopLeftRadius: ms(26),
    borderTopRightRadius: ms(26),
    paddingHorizontal: H_PADDING,
    paddingTop: ms(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: SHEET.border,
    height: '65%',
  },
  handle: {
    alignSelf: 'center',
    width: ms(44),
    height: ms(5),
    borderRadius: ms(3),
    backgroundColor: SHEET.handle,
    marginBottom: ms(16),
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  badge: {
    alignSelf: 'center',
    backgroundColor: SHEET.badgeBg,
    paddingVertical: ms(5),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    marginBottom: ms(12),
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: SHEET.badgeText,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: ms(24),
    color: SHEET.text,
    textAlign: 'center',
    marginBottom: ms(6),
    paddingHorizontal: ms(8),
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: SHEET.textMuted,
    textAlign: 'center',
    lineHeight: ms(21),
    marginBottom: ms(18),
    paddingHorizontal: ms(8),
  },
  imageWrap: {
    width: '100%',
    flex: 1,
    borderRadius: ms(18),
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: ms(18),
  },
  blackSurface: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  startButton: {
    backgroundColor: SHEET.button,
    borderRadius: ms(50),
    paddingVertical: ms(16),
    alignItems: 'center',
  },
  startButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: SHEET.buttonText,
  },
});
