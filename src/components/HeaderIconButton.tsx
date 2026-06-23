import React, { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { ms } from '../theme/scale';

type HeaderIconButtonProps = {
  onPress?: () => void;
  accessibilityLabel: string;
  children: ReactNode;
};

const HeaderIconButton = ({
  onPress,
  accessibilityLabel,
  children,
}: HeaderIconButtonProps) => (
  <Pressable
    onPress={onPress}
    style={styles.button}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
  >
    {children}
  </Pressable>
);

export default HeaderIconButton;

const styles = StyleSheet.create({
  button: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
