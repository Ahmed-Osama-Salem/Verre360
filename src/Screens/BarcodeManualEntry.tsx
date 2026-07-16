import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BarcodeProgressStrip from '../components/barcode/BarcodeProgressStrip';
import ScreenHeader from '../components/ScreenHeader';
import { lookupProductBarcode } from '../api/productBarcodeLookup';
import { isValidBarcode, normalizeBarcode } from '../api/normalizeBarcode';
import {
  navigateAfterBarcodeLookup,
  type BarcodeLookupNavigation,
} from '../utils/navigateAfterBarcodeLookup';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { typography } from '../theme/typography';

type Navigation = BarcodeLookupNavigation;

const BarcodeManualEntry = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const [value, setValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalized = useMemo(() => normalizeBarcode(value), [value]);
  const isValid = isValidBarcode(normalized);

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
      style={screenStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader
        title={SCAN_GUIDE_COPY.barcodeManualTitle}
        onBack={() => navigation.goBack()}
        style={{ paddingTop: insets.top + ms(8), marginBottom: ms(12) }}
      />

      <View style={[styles.body, { paddingBottom: insets.bottom + ms(24) }]}>
        {/* <BarcodeProgressStrip activeIndex={0} /> */}

        <Text style={styles.subtitle}>
          {SCAN_GUIDE_COPY.barcodeManualSubtitle}
        </Text>

        <TextInput
          style={styles.input}
          value={value}
          onChangeText={text => {
            setValue(text.replace(/[^\d]/g, ''));
            setError(null);
          }}
          placeholder={SCAN_GUIDE_COPY.barcodeManualPlaceholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={13}
          autoFocus
          editable={!isLoading}
        />

        {value.length > 0 && !isValid ? (
          <Text style={styles.validationHint}>
            {SCAN_GUIDE_COPY.barcodeManualInvalid}
          </Text>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[
            screenStyles.primaryButton,
            styles.lookupButton,
            (!isValid || isLoading) && styles.lookupButtonDisabled,
          ]}
          onPress={() => void handleLookup()}
          disabled={!isValid || isLoading}
          activeOpacity={0.88}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={screenStyles.primaryButtonText}>
              {SCAN_GUIDE_COPY.barcodeManualLookup}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => navigation.navigate('BarcodeScan')}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          <Text style={styles.linkText}>
            {SCAN_GUIDE_COPY.barcodeManualScanInstead}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

export default BarcodeManualEntry;

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    gap: ms(16),
  },
  subtitle: {
    ...typography.sectionSubtitle,
    marginTop: ms(4),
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
    marginTop: ms(8),
  },
  lookupButtonDisabled: {
    opacity: 0.45,
  },
  linkButton: {
    alignSelf: 'center',
    paddingVertical: ms(12),
  },
  linkText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
});
