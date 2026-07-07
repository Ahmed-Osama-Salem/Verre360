import type { NavigatorScreenParams } from '@react-navigation/native';
import type { ProductBarcodeLookupResult } from '../api/productBarcodeLookup';
import type { ProductScanSession } from '../types/productScanSession';
import type { CircleScanResult } from '../vision/circleAnalyzer';

export type MainTabParamList = {
  Home: undefined;
  Scan: undefined;
  Orders: undefined;
  Shop: { highlightProductId?: string } | undefined;
  Account: undefined;
};

export type ScanFlowParamList = {
  BarcodeHub: undefined;
  BarcodeScan: undefined;
  BarcodeManualEntry: undefined;
  ProductConfirm: ProductBarcodeLookupResult;
  CameraScan:
    | {
        productSession?: ProductScanSession;
      }
    | undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ScanResult: {
    filePath: string;
    result: CircleScanResult;
    productSession?: ProductScanSession;
    debugLog?: string;
  };
  DesignLid: {
    matchedProductId: string;
    matchPercent?: number;
  };
};

export type RootStackParamList = {
  Onboarding: undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
