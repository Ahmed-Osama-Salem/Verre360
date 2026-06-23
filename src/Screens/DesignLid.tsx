import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useMemo, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import { formatPrice, getShopProductById } from '../catalog/shopProducts';
import type { AppStackParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, mvs } from '../theme/scale';
import {
  screenStyles,
  SCREEN_HORIZONTAL_PADDING,
} from '../theme/screenStyles';
import { typography } from '../theme/typography';

type DesignLidRoute = RouteProp<AppStackParamList, 'DesignLid'>;
type Navigation = NativeStackNavigationProp<AppStackParamList, 'DesignLid'>;

type FinishOption = 'matte' | 'gloss';
type ColorOption = { id: string; label: string; hex: string };

const COLOR_OPTIONS: ColorOption[] = [
  { id: 'forest', label: 'Forest', hex: '#3d5c48' },
  { id: 'sand', label: 'Sand', hex: '#c4a882' },
  { id: 'slate', label: 'Slate', hex: '#5c6670' },
  { id: 'cream', label: 'Cream', hex: '#f5f0e8' },
];

const DesignLid = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<DesignLidRoute>();
  const insets = useSafeAreaInsets();
  const { matchedProductId, matchPercent } = route.params;

  const product = useMemo(
    () => getShopProductById(matchedProductId),
    [matchedProductId],
  );

  const [finish, setFinish] = useState<FinishOption>('matte');
  const [colorId, setColorId] = useState(COLOR_OPTIONS[0].id);

  const selectedColor =
    COLOR_OPTIONS.find(option => option.id === colorId) ?? COLOR_OPTIONS[0];

  const continueToOrder = () => {
    navigation.navigate('MainTabs', { screen: 'Orders' });
  };

  if (product == null) {
    return (
      <View style={screenStyles.screen}>
        <ScreenHeader
          title="Design your lid"
          onBack={() => navigation.goBack()}
          style={{ paddingTop: insets.top + ms(8) }}
        />
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>
            We could not load your lid design. Please scan again.
          </Text>
          <TouchableOpacity
            style={screenStyles.secondaryButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={screenStyles.secondaryButtonText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={screenStyles.screen}>
      <ScreenHeader
        title="Design your lid"
        onBack={() => navigation.goBack()}
        style={{ paddingTop: insets.top + ms(8), marginBottom: ms(12) }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + ms(32) },
        ]}
      >
        {matchPercent != null ? (
          <View style={styles.fitBadge}>
            <Text style={styles.fitBadgeText}>{matchPercent}% fit confidence</Text>
          </View>
        ) : null}

        <View style={styles.previewCard}>
          <View style={styles.previewFrame}>
            <Image
              source={product.image}
              style={styles.previewImage}
              resizeMode="cover"
            />
            <View
              style={[
                styles.colorOverlay,
                { backgroundColor: selectedColor.hex },
              ]}
            />
          </View>
          <Text style={styles.previewCaption}>
            Preview — final design options will be confirmed with you.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Finish</Text>
          <View style={styles.optionRow}>
            {(['matte', 'gloss'] as const).map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionChip,
                  finish === option && styles.optionChipActive,
                ]}
                onPress={() => setFinish(option)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.optionChipText,
                    finish === option && styles.optionChipTextActive,
                  ]}
                >
                  {option === 'matte' ? 'Matte' : 'Gloss'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Color</Text>
          <View style={styles.colorRow}>
            {COLOR_OPTIONS.map(option => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: option.hex },
                  colorId === option.id && styles.colorSwatchActive,
                ]}
                onPress={() => setColorId(option.id)}
                accessibilityLabel={option.label}
              />
            ))}
          </View>
          <Text style={styles.colorLabel}>{selectedColor.label}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Custom text</Text>
          <View style={styles.comingSoon}>
            <Text style={styles.comingSoonText}>
              Logo and engraving options coming soon.
            </Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Starting at</Text>
          <Text style={styles.priceValue}>{formatPrice(product.price)}</Text>
        </View>

        <TouchableOpacity
          style={[screenStyles.primaryButton, styles.continueButton]}
          onPress={continueToOrder}
          activeOpacity={0.88}
        >
          <Text style={screenStyles.primaryButtonText}>Continue to order</Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Your scan fit is saved. We’ll finalize design details before
          production.
        </Text>
      </ScrollView>
    </View>
  );
};

export default DesignLid;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    gap: ms(20),
  },
  fitBadge: {
    alignSelf: 'center',
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(50),
    paddingVertical: ms(8),
    paddingHorizontal: ms(18),
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  fitBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.primaryDark,
  },
  previewCard: {
    ...screenStyles.card,
    gap: ms(10),
  },
  previewFrame: {
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    height: mvs(220),
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  colorOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0.22,
  },
  previewCaption: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(18),
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    gap: ms(10),
  },
  sectionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.text,
  },
  optionRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  optionChip: {
    flex: 1,
    paddingVertical: ms(12),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  optionChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  optionChipText: {
    fontFamily: fonts.medium,
    fontSize: ms(15),
    color: colors.textSecondary,
  },
  optionChipTextActive: {
    color: colors.primaryDark,
  },
  colorRow: {
    flexDirection: 'row',
    gap: ms(12),
  },
  colorSwatch: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchActive: {
    borderColor: colors.primaryDark,
  },
  colorLabel: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  comingSoon: {
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: ms(14),
  },
  comingSoonText: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textMuted,
    lineHeight: ms(20),
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: ms(4),
  },
  priceLabel: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: colors.textSecondary,
  },
  priceValue: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    color: colors.text,
  },
  continueButton: {
    marginTop: ms(4),
  },
  footerNote: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(19),
    color: colors.textMuted,
    textAlign: 'center',
  },
  errorWrap: {
    flex: 1,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    justifyContent: 'center',
    gap: ms(16),
  },
  errorText: {
    ...typography.cardBody,
    textAlign: 'center',
  },
});
