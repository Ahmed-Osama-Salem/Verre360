import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

const options = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

export const scanHaptics = {
  start(): void {
    ReactNativeHapticFeedback.trigger('impactLight', options);
  },
  ready(): void {
    ReactNativeHapticFeedback.trigger('impactMedium', options);
  },
  success(): void {
    ReactNativeHapticFeedback.trigger('notificationSuccess', options);
  },
  failure(): void {
    ReactNativeHapticFeedback.trigger('notificationWarning', options);
  },
  capture(): void {
    ReactNativeHapticFeedback.trigger('impactLight', options);
  },
  goodFit(): void {
    ReactNativeHapticFeedback.trigger('impactMedium', options);
  },
  /** Verre Assistant opens / step appears. */
  assistantStep(): void {
    ReactNativeHapticFeedback.trigger('impactMedium', options);
  },
  /** Advance to next assistant step. */
  assistantAdvance(): void {
    ReactNativeHapticFeedback.trigger('impactLight', options);
  },
  /** Finish assistant coaching. */
  assistantDone(): void {
    ReactNativeHapticFeedback.trigger('notificationSuccess', options);
  },
};
