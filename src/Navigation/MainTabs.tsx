import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Home from '../Screens/Home';
import ScanFlowStack from './ScanFlowStack';
import Orders from '../Screens/Orders';
import Shop from '../Screens/Shop';
import Account from '../Screens/Account';
import CustomTabBar from '../components/CustomTabBar';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

function TabBar(props: BottomTabBarProps) {
  return <CustomTabBar {...props} />;
}

const MainTabs = () => {
  return (
    <Tab.Navigator
      tabBar={TabBar}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
      }}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Orders" component={Orders} />
      <Tab.Screen name="Scan" component={ScanFlowStack} />
      <Tab.Screen name="Shop" component={Shop} />
      <Tab.Screen name="Account" component={Account} />
    </Tab.Navigator>
  );
};

export default MainTabs;
