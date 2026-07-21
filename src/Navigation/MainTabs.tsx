import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Home from '../Screens/Home';
import ScanFlowStack from './ScanFlowStack';
import Orders from '../Screens/Orders';
import Shop from '../Screens/Shop';
import Account from '../Screens/Account';
import type { MainTabParamList } from './types';

const Stack = createNativeStackNavigator<MainTabParamList>();

/**
 * Guided-funnel container. Formerly a bottom-tab navigator; the tab bar was
 * removed for the single-purpose flow, so this is now a plain stack that opens
 * directly on the scan/identify flow ("Scan").
 *
 * Home / Orders / Shop / Account stay registered so existing navigate() targets
 * still resolve (and so they can be surfaced again later behind a menu), but
 * they are off the critical path — nothing on the funnel routes into them.
 */
const MainTabs = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="Scan"
    >
      <Stack.Screen name="Scan" component={ScanFlowStack} />
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen name="Orders" component={Orders} />
      <Stack.Screen name="Shop" component={Shop} />
      <Stack.Screen name="Account" component={Account} />
    </Stack.Navigator>
  );
};

export default MainTabs;
