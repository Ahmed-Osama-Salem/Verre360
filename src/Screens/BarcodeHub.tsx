import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BarcodeHubCard from '../components/barcode/BarcodeHubCard';
import {
  AnimatedBarcodeScanIcon,
  AnimatedKeypadIcon,
  AnimatedLidScanIcon,
} from '../components/barcode/BarcodeHubIcons';
// import BarcodeProgressStrip from '../components/barcode/BarcodeProgressStrip';
import ScreenHeader from '../components/ScreenHeader';
import type { MainTabParamList, ScanFlowParamList } from '../Navigation/types';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { ms } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { typography } from '../theme/typography';

type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'BarcodeHub'>,
  BottomTabNavigationProp<MainTabParamList>
>;

const BarcodeHub = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    navigation.navigate('Home');
  };

  return (
    <View style={screenStyles.screen}>
      <ScreenHeader
        title={SCAN_GUIDE_COPY.barcodeHubScreenTitle}
        onBack={goBack}
        style={{ paddingTop: insets.top + ms(8), marginBottom: ms(12) }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + ms(24) },
        ]}
      >
        {/* <BarcodeProgressStrip
          activeIndex={0}
          headline={SCAN_GUIDE_COPY.barcodeHubHeadline}
        /> */}

        {/* <Text style={styles.helper}>{SCAN_GUIDE_COPY.barcodeHubSubtitle}</Text> */}

        <View style={styles.cardList}>
          <BarcodeHubCard
            title={SCAN_GUIDE_COPY.barcodeHubScanCard}
            body={SCAN_GUIDE_COPY.barcodeHubScanCardBody}
            icon={<AnimatedBarcodeScanIcon delayMs={0} />}
            onPress={() => navigation.navigate('BarcodeScan')}
          />
          <BarcodeHubCard
            title={SCAN_GUIDE_COPY.barcodeHubEnterCard}
            body={SCAN_GUIDE_COPY.barcodeHubEnterCardBody}
            icon={<AnimatedKeypadIcon delayMs={200} />}
            onPress={() => navigation.navigate('BarcodeManualEntry')}
          />
        </View>

        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>{SCAN_GUIDE_COPY.barcodeHubOr}</Text>
          <View style={styles.orLine} />
        </View>

        <BarcodeHubCard
          title={SCAN_GUIDE_COPY.barcodeHubScanLid}
          body={SCAN_GUIDE_COPY.barcodeHubScanLidBody}
          icon={<AnimatedLidScanIcon delayMs={400} />}
          onPress={() => navigation.navigate('CameraScan')}
        />
      </ScrollView>
    </View>
  );
};

export default BarcodeHub;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingTop: ms(16),
    gap: ms(16),
  },
  helper: {
    ...typography.sectionSubtitle,
    color: colors.textSecondary,
    marginTop: -ms(4),
  },
  cardList: {
    gap: ms(12),
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
    marginVertical: ms(2),
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  orText: {
    ...typography.sectionSubtitle,
    fontSize: ms(12),
    color: colors.textMuted,
    textTransform: 'lowercase',
    letterSpacing: 0.6,
  },
});
