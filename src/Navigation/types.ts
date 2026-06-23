import type { NavigatorScreenParams } from '@react-navigation/native';
import type { CircleScanResult } from '../vision/circleAnalyzer';

export type MainTabParamList = {
  Home: undefined;
  Scan: undefined;
  Orders: undefined;
  Shop: { highlightProductId?: string } | undefined;
  Account: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ScanResult: {
    filePath: string;
    result: CircleScanResult;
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
