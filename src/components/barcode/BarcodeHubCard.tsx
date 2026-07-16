import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { ms } from '../../theme/scale';
import { screenStyles } from '../../theme/screenStyles';

type BarcodeHubCardProps = {
  title: string;
  body: string;
  icon: React.ReactNode;
  onPress: () => void;
};

const BarcodeHubCard = ({
  title,
  body,
  icon,
  onPress,
}: BarcodeHubCardProps) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
    accessibilityRole="button"
  >
    <View style={styles.card}>
      <View style={styles.iconWrap}>{icon}</View>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
      {/* <Text style={styles.chevron}>›</Text> */}
    </View>
  </Pressable>
);

export default BarcodeHubCard;

const styles = StyleSheet.create({
  pressable: {
    width: '100%',
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.95 }],
  },
  card: {
    ...screenStyles.card,
    // flexDirection: 'row',
    alignItems: 'center',
    padding: ms(18),
    gap: ms(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.04,
    shadowRadius: ms(8),
    elevation: 1,
  },
  iconWrap: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(14),
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: ms(4),
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(18),
    lineHeight: ms(22),
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    lineHeight: ms(20),
    color: colors.textSecondary,
    textAlign: 'center',
  },
  chevron: {
    fontFamily: fonts.regular,
    fontSize: ms(26),
    lineHeight: ms(28),
    color: colors.primaryDark,
    marginTop: -ms(2),
  },
});
