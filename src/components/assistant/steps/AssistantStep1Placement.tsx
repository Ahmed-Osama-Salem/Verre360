/**
 * Verre Assistant — Step 1: placement.
 *
 * Spotlights where the lid (on the cross) and the reference card (below it)
 * go, using the same deterministic frame geometry the real scan guide is
 * built from (`getScanFrameMetrics`). No measuring, no CV.
 *
 * The spotlight mask is static (rendered once per mount, no per-frame
 * animation). The ghost outlines pulse opacity on the native thread (plain
 * View, cheap) — unlike the earlier animated-SVG-mask version that heated the
 * device. Done advances to the next step via `onDone`.
 *
 * Isolated on purpose: this is "step 1" of the assistant. Future steps live
 * next to this file as their own components; the screen just swaps which one
 * is mounted based on the current step index.
 */
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { colors } from '../../../theme/colors';
import { fonts } from '../../../theme/fonts';
import { ms } from '../../../theme/scale';
import { SCAN_GUIDE_COPY } from '../../../copy/scanGuideCopy';
import { assistantTts } from '../../../utils/assistantTts';
import { scanHaptics } from '../../../utils/scanHaptics';
import { getScanFrameMetrics } from '../../../vision/scanGuideLayout';
import SpotlightMask from '../SpotlightMask';

const LID_RATIO = 0.55;

function usePulse() {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [pulse]);
  return useAnimatedStyle(() => ({ opacity: pulse.value }));
}

type AssistantStep1PlacementProps = {
  visible: boolean;
  onDone: () => void;
};

const AssistantStep1Placement = ({
  visible,
  onDone,
}: AssistantStep1PlacementProps) => {
  const lidPulseStyle = usePulse();
  const cardPulseStyle = usePulse();

  useEffect(() => {
    if (!visible) {
      return;
    }
    // Haptic already fired on Verre Assistant button press.
    const timer = setTimeout(() => {
      assistantTts.speak(['greeting', 'step1']);
    }, 80);
    return () => {
      clearTimeout(timer);
      assistantTts.stop();
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  const {
    screenWidth,
    screenHeight,
    guideSize,
    frameTop,
    frameSideInset,
    cardGap,
    cardWidth,
    cardHeight,
  } = getScanFrameMetrics();

  const lidSize = guideSize * LID_RATIO;
  const lidX = frameSideInset + guideSize / 2 - lidSize / 2;
  const lidY = frameTop + guideSize / 2 - lidSize / 2;

  const cardW = cardWidth + 40;
  const cardH = cardHeight + 20;
  const cardX = frameSideInset + (guideSize - cardWidth) / 2 - 20;
  const cardY = frameTop + guideSize + cardGap - 70;

  return (
    <Animated.View
      entering={FadeIn.duration(280)}
      exiting={FadeOut.duration(200)}
      style={[StyleSheet.absoluteFill, styles.root]}
      pointerEvents="box-none"
    >
      <SpotlightMask
        screenWidth={screenWidth}
        screenHeight={screenHeight}
        holes={[
          {
            x: lidX,
            y: lidY,
            width: lidSize,
            height: lidSize,
            rx: lidSize / 2,
          },
          { x: cardX, y: cardY, width: cardW, height: cardH, rx: ms(8) },
        ]}
      />

      <View style={[styles.hintWrap, { top: frameTop - ms(56) }]}>
        <View style={styles.hintPill}>
          <Text style={styles.hintText}>
            {SCAN_GUIDE_COPY.assistantStep1Hint}
          </Text>
        </View>
      </View>

      <Animated.View
        style={[
          styles.ghost,
          styles.lid,
          lidPulseStyle,
          {
            width: lidSize,
            height: lidSize,
            borderRadius: lidSize / 2,
            left: lidX,
            top: lidY,
          },
        ]}
      >
        <Text style={styles.label}>Lid</Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.ghost,
          styles.card,
          cardPulseStyle,
          {
            width: cardW,
            height: cardH,
            left: cardX,
            top: cardY,
          },
        ]}
      />

      <View style={styles.doneWrap} pointerEvents="box-none">
        <Pressable
          style={styles.doneButton}
          onPress={() => {
            scanHaptics.assistantAdvance();
            onDone();
          }}
          accessibilityRole="button"
          accessibilityLabel="Done, next step"
        >
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
};

export default AssistantStep1Placement;

const styles = StyleSheet.create({
  root: {
    // Above every other layer on the scan screen (camera chrome tops out at
    // zIndex 25) so the dim + spotlight + Done button always sit on top.
    zIndex: 100,
    elevation: 100,
  },
  ghost: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lid: {},
  card: {
    borderRadius: ms(8),
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.white,
  },
  hintWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hintPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(8),
    paddingHorizontal: ms(16),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  hintText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.primaryDark,
  },
  doneWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: ms(140),
    alignItems: 'center',
  },
  doneButton: {
    backgroundColor: colors.primary,
    borderRadius: ms(50),
    paddingVertical: ms(14),
    paddingHorizontal: ms(48),
    minWidth: ms(160),
    alignItems: 'center',
  },
  doneText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
  },
});
