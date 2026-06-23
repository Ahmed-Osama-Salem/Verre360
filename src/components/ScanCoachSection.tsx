import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanCoachSectionProps = {
  step: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

const ScanCoachSection = ({
  step,
  title,
  subtitle,
  children,
}: ScanCoachSectionProps) => (
  <View style={styles.wrap}>
    <View style={styles.header}>
      <View style={styles.stepPill}>
        <Text style={styles.stepPillText}>Step {step}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {children}
  </View>
);

export default ScanCoachSection;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: ms(16),
  },
  header: {
    marginBottom: ms(12),
    gap: ms(4),
  },
  stepPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingVertical: ms(4),
    paddingHorizontal: ms(10),
    borderRadius: ms(20),
  },
  stepPillText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.white,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    color: colors.text,
    lineHeight: ms(24),
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: colors.textSecondary,
    lineHeight: ms(18),
  },
});
