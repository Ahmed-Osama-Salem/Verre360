import { Easing, FadeIn, FadeInUp, withSpring, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

/** Soft ease-out — settles without bounce (Apple / Linear feel). */
export const premiumEase = Easing.bezier(0.16, 1, 0.3, 1);

export const premiumFadeIn = FadeIn.duration(520).easing(premiumEase);

export const premiumFadeInUp = (delayMs = 0) =>
  FadeInUp.duration(620)
    .delay(delayMs)
    .easing(premiumEase)
    .withInitialValues({
      opacity: 0,
      transform: [{ translateY: 14 }],
    });

/** Press: quick compress, then soft spring release. */
export function pressScaleIn(scale: SharedValue<number>, to = 0.978) {
  scale.value = withTiming(to, {
    duration: 110,
    easing: Easing.out(Easing.quad),
  });
}

export function pressScaleOut(scale: SharedValue<number>) {
  scale.value = withSpring(1, {
    damping: 24,
    stiffness: 340,
    mass: 0.55,
    overshootClamping: false,
  });
}
