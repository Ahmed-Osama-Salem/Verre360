/**
 * Verre Assistant — Step 2: controls.
 *
 * Spotlights the full PhoneLevelIndicator chip and the capture shutter using
 * the same deterministic layout math as ScanGuideOverlay / CameraScan
 * bottomBar. Safe-area bottom inset is passed in so shutter Y stays correct
 * on any phone.
 *
 * Static mask, one-shot fade, native-thread pulse only — no continuous
 * per-frame animation, no CV coupling.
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
import SpotlightMask, { type SpotlightHole } from '../SpotlightMask';

/** Must match PhoneLevelIndicator + ScanGuideOverlay topMask layout. */
const PUCK_SIZE = ms(40);
const INDICATOR_MAX_WIDTH = ms(280);
const INDICATOR_PAD_V = ms(8);
const INDICATOR_RADIUS = ms(20);
const INDICATOR_HEIGHT = INDICATOR_PAD_V * 2 + PUCK_SIZE;
const TOP_MASK_PAD_BOTTOM = ms(10);
const TILT_HOLE_PAD = ms(4);

/** Must match CameraScan CAPTURE_SIZE + bottomBar paddingBottom. */
const CAPTURE_SIZE = ms(76);
const BOTTOM_BAR_PAD = ms(20);
const SHUTTER_HOLE_PAD = ms(2);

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

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type AssistantStep2ControlsProps = {
  visible: boolean;
  /** Safe-area bottom inset — needed for shutter Y. */
  bottomInset: number;
  onDone: () => void;
};

/** Full centered PhoneLevelIndicator chip above the guide frame. */
function getTiltIndicatorRect(screenWidth: number, frameTop: number): Rect {
  const width = Math.min(screenWidth, INDICATOR_MAX_WIDTH);
  return {
    x: (screenWidth - width) / 2,
    y: frameTop - TOP_MASK_PAD_BOTTOM - INDICATOR_HEIGHT,
    width,
    height: INDICATOR_HEIGHT,
  };
}

/** Shutter is centered in the bottom bar above paddingBottom. */
function getShutterRect(
  screenWidth: number,
  screenHeight: number,
  bottomInset: number,
): Rect {
  const padBottom = bottomInset + BOTTOM_BAR_PAD;
  return {
    x: (screenWidth - CAPTURE_SIZE) / 2,
    y: screenHeight - padBottom - CAPTURE_SIZE,
    width: CAPTURE_SIZE,
    height: CAPTURE_SIZE,
  };
}

function paddedHole(rect: Rect, pad: number, rx: number): SpotlightHole {
  return {
    x: rect.x - pad,
    y: rect.y - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
    rx: rx + pad,
  };
}

const AssistantStep2Controls = ({
  visible,
  bottomInset,
  onDone,
}: AssistantStep2ControlsProps) => {
  const tiltPulseStyle = usePulse();
  const shutterPulseStyle = usePulse();

  useEffect(() => {
    if (!visible) {
      return;
    }
    scanHaptics.assistantStep();
    const timer = setTimeout(() => {
      assistantTts.speak('step2');
    }, 80);
    return () => {
      clearTimeout(timer);
      assistantTts.stop();
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  const { screenWidth, screenHeight, frameTop } = getScanFrameMetrics();
  const tiltRect = getTiltIndicatorRect(screenWidth, frameTop);
  const shutterRect = getShutterRect(screenWidth, screenHeight, bottomInset);
  const tiltHole = paddedHole(tiltRect, TILT_HOLE_PAD, INDICATOR_RADIUS);
  const shutterHole = paddedHole(
    shutterRect,
    SHUTTER_HOLE_PAD,
    CAPTURE_SIZE / 2,
  );

  // Clear shutter + capture label + gap so CTA never covers the spotlight.
  const doneBottom = bottomInset + BOTTOM_BAR_PAD + CAPTURE_SIZE + ms(56);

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
        holes={[tiltHole, shutterHole]}
      />

      <Animated.View
        style={[
          styles.ghost,
          tiltPulseStyle,
          {
            width: tiltHole.width,
            height: tiltHole.height,
            borderRadius: tiltHole.rx,
            left: tiltHole.x,
            top: tiltHole.y,
          },
        ]}
      />

      <Animated.View
        style={[
          styles.ghost,
          shutterPulseStyle,
          {
            width: shutterHole.width,
            height: shutterHole.height,
            borderRadius: shutterHole.rx,
            left: shutterHole.x,
            top: shutterHole.y,
          },
        ]}
      />

      <View
        style={[
          styles.hintWrap,
          { top: Math.max(ms(48), tiltRect.y - ms(52)) },
        ]}
      >
        <View style={styles.hintPill}>
          <Text style={styles.hintText}>
            {SCAN_GUIDE_COPY.assistantStep2Hint}
          </Text>
        </View>
      </View>

      <View
        style={[styles.doneWrap, { bottom: doneBottom }]}
        pointerEvents="box-none"
      >
        <Pressable
          style={styles.doneButton}
          onPress={() => {
            scanHaptics.assistantDone();
            onDone();
          }}
          accessibilityRole="button"
          accessibilityLabel="Done"
        >
          <Text style={styles.doneText}>got it! let's go!</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
};

export default AssistantStep2Controls;

const styles = StyleSheet.create({
  root: {
    zIndex: 100,
    elevation: 100,
  },
  ghost: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: colors.primary,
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
