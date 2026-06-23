import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import type { MainTabParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { typography } from '../theme/typography';

type Navigation = BottomTabNavigationProp<MainTabParamList, 'Account'>;

const MENU_ITEMS = [
  { id: 'orders', label: 'Order history', hint: 'View past reorders' },
  { id: 'shop', label: 'Shop', hint: 'Browse sustainable glassware' },
  { id: 'scan', label: 'Scan a lid', hint: 'Measure and match sizes' },
] as const;

const Account = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();

  const onMenuPress = (id: (typeof MENU_ITEMS)[number]['id']) => {
    if (id === 'orders') {
      navigation.navigate('Orders');
    } else if (id === 'shop') {
      navigation.navigate('Shop');
    } else {
      navigation.navigate('Scan');
    }
  };

  return (
    <View style={screenStyles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: insets.bottom + ms(24),
          },
        ]}
      >
        <ScreenHeader title="Account" style={styles.header} />

        <View style={[screenStyles.card, styles.profileCard]}>
          <Image
            source={require('../Assets/images/verre_logo.png')}
            style={styles.avatar}
            resizeMode="contain"
          />
          <Text style={styles.profileName}>Guest</Text>
          <Text style={styles.profileEmail}>Sign in to sync orders</Text>
        </View>

        <Text style={screenStyles.sectionEyebrow}>Quick links</Text>
        <View style={styles.menu}>
          {MENU_ITEMS.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => onMenuPress(item.id)}
              style={({ pressed }) => [
                styles.menuRow,
                index === 0 && styles.menuRowFirst,
                index === MENU_ITEMS.length - 1 && styles.menuRowLast,
                pressed && styles.menuRowPressed,
              ]}
              accessibilityRole="button"
            >
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuHint}>{item.hint}</Text>
              </View>
              <Text style={styles.menuChevron}>›</Text>
            </Pressable>
          ))}
        </View>

        <View style={[screenStyles.card, styles.aboutCard]}>
          <Text style={styles.aboutTitle}>Verre 360</Text>
          <Text style={styles.aboutBody}>
            Identify thin-line glass lids, match catalog sizes from 45–105 mm,
            and reorder sustainably.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default Account;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: 0,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: ms(24),
  },
  avatar: {
    width: ms(72),
    height: ms(72),
    marginBottom: ms(12),
  },
  profileName: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    color: colors.text,
    marginBottom: ms(4),
  },
  profileEmail: {
    ...typography.sectionSubtitle,
    fontSize: ms(15),
  },
  menu: {
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    marginBottom: ms(24),
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: ms(16),
    paddingHorizontal: ms(18),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  menuRowFirst: {
    borderTopWidth: 0,
  },
  menuRowLast: {},
  menuRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  menuText: {
    flex: 1,
  },
  menuLabel: {
    ...typography.stepTitle,
    marginBottom: ms(2),
  },
  menuHint: {
    ...typography.cardBody,
    fontSize: ms(14),
  },
  menuChevron: {
    fontFamily: fonts.regular,
    fontSize: ms(24),
    color: colors.textMuted,
    marginLeft: ms(8),
  },
  aboutCard: {
    marginBottom: ms(8),
  },
  aboutTitle: {
    ...typography.cardTitle,
    marginBottom: ms(8),
  },
  aboutBody: {
    ...typography.cardBody,
  },
});
