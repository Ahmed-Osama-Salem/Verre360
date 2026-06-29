import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ProductBarcodeLookupResult } from '../api/productBarcodeLookup';
import type {
  AppStackParamList,
  MainTabParamList,
  ScanFlowParamList,
} from '../Navigation/types';

export type BarcodeLookupNavigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList>,
    NativeStackNavigationProp<AppStackParamList>
  >
>;

/** After barcode lookup, show product details before ordering or lid scan. */
export function navigateAfterBarcodeLookup(
  navigation: BarcodeLookupNavigation,
  lookup: ProductBarcodeLookupResult,
): void {
  navigation.replace('ProductConfirm', lookup);
}
