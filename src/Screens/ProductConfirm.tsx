import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { CompositeNavigationProp, RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BarcodeHeroCard from '../components/barcode/BarcodeHeroCard';
import BarcodeProgressStrip from '../components/barcode/BarcodeProgressStrip';
import ScreenHeader from '../components/ScreenHeader';
import { getRecommendationForSizeCode } from '../catalog/lidCatalog';
import { computeMatchPercent } from '../catalog/matchResultFormat';
import type {
  AppStackParamList,
  MainTabParamList,
  ScanFlowParamList,
} from '../Navigation/types';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';

type Route = RouteProp<ScanFlowParamList, 'ProductConfirm'>;
type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'ProductConfirm'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList>,
    NativeStackNavigationProp<AppStackParamList>
  >
>;

const ProductConfirm = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const { session, inventory, openFoodFacts } = route.params;

  const isKnown = inventory.found;

  const displayName = useMemo(() => {
    if (openFoodFacts.found && openFoodFacts.product.productName) {
      return openFoodFacts.product.productName;
    }
    if (session.inventoryProductName) {
      return session.inventoryProductName;
    }
    return session.barcode;
  }, [openFoodFacts, session]);

  const displayBrand = useMemo(() => {
    if (openFoodFacts.found && openFoodFacts.product.brands) {
      return openFoodFacts.product.brands;
    }
    return session.inventoryBrand ?? '';
  }, [openFoodFacts, session]);

  const imageUrl =
    openFoodFacts.found ? openFoodFacts.product.imageUrl : null;

  const offMissLine =
    !openFoodFacts.found ? SCAN_GUIDE_COPY.productConfirmOffUnavailable : null;

  const goToDesignLid = () => {
    if (!inventory.found) {
      return;
    }
    const recommendation = getRecommendationForSizeCode(inventory.sizeCode);
    if (recommendation == null) {
      return;
    }
    const matchPercent = computeMatchPercent(recommendation.absDeltaMm, false);
    navigation.navigate('DesignLid', {
      matchedProductId: recommendation.product.id,
      matchPercent,
    });
  };

  const goToValidationScan = () => {
    navigation.navigate('CameraScan', {
      productSession: {
        ...session,
        flowMode: 'validation',
      },
    });
  };

  const goToDiscoveryScan = () => {
    navigation.navigate('CameraScan', {
      productSession: {
        ...session,
        flowMode: 'discovery',
      },
    });
  };

  return (
    <View style={screenStyles.screen}>
      <ScreenHeader
        title={SCAN_GUIDE_COPY.productConfirmTitle}
        onBack={() => navigation.goBack()}
        style={{ paddingTop: insets.top + ms(8), marginBottom: ms(12) }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + ms(120) },
        ]}
      >
        <BarcodeProgressStrip activeIndex={1} />

        <View style={screenStyles.card}>
          <BarcodeHeroCard
            imageUrl={imageUrl}
            name={displayName}
            brand={displayBrand || undefined}
            meta={
              openFoodFacts.found && openFoodFacts.product.quantity
                ? openFoodFacts.product.quantity
                : offMissLine
            }
            badge={
              isKnown
                ? SCAN_GUIDE_COPY.productConfirmMatchedBadge
                : SCAN_GUIDE_COPY.productConfirmNewBadge
            }
            badgeVariant={isKnown ? 'matched' : 'new'}
            sizeLabel={
              isKnown
                ? SCAN_GUIDE_COPY.productConfirmSizeLabel(inventory.sizeCode)
                : null
            }
            body={isKnown ? null : SCAN_GUIDE_COPY.productConfirmNewBody}
            barcode={session.barcode}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: insets.bottom + ms(16) },
        ]}
      >
        {isKnown ? (
          <>
            <TouchableOpacity
              style={screenStyles.primaryButton}
              onPress={goToDesignLid}
              activeOpacity={0.88}
            >
              <Text style={screenStyles.primaryButtonText}>
                {SCAN_GUIDE_COPY.productConfirmDesignLid}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[screenStyles.secondaryButton, styles.secondaryCta]}
              onPress={goToValidationScan}
              activeOpacity={0.88}
            >
              <Text style={screenStyles.secondaryButtonText}>
                {SCAN_GUIDE_COPY.productConfirmVerifyLid}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
            style={screenStyles.primaryButton}
            onPress={goToDiscoveryScan}
            activeOpacity={0.88}
          >
            <Text style={screenStyles.primaryButtonText}>
              {SCAN_GUIDE_COPY.productConfirmScanLid}
            </Text>
          </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

export default ProductConfirm;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    gap: ms(16),
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingTop: ms(12),
    gap: ms(10),
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  secondaryCta: {
    borderColor: colors.border,
  },
});
