import React, { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, s } from '../theme/scale';
import { screenStyles } from '../theme/screenStyles';

type ScreenHeaderProps = {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  style?: ViewStyle;
};

const ScreenHeader = ({ title, onBack, right, style }: ScreenHeaderProps) => {
  if (onBack) {
    return (
      <View style={[styles.row, style]}>
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
        >
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={[styles.centeredTitle, screenStyles.screenTitle]} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.sideSpacer}>{right}</View>
      </View>
    );
  }

  return (
    <View style={[styles.row, style]}>
      <Text style={[screenStyles.screenTitle, styles.mainTitle]} numberOfLines={1}>
        {title}
      </Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
};

export default ScreenHeader;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ms(18),
    paddingHorizontal: s(20),
    minHeight: ms(44),
  },
  mainTitle: {
    flex: 1,
  },
  centeredTitle: {
    flex: 1,
    fontSize: ms(22),
    textAlign: 'center',
    letterSpacing: 0,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    marginLeft: ms(12),
  },
  backButton: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(8),
  },
  backIcon: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    color: colors.text,
    lineHeight: ms(26),
  },
  sideSpacer: {
    width: ms(40),
    alignItems: 'flex-end',
  },
});
