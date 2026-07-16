import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  DEMO_MATCH_PERCENT,
  MATCH_PREVIEW_PHASES,
} from './matchSlideContent';
import { getLidProductImage } from '../../catalog/shopProducts';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms, mvs } from '../../theme/scale';
import { screenStyles } from '../../theme/screenStyles';
import { typography } from '../../theme/typography';

const PHASE_MS = 3600;
const DEMO_PRODUCT = getLidProductImage('D');

type MatchSlideHeroProps = {
  active: boolean;
};

const MatchSlideHero = ({ active }: MatchSlideHeroProps) => {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = MATCH_PREVIEW_PHASES[phaseIndex]!;
  const isScan = phase.id === 'scan';
  const isDesign = phase.id === 'design';

  const cardOpacity = useSharedValue(0);
  const cardY = useSharedValue(16);
  const ringScale = useSharedValue(0.94);
  const ringOpacity = useSharedValue(0);
  const resultOpacity = useSharedValue(0);
  const resultY = useSharedValue(12);
  const orderButtonOpacity = useSharedValue(0);
  const orderButtonY = useSharedValue(8);
  const buttonScale = useSharedValue(1);
  const captionOpacity = useSharedValue(1);
  const captionY = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      setPhaseIndex(0);
      cardOpacity.value = 0;
      cardY.value = 16;
      return;
    }
    cardOpacity.value = withSpring(1, { damping: 14, stiffness: 120 });
    cardY.value = withSpring(0, { damping: 14, stiffness: 120 });
  }, [active, cardOpacity, cardY]);

  useEffect(() => {
    if (!active) {
      return;
    }
    const timer = setInterval(() => {
      setPhaseIndex(prev => (prev + 1) % MATCH_PREVIEW_PHASES.length);
    }, PHASE_MS);
    return () => clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (!active) {
      ringOpacity.value = 0;
      resultOpacity.value = 0;
      orderButtonOpacity.value = 0;
      orderButtonY.value = 8;
      buttonScale.value = 1;
      return;
    }

    captionOpacity.value = withSequence(
      withTiming(0, { duration: 140 }),
      withTiming(1, { duration: 280 }),
    );
    captionY.value = withSequence(
      withTiming(8, { duration: 140 }),
      withSpring(0, { damping: 16, stiffness: 150 }),
    );

    if (isScan) {
      ringOpacity.value = withTiming(1, { duration: 350 });
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.97, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      resultOpacity.value = withTiming(0, { duration: 250 });
      resultY.value = 12;
      orderButtonOpacity.value = withTiming(0, { duration: 200 });
      orderButtonY.value = 8;
      buttonScale.value = withTiming(1, { duration: 200 });
    } else {
      ringOpacity.value = withTiming(0, { duration: 280 });
      resultOpacity.value = withTiming(1, { duration: 400 });
      resultY.value = withSpring(0, { damping: 15, stiffness: 130 });

      if (isDesign) {
        orderButtonOpacity.value = withTiming(1, { duration: 320 });
        orderButtonY.value = withSpring(0, { damping: 16, stiffness: 140 });
        buttonScale.value = withRepeat(
          withSequence(
            withTiming(1.02, { duration: 700, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        );
      } else {
        orderButtonOpacity.value = withTiming(0, { duration: 200 });
        orderButtonY.value = withTiming(8, { duration: 200 });
        buttonScale.value = withTiming(1, { duration: 200 });
      }
    }
  }, [
    active,
    isScan,
    isDesign,
    ringOpacity,
    ringScale,
    resultOpacity,
    resultY,
    orderButtonOpacity,
    orderButtonY,
    buttonScale,
    captionOpacity,
    captionY,
  ]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardY.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const resultStyle = useAnimatedStyle(() => ({
    opacity: resultOpacity.value,
    transform: [{ translateY: resultY.value }],
  }));

  const orderButtonStyle = useAnimatedStyle(() => ({
    opacity: orderButtonOpacity.value,
    transform: [{ translateY: orderButtonY.value }, { scale: buttonScale.value }],
  }));

  const captionStyle = useAnimatedStyle(() => ({
    opacity: captionOpacity.value,
    transform: [{ translateY: captionY.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.previewCard, cardStyle]}>
        <View style={styles.flowRow}>
          {MATCH_PREVIEW_PHASES.map((item, index) => (
            <React.Fragment key={item.id}>
              <View style={styles.flowStep}>
                <View
                  style={[
                    styles.flowDot,
                    index <= phaseIndex && styles.flowDotDone,
                    index === phaseIndex && styles.flowDotCurrent,
                  ]}
                >
                  <Text
                    style={[
                      styles.flowDotText,
                      index === phaseIndex && styles.flowDotTextCurrent,
                      index < phaseIndex && styles.flowDotTextDone,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.flowLabel,
                    index === phaseIndex && styles.flowLabelCurrent,
                  ]}
                  numberOfLines={1}
                >
                  {item.flowLabel}
                </Text>
              </View>
              {index < MATCH_PREVIEW_PHASES.length - 1 ? (
                <View
                  style={[
                    styles.flowConnector,
                    index < phaseIndex && styles.flowConnectorActive,
                  ]}
                />
              ) : null}
            </React.Fragment>
          ))}
        </View>

        <View style={styles.divider} />

        <View style={styles.previewBody}>
          <Animated.View style={[styles.resultBlock, resultStyle]}>
            <View style={styles.matchBadge}>
              <Text style={styles.matchBadgeText}>
                {DEMO_MATCH_PERCENT}% fit
              </Text>
            </View>

            <View style={styles.productCard}>
              <View style={styles.productImageFrame}>
                <Image
                  source={DEMO_PRODUCT}
                  style={styles.productImage}
                  resizeMode="cover"
                />
              </View>

              <View style={styles.productMeta}>
                <Text style={styles.productName} numberOfLines={2}>
                  Your replacement lid
                </Text>
                <View style={styles.tagRow}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>Thin-Line</Text>
                  </View>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>Custom fit</Text>
                  </View>
                </View>
              </View>
            </View>

            <Animated.View
              style={[styles.orderButtonWrap, orderButtonStyle]}
              pointerEvents="none"
            >
              <View style={styles.orderDivider} />
              <View style={[screenStyles.primaryButton, styles.confirmButton]}>
                <Text style={screenStyles.primaryButtonText}>Design your lid</Text>
                <Text style={styles.confirmArrow}>→</Text>
              </View>
            </Animated.View>
          </Animated.View>

          {isScan ? (
            <View style={[styles.measureBlock, StyleSheet.absoluteFill]}>
              <Animated.View style={[styles.measureRingWrap, ringStyle]}>
                <View style={styles.measureRing}>
                  <Text style={styles.scanCheck}>✓</Text>
                  <Text style={styles.diameterHint}>Lid recognized</Text>
                </View>
              </Animated.View>
            </View>
          ) : null}
        </View>

        <View style={styles.divider} />

        <Animated.View style={[styles.caption, captionStyle]}>
          <Text style={styles.captionTitle}>{phase.title}</Text>
          <Text style={styles.captionBody}>{phase.body}</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export default MatchSlideHero;

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginBottom: ms(16),
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: ms(16),
    paddingTop: ms(14),
    paddingBottom: ms(16),
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: ms(4) },
    shadowOpacity: 0.06,
    shadowRadius: ms(10),
    elevation: 2,
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: ms(2),
  },
  flowStep: {
    alignItems: 'center',
    width: ms(72),
  },
  flowDot: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowDotDone: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primaryLight,
  },
  flowDotCurrent: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  flowDotText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: colors.textMuted,
  },
  flowDotTextDone: {
    color: colors.primaryDark,
  },
  flowDotTextCurrent: {
    color: colors.white,
  },
  flowLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: colors.textMuted,
    marginTop: ms(6),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  flowLabelCurrent: {
    color: colors.primaryDark,
  },
  flowConnector: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
    marginTop: ms(13),
    marginHorizontal: ms(2),
    borderRadius: 1,
    maxWidth: ms(36),
  },
  flowConnectorActive: {
    backgroundColor: colors.primaryLight,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: ms(14),
  },
  previewBody: {
    position: 'relative',
  },
  measureBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  measureRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  measureRing: {
    width: ms(132),
    height: ms(132),
    borderRadius: ms(66),
    borderWidth: ms(3),
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(122, 158, 135, 0.1)',
  },
  scanCheck: {
    fontFamily: fonts.bold,
    fontSize: ms(36),
    color: colors.primaryDark,
    lineHeight: ms(40),
  },
  diameterHint: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: ms(4),
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  resultBlock: {
    width: '100%',
    gap: ms(12),
  },
  matchBadge: {
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingVertical: ms(6),
    paddingHorizontal: ms(16),
    borderRadius: ms(20),
  },
  matchBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: colors.white,
    letterSpacing: 0.2,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(12),
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.border,
    padding: ms(10),
  },
  productImageFrame: {
    width: ms(72),
    height: ms(72),
    borderRadius: ms(12),
    overflow: 'hidden',
    backgroundColor: colors.surface,
    flexShrink: 0,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  sizeChip: {
    position: 'absolute',
    left: ms(6),
    bottom: ms(6),
    backgroundColor: colors.primaryDark,
    paddingVertical: ms(2),
    paddingHorizontal: ms(7),
    borderRadius: ms(5),
  },
  sizeChipText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: colors.white,
  },
  productMeta: {
    flex: 1,
    gap: ms(4),
    minWidth: 0,
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.text,
    lineHeight: ms(18),
  },
  productSku: {
    fontFamily: fonts.regular,
    fontSize: ms(11),
    color: colors.textMuted,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(5),
    marginTop: ms(2),
  },
  tag: {
    backgroundColor: colors.primaryMuted,
    paddingVertical: ms(3),
    paddingHorizontal: ms(8),
    borderRadius: ms(10),
  },
  tagText: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: colors.primaryDark,
  },
  orderButtonWrap: {
    width: '100%',
    overflow: 'hidden',
  },
  orderDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginBottom: ms(12),
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    width: '100%',
  },
  confirmArrow: {
    ...typography.button,
    fontSize: ms(18),
    color: colors.white,
  },
  caption: {
    alignItems: 'center',
    paddingHorizontal: ms(4),
    minHeight: mvs(44),
  },
  captionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.text,
    textAlign: 'center',
    marginBottom: ms(4),
  },
  captionBody: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: ms(18),
  },
});
