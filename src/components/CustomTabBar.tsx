import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TabBarIcon from './TabBarIcon';
import type { MainTabParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { ms } from '../theme/scale';
import { typography } from '../theme/typography';

const TAB_ACTIVE = colors.primary;
const TAB_INACTIVE = colors.textMuted;
const SCAN_ROUTE = 'Scan';

type TabRouteName = keyof MainTabParamList;
type SideTabIcon = 'home' | 'orders' | 'shop' | 'account';

const LEFT_TABS: {
  name: TabRouteName;
  label: string;
  icon: SideTabIcon;
}[] = [
  { name: 'Home', label: 'Home', icon: 'home' },
  { name: 'Orders', label: 'Orders', icon: 'orders' },
];

const RIGHT_TABS: {
  name: TabRouteName;
  label: string;
  icon: SideTabIcon;
}[] = [
  { name: 'Shop', label: 'Shop', icon: 'shop' },
  { name: 'Account', label: 'Account', icon: 'account' },
];

const CustomTabBar = ({ state, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];

  if (activeRoute.name === SCAN_ROUTE) {
    return null;
  }

  const navigateTab = (name: TabRouteName) => {
    const routeIndex = state.routes.findIndex(r => r.name === name);
    if (routeIndex < 0) {
      return;
    }
    const route = state.routes[routeIndex];
    const isFocused = state.index === routeIndex;

    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(name);
    }
  };

  const openScan = () => {
    const scanIndex = state.routes.findIndex(r => r.name === SCAN_ROUTE);
    if (scanIndex < 0) {
      return;
    }
    const route = state.routes[scanIndex];
    const isFocused = state.index === scanIndex;

    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(SCAN_ROUTE);
    }
  };

  const isTabFocused = (name: TabRouteName) =>
    state.routes[state.index]?.name === name;

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, ms(10)) },
      ]}
    >
      <View style={styles.bar}>
        <View style={styles.sideGroup}>
          {LEFT_TABS.map(tab => (
            <TabItem
              key={tab.name}
              label={tab.label}
              icon={tab.icon}
              focused={isTabFocused(tab.name)}
              onPress={() => navigateTab(tab.name)}
            />
          ))}
        </View>

        <View style={styles.scanSlot}>
          <Pressable
            onPress={openScan}
            style={({ pressed }) => [
              styles.scanButton,
              pressed && styles.scanButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Scan lid"
          >
            <TabBarIcon name="scan" color="#fff" size={ms(28)} />
          </Pressable>
          <Text style={[styles.scanLabel, typography.tabLabel]}>Scan</Text>
        </View>

        <View style={styles.sideGroup}>
          {RIGHT_TABS.map(tab => (
            <TabItem
              key={tab.name}
              label={tab.label}
              icon={tab.icon}
              focused={isTabFocused(tab.name)}
              onPress={() => navigateTab(tab.name)}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

type TabItemProps = {
  label: string;
  icon: SideTabIcon;
  focused: boolean;
  onPress: () => void;
};

const TabItem = ({ label, icon, focused, onPress }: TabItemProps) => {
  const color = focused ? TAB_ACTIVE : TAB_INACTIVE;

  return (
    <Pressable
      onPress={onPress}
      style={styles.tabItem}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <TabBarIcon name={icon} color={color} size={ms(20)} />
      <Text
        style={[styles.tabLabel, typography.tabLabel, { color }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
};

export default CustomTabBar;

const SCAN_BUTTON_SIZE = ms(64);

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    // paddingTop: ms(8),
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    // minHeight: vs(56),
    paddingHorizontal: ms(2),
  },
  sideGroup: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'flex-end',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: ms(4),
    gap: ms(3),
    minWidth: ms(56),
  },
  tabLabel: {
    marginBottom: 0,
    fontSize: ms(10),
  },
  scanSlot: {
    width: SCAN_BUTTON_SIZE + ms(8),
    alignItems: 'center',
    marginTop: -ms(26),
  },
  scanButton: {
    width: SCAN_BUTTON_SIZE,
    height: SCAN_BUTTON_SIZE,
    borderRadius: SCAN_BUTTON_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: ms(4),
    borderColor: colors.surface,
    ...Platform.select({
      ios: {
        shadowColor: '#3d5c48',
        shadowOffset: { width: 0, height: ms(6) },
        shadowOpacity: 0.35,
        shadowRadius: ms(10),
      },
      android: {
        elevation: 10,
      },
    }),
  },
  scanButtonPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.96 }],
  },
  scanLabel: {
    color: TAB_ACTIVE,
    marginTop: ms(6),
    fontFamily: typography.tabLabel.fontFamily,
    fontSize: ms(10),
  },
});
