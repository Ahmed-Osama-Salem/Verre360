import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms, mvs } from '../../theme/scale';
import { typography } from '../../theme/typography';

type BarcodeHeroCardProps = {
  imageUrl?: string | null;
  name: string;
  brand?: string;
  meta?: string | null;
  badge: string;
  badgeVariant: 'matched' | 'new';
  sizeLabel?: string | null;
  body?: string | null;
  barcode: string;
};

const BarcodeHeroCard = ({
  imageUrl,
  name,
  brand,
  meta,
  badge,
  badgeVariant,
  sizeLabel,
  body,
  barcode,
}: BarcodeHeroCardProps) => (
  <View style={styles.card}>
    {imageUrl ? (
      <View style={styles.imageFrame}>
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="contain" />
      </View>
    ) : null}

    <View
      style={[
        styles.badge,
        badgeVariant === 'matched' ? styles.badgeMatched : styles.badgeNew,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          badgeVariant === 'matched' ? styles.badgeTextMatched : styles.badgeTextNew,
        ]}
      >
        {badge}
      </Text>
    </View>

    {sizeLabel ? (
      <Text style={styles.sizeLabel}>{sizeLabel}</Text>
    ) : null}

    <Text style={styles.name}>{name}</Text>
    {brand ? <Text style={styles.brand}>{brand}</Text> : null}
    {meta ? <Text style={styles.meta}>{meta}</Text> : null}
    {body ? <Text style={styles.body}>{body}</Text> : null}

    <Text style={styles.barcodeLabel}>Barcode</Text>
    <Text style={styles.barcodeValue}>{barcode}</Text>
  </View>
);

export default BarcodeHeroCard;

const styles = StyleSheet.create({
  card: {
    gap: ms(4),
  },
  imageFrame: {
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginBottom: ms(12),
    minHeight: mvs(180),
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: mvs(200),
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    paddingVertical: ms(8),
    marginBottom: ms(8),
    borderWidth: 1,
  },
  badgeMatched: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primaryLight,
  },
  badgeNew: {
    backgroundColor: colors.warningMuted,
    borderColor: colors.warning,
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    lineHeight: ms(18),
  },
  badgeTextMatched: {
    color: colors.primaryDark,
  },
  badgeTextNew: {
    color: '#8A6B12',
  },
  sizeLabel: {
    fontFamily: fonts.bold,
    fontSize: ms(32),
    lineHeight: ms(38),
    color: colors.primaryDark,
    marginBottom: ms(4),
  },
  name: {
    ...typography.sectionTitle,
    marginBottom: ms(4),
  },
  brand: {
    fontFamily: fonts.medium,
    fontSize: ms(16),
    color: colors.textSecondary,
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.textMuted,
    marginTop: ms(2),
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    marginTop: ms(10),
  },
  barcodeLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: colors.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: ms(16),
    marginBottom: ms(2),
  },
  barcodeValue: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: colors.textSecondary,
  },
});
