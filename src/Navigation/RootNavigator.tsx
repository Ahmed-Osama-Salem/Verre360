import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AppStack from './AppStack';
import Launch from '../Screens/Launch';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const RootNavigator = () => (
  <NavigationContainer>
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="Launch"
    >
      <Stack.Screen name="Launch" component={Launch} />
      <Stack.Screen name="App" component={AppStack} />
    </Stack.Navigator>
  </NavigationContainer>
);

export default RootNavigator;
