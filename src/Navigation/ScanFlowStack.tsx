import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BarcodeHub from '../Screens/BarcodeHub';
import BarcodeScan from '../Screens/BarcodeScan';
import BarcodeManualEntry from '../Screens/BarcodeManualEntry';
import ProductConfirm from '../Screens/ProductConfirm';
import CameraScan from '../Screens/CameraScan';
import type { ScanFlowParamList } from './types';

const Stack = createNativeStackNavigator<ScanFlowParamList>();

const ScanFlowStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="BarcodeHub"
    >
      <Stack.Screen name="BarcodeHub" component={BarcodeHub} />
      <Stack.Screen name="BarcodeScan" component={BarcodeScan} />
      <Stack.Screen name="BarcodeManualEntry" component={BarcodeManualEntry} />
      <Stack.Screen name="ProductConfirm" component={ProductConfirm} />
      <Stack.Screen name="CameraScan" component={CameraScan} />
    </Stack.Navigator>
  );
};

export default ScanFlowStack;
