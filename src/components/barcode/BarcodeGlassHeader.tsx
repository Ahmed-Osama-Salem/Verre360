import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';

type BarcodeGlassHeaderProps = {
  title: string;
  subtitle?: string;
  topInset: number;
  onBack: () => void;
};

const BarcodeGlassHeader = ({
  title,
  subtitle,
  topInset,
  onBack,
}: BarcodeGlassHeaderProps) => (
  <View style={[styles.wrap, { paddingTop: topInset + ms(8) }]}>
    <View style={styles.panel}>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={onBack}
          accessibilityLabel="Go back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.88}
          style={styles.backBtn}
        >
          <Text style={styles.backChevron}>‹</Text>
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.backBtnSpacer} />
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  </View>
);

export default BarcodeGlassHeader;

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: ms(16),
  },
  panel: {
    backgroundColor: colors.white,
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingHorizontal: ms(10),
    paddingVertical: ms(10),
    gap: ms(8),
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.1,
    shadowRadius: ms(6),
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: ms(44),
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(2),
    minHeight: ms(40),
    paddingHorizontal: ms(10),
    paddingVertical: ms(6),
    borderRadius: ms(20),
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  backBtnSpacer: {
    minWidth: ms(72),
  },
  backChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(24),
    lineHeight: ms(28),
    marginTop: -ms(2),
    color: colors.primaryDark,
  },
  backLabel: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.primaryDark,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: ms(17),
    textAlign: 'center',
    color: colors.primaryDark,
    paddingHorizontal: ms(8),
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    lineHeight: ms(20),
    textAlign: 'center',
    paddingHorizontal: ms(12),
    color: colors.textSecondary,
  },
});
