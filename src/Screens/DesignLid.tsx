import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { formatPrice, getShopProductById } from '../catalog/shopProducts';
import type { AppStackParamList } from '../Navigation/types';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import {
  premiumFadeIn,
  premiumFadeInUp,
  pressScaleIn,
  pressScaleOut,
} from '../theme/motion';
import { ms, mvs } from '../theme/scale';
import { SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';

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

/**
 * Design your lid — same premium language as hub / confirm.
 * Preview → finish → color → order CTA.
 */
const DesignLid = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<DesignLidRoute>();
  const insets = useSafeAreaInsets();
  const { matchedProductId, matchPercent } = route.params;
  const ctaScale = useSharedValue(1);

  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  const product = useMemo(
    () => getShopProductById(matchedProductId),
    [matchedProductId],
  );

  const [finish, setFinish] = useState<FinishOption>('matte');
  const [colorId, setColorId] = useState(COLOR_OPTIONS[0].id);

  const selectedColor =
    COLOR_OPTIONS.find(option => option.id === colorId) ?? COLOR_OPTIONS[0];

  const continueToOrder = useCallback(() => {
    navigation.navigate('MainTabs', { screen: 'Orders' });
  }, [navigation]);

  if (product == null) {
    return (
      <View
        style={[
          styles.screen,
          {
            paddingTop: insets.top + ms(16),
            paddingBottom: insets.bottom + ms(28),
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.backChevron}>‹</Text>
        </Pressable>
        <View style={styles.errorWrap}>
          <Text style={styles.errorTitle}>{SCAN_GUIDE_COPY.designErrorTitle}</Text>
          <Text style={styles.errorBody}>{SCAN_GUIDE_COPY.designErrorBody}</Text>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.secondaryButton}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>
              {SCAN_GUIDE_COPY.designGoBack}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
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
          <Text style={styles.eyebrow}>{SCAN_GUIDE_COPY.designEyebrow}</Text>
          <Text style={styles.title} accessibilityRole="header">
            Design your <Text style={styles.titleAccent}>lid</Text>
          </Text>
          <Text style={styles.subtitle}>{SCAN_GUIDE_COPY.designSubtitle}</Text>
        </Animated.View>

        <Animated.View entering={premiumFadeInUp(80)} style={styles.previewCard}>
          {matchPercent != null ? (
            <View style={styles.fitBadge}>
              <Text style={styles.fitBadgeText}>
                {SCAN_GUIDE_COPY.designFitBadge(matchPercent)}
              </Text>
            </View>
          ) : null}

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

          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.previewCaption}>
            {SCAN_GUIDE_COPY.designPreviewCaption}
          </Text>
        </Animated.View>

        <Animated.View entering={premiumFadeInUp(140)} style={styles.options}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {SCAN_GUIDE_COPY.designFinishTitle}
            </Text>
            <View style={styles.optionRow}>
              {(['matte', 'gloss'] as const).map(option => {
                const active = finish === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setFinish(option)}
                    style={[styles.optionChip, active && styles.optionChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={
                      option === 'matte'
                        ? SCAN_GUIDE_COPY.designFinishMatte
                        : SCAN_GUIDE_COPY.designFinishGloss
                    }
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        active && styles.optionChipTextActive,
                      ]}
                    >
                      {option === 'matte'
                        ? SCAN_GUIDE_COPY.designFinishMatte
                        : SCAN_GUIDE_COPY.designFinishGloss}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {SCAN_GUIDE_COPY.designColorTitle}
            </Text>
            <View style={styles.colorRow}>
              {COLOR_OPTIONS.map(option => {
                const active = colorId === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setColorId(option.id)}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: option.hex },
                      active && styles.colorSwatchActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={option.label}
                  />
                );
              })}
            </View>
            <Text style={styles.colorLabel}>{selectedColor.label}</Text>
          </View>

          <View style={styles.comingSoon}>
            <Text style={styles.comingSoonLabel}>
              {SCAN_GUIDE_COPY.designCustomTitle}
            </Text>
            <Text style={styles.comingSoonText}>
              {SCAN_GUIDE_COPY.designCustomBody}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={premiumFadeInUp(200)} style={styles.footer}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>
              {SCAN_GUIDE_COPY.designPriceLabel}
            </Text>
            <Text style={styles.priceValue}>
              {formatPrice(product.price)}
            </Text>
          </View>

          <Animated.View style={ctaAnimStyle}>
            <Pressable
              onPress={continueToOrder}
              onPressIn={() => pressScaleIn(ctaScale)}
              onPressOut={() => pressScaleOut(ctaScale)}
              style={styles.primaryButton}
              accessibilityRole="button"
              accessibilityLabel={SCAN_GUIDE_COPY.designContinue}
            >
              <Text style={styles.primaryButtonText}>
                {SCAN_GUIDE_COPY.designContinue}
              </Text>
            </Pressable>
          </Animated.View>

          <Text style={styles.footerNote}>{SCAN_GUIDE_COPY.designFooterNote}</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

export default DesignLid;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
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
    marginBottom: ms(28),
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
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
    padding: ms(18),
    gap: ms(12),
    marginBottom: ms(24),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.06,
    shadowRadius: ms(20),
    elevation: 4,
  },
  fitBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(50),
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
  },
  fitBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: colors.primaryDark,
  },
  previewFrame: {
    borderRadius: ms(18),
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
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    lineHeight: ms(24),
    color: colors.text,
  },
  previewCaption: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    lineHeight: ms(18),
    color: colors.textSecondary,
  },
  options: {
    gap: ms(22),
    marginBottom: ms(28),
  },
  section: {
    gap: ms(12),
  },
  sectionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.text,
  },
  optionRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  optionChip: {
    flex: 1,
    paddingVertical: ms(14),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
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
    fontFamily: fonts.semiBold,
  },
  colorRow: {
    flexDirection: 'row',
    gap: ms(12),
  },
  colorSwatch: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(24),
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorSwatchActive: {
    borderColor: colors.primaryDark,
  },
  colorLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
  comingSoon: {
    borderRadius: ms(18),
    backgroundColor: colors.surfaceMuted,
    paddingVertical: ms(16),
    paddingHorizontal: ms(16),
    gap: ms(4),
  },
  comingSoonLabel: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.text,
  },
  comingSoonText: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    lineHeight: ms(20),
    color: colors.textMuted,
  },
  footer: {
    gap: ms(14),
    marginTop: 'auto',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: colors.textSecondary,
  },
  priceValue: {
    fontFamily: fonts.bold,
    fontSize: ms(24),
    letterSpacing: -0.4,
    color: colors.text,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: ms(16),
    paddingHorizontal: ms(32),
    borderRadius: ms(50),
    alignItems: 'center',
    minHeight: ms(54),
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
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
    justifyContent: 'center',
    gap: ms(12),
  },
  errorTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(20),
    color: colors.text,
    textAlign: 'center',
  },
  errorBody: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: ms(8),
  },
  secondaryButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: ms(50),
    paddingVertical: ms(14),
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.primaryDark,
  },
});
