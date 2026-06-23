import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export type ScanCoachStepItem = {
  number: number;
  title: string;
  body?: string;
};

type ScanCoachStepListProps = {
  steps: readonly ScanCoachStepItem[];
  compact?: boolean;
};

const ScanCoachStepList = ({ steps, compact = false }: ScanCoachStepListProps) => (
  <View style={[styles.list, compact && styles.listCompact]}>
    {steps.map(step => (
      <View key={step.number} style={styles.row}>
        <View style={styles.numberBadge}>
          <Text style={styles.numberText}>{step.number}</Text>
        </View>
        <View style={styles.copy}>
          <Text style={[styles.title, compact && styles.titleCompact]}>
            {step.title}
          </Text>
          {step.body ? <Text style={styles.body}>{step.body}</Text> : null}
        </View>
      </View>
    ))}
  </View>
);

export default ScanCoachStepList;

const styles = StyleSheet.create({
  list: {
    gap: ms(10),
  },
  listCompact: {
    gap: ms(8),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(12),
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(14),
    paddingVertical: ms(12),
    paddingHorizontal: ms(12),
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  numberBadge: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: ms(4),
    elevation: 2,
  },
  numberText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.white,
    lineHeight: ms(18),
  },
  copy: {
    flex: 1,
    gap: ms(2),
    paddingTop: ms(2),
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.text,
    lineHeight: ms(19),
  },
  titleCompact: {
    fontSize: ms(13),
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: colors.textSecondary,
    lineHeight: ms(17),
  },
});
