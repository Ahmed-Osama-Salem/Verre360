import React, { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, s } from '../theme/scale';
import { screenStyles } from '../theme/screenStyles';

type ScreenHeaderProps = {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
};

const ScreenHeader = ({
  title,
  onBack,
  right,
  style,
  titleStyle,
}: ScreenHeaderProps) => {
  if (onBack) {
    return (
      <View style={[styles.row, style]}>
        <View style={styles.sideSpacer}>
          <Pressable
            onPress={onBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          >
            <Text style={styles.backChevron}>‹</Text>
          </Pressable>
        </View>
        <Text
          style={[styles.centeredTitle, screenStyles.screenTitle, titleStyle]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <View style={[styles.sideSpacer, styles.sideSpacerRight]}>{right}</View>
      </View>
    );
  }

  return (
    <View style={[styles.row, style]}>
      <Text
        style={[screenStyles.screenTitle, styles.mainTitle]}
        numberOfLines={1}
      >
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(2),
    minHeight: ms(40),
    minWidth: ms(40),
    justifyContent: 'center',
    paddingHorizontal: ms(10),
    paddingVertical: ms(6),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    backgroundColor: colors.primaryMuted,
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
    fontSize: ms(15),
    color: colors.primaryDark,
  },
  sideSpacer: {
    minWidth: ms(72),
    alignItems: 'flex-start',
  },
  sideSpacerRight: {
    alignItems: 'flex-end',
  },
});
