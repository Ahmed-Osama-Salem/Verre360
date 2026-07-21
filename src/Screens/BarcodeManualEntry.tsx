import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { lookupProductBarcode } from '../api/productBarcodeLookup';
import { isValidBarcode, normalizeBarcode } from '../api/normalizeBarcode';
import {
  navigateAfterBarcodeLookup,
  type BarcodeLookupNavigation,
} from '../utils/navigateAfterBarcodeLookup';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import {
  premiumFadeIn,
  premiumFadeInUp,
  pressScaleIn,
  pressScaleOut,
} from '../theme/motion';
import { ms } from '../theme/scale';
import { SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';

type Navigation = BarcodeLookupNavigation;

/**
 * Manual barcode entry — hub hero language + simple input + lookup CTA.
 */
const BarcodeManualEntry = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const [value, setValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lookupScale = useSharedValue(1);

  const normalized = useMemo(() => normalizeBarcode(value), [value]);
  const isValid = isValidBarcode(normalized);
  const canLookup = isValid && !isLoading;

  const lookupAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: lookupScale.value }],
  }));

  const handleLookup = useCallback(async () => {
    if (!isValid || isLoading) {
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const lookup = await lookupProductBarcode(normalized);
      navigateAfterBarcodeLookup(navigation, lookup);
    } catch {
      setError(SCAN_GUIDE_COPY.barcodeCameraError);
      setIsLoading(false);
    }
  }, [isLoading, isValid, navigation, normalized]);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.body,
          {
            paddingTop: insets.top + ms(16),
            paddingBottom: insets.bottom + ms(28),
          },
        ]}
      >
        <Animated.View entering={premiumFadeIn} style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.backChevron}>‹</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={premiumFadeIn} style={styles.hero}>
          <Text style={styles.eyebrow}>
            {SCAN_GUIDE_COPY.barcodeHubStepBadge}
          </Text>
          <Text style={styles.title} accessibilityRole="header">
            Enter <Text style={styles.titleAccent}>barcode</Text>
          </Text>
          <Text style={styles.subtitle}>
            {SCAN_GUIDE_COPY.barcodeManualSubtitle}
          </Text>
        </Animated.View>

        <Animated.View entering={premiumFadeInUp(90)} style={styles.actions}>
          <View style={styles.inputWrap}>
            {value.length === 0 ? (
              <Text style={styles.placeholder} pointerEvents="none">
                {SCAN_GUIDE_COPY.barcodeManualPlaceholder}
              </Text>
            ) : null}
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={text => {
                setValue(text.replace(/[^\d]/g, ''));
                setError(null);
              }}
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={13}
              autoFocus
              editable={!isLoading}
              onSubmitEditing={() => {
                if (canLookup) {
                  void handleLookup();
                }
              }}
              accessibilityLabel={SCAN_GUIDE_COPY.barcodeManualTitle}
            />
          </View>

          {value.length > 0 && !isValid ? (
            <Text style={styles.validationHint}>
              {SCAN_GUIDE_COPY.barcodeManualInvalid}
            </Text>
          ) : null}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Animated.View style={lookupAnimStyle}>
            <Pressable
              onPress={() => void handleLookup()}
              onPressIn={() => {
                if (canLookup) {
                  pressScaleIn(lookupScale);
                }
              }}
              onPressOut={() => pressScaleOut(lookupScale)}
              disabled={!canLookup}
              style={[
                styles.lookupButton,
                !canLookup && styles.lookupButtonDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel={SCAN_GUIDE_COPY.barcodeManualLookup}
              accessibilityState={{ disabled: !canLookup }}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.lookupButtonText}>
                  {SCAN_GUIDE_COPY.barcodeManualLookup}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        </Animated.View>

        <View style={styles.breathingRoom} />
      </View>
    </KeyboardAvoidingView>
  );
};

export default BarcodeManualEntry;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    flex: 1,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
  },
  topBar: {
    marginBottom: ms(18),
  },
  backBtn: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(28),
    lineHeight: ms(32),
    marginTop: -ms(2),
    color: colors.primaryDark,
  },
  hero: {
    marginBottom: ms(32),
  },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.primaryDark,
    marginBottom: ms(10),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: ms(32),
    lineHeight: ms(38),
    letterSpacing: -0.8,
    color: colors.text,
    marginBottom: ms(10),
  },
  titleAccent: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(17),
    lineHeight: ms(25),
    color: colors.textSecondary,
    maxWidth: ms(320),
  },
  actions: {
    gap: ms(16),
  },
  inputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  placeholder: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: ms(16),
    letterSpacing: ms(1),
    color: colors.textMuted,
    zIndex: 1,
  },
  input: {
    fontFamily: fonts.medium,
    fontSize: ms(28),
    letterSpacing: ms(4),
    color: colors.text,
    textAlign: 'center',
    paddingVertical: ms(20),
    paddingHorizontal: ms(16),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  validationHint: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: colors.warning,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.error,
    textAlign: 'center',
  },
  lookupButton: {
    backgroundColor: colors.primary,
    paddingVertical: ms(16),
    paddingHorizontal: ms(32),
    borderRadius: ms(50),
    alignItems: 'center',
    minHeight: ms(54),
    justifyContent: 'center',
  },
  lookupButtonDisabled: {
    opacity: 0.4,
  },
  lookupButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
  },
  breathingRoom: {
    flex: 1,
  },
});
