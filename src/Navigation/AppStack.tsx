import ScanResult from '../Screens/ScanResult';
import DesignLid from '../Screens/DesignLid';
import MainTabs from './MainTabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

const AppStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="ScanResult" component={ScanResult} />
      <Stack.Screen name="DesignLid" component={DesignLid} />
    </Stack.Navigator>
  );
};

export default AppStack;
