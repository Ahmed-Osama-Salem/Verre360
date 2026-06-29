import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';

type BarcodeLookupStatusProps = {
  message: string;
  loading?: boolean;
  variant?: 'default' | 'error' | 'success';
};

const BarcodeLookupStatus = ({
  message,
  loading = false,
  variant = 'default',
}: BarcodeLookupStatusProps) => (
  <View style={styles.pill}>
    {loading ? (
      <ActivityIndicator
        color={variant === 'error' ? colors.error : colors.primary}
        style={styles.spinner}
        size="small"
      />
    ) : null}
    <Text
      style={[
        styles.text,
        variant === 'error' ? styles.textError : styles.textDefault,
      ]}
    >
      {message}
    </Text>
  </View>
);

export default BarcodeLookupStatus;

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: ms(18),
    paddingVertical: ms(12),
    borderRadius: ms(50),
    maxWidth: '90%',
    gap: ms(8),
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.1,
    shadowRadius: ms(6),
    elevation: 3,
  },
  spinner: {
    marginRight: ms(2),
  },
  text: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: ms(14),
    lineHeight: ms(20),
    textAlign: 'center',
  },
  textDefault: {
    color: colors.primaryDark,
  },
  textError: {
    color: colors.error,
  },
});
