import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HeaderIconButton from '../components/HeaderIconButton';
import ScreenHeader from '../components/ScreenHeader';
import { AccountIcon, ShopIcon } from '../components/icons/HeaderIcons';
import type { AppStackParamList, MainTabParamList } from '../Navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms, mvs } from '../theme/scale';
import { screenStyles, SCREEN_HORIZONTAL_PADDING } from '../theme/screenStyles';
import { typography } from '../theme/typography';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import LidCardTiltSensor from '../components/LidCardTiltSensor';
import {
  BarcodeScanIcon,
  DesignSwatchIcon,
  JarIdentifyIcon,
  LidScanIcon,
} from '../components/icons/HowItWorksIcons';

type Navigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<AppStackParamList>
>;

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: SCAN_GUIDE_COPY.homeStep1Title,
    description: SCAN_GUIDE_COPY.homeStep1Body,
    Icon: BarcodeScanIcon,
  },
  {
    step: '2',
    title: SCAN_GUIDE_COPY.homeStep2Title,
    description: SCAN_GUIDE_COPY.homeStep2Body,
    Icon: JarIdentifyIcon,
  },
  {
    step: '3',
    title: SCAN_GUIDE_COPY.homeStep3Title,
    description: SCAN_GUIDE_COPY.homeStep3Body,
    Icon: LidScanIcon,
  },
  {
    step: '4',
    title: SCAN_GUIDE_COPY.homeStep4Title,
    description: SCAN_GUIDE_COPY.homeStep4Body,
    Icon: DesignSwatchIcon,
  },
] as const;

const Home = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const startScan = () => {
    navigation.navigate('Scan');
  };

  return (
    <View style={screenStyles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: insets.bottom + ms(24),
          },
        ]}
      >
        <ScreenHeader
          title="Verre 360"
          style={styles.header}
          right={
            <>
              <HeaderIconButton
                accessibilityLabel="Shop"
                onPress={() => navigation.navigate('Shop')}
              >
                <ShopIcon />
              </HeaderIconButton>
              <HeaderIconButton
                accessibilityLabel="Account"
                onPress={() => navigation.navigate('Account')}
              >
                <AccountIcon />
              </HeaderIconButton>
            </>
          }
        />

        <View style={styles.heroCard}>
          <View
            style={{
              flex: 1,
            }}
          >
            <Text style={styles.heroTitle}>
              Find Your{' '}
              <Text style={styles.heroTitleHighlight}>Perfect Lid</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              {SCAN_GUIDE_COPY.homeHeroSubtitle}
            </Text>
            <TouchableOpacity
              style={[
                screenStyles.primaryButton,
                { maxWidth: '70%', alignSelf: 'center' },
              ]}
              onPress={startScan}
              activeOpacity={0.85}
            >
              <Text style={screenStyles.primaryButtonText}>Start scanning</Text>
            </TouchableOpacity>
            <LidCardTiltSensor />
          </View>
        </View>

        <Text
          style={{
            fontFamily: fonts.bold,
            fontSize: ms(24),
            lineHeight: ms(30),
            marginTop: ms(10),
            marginBottom: ms(20),
            color: colors.primaryDark,
            // letterSpacing: -0.5,
            textAlign: 'center',
          }}
        >
          How it works
        </Text>

        <View style={styles.stepsList}>
          {HOW_IT_WORKS_STEPS.map(item => (
            <View key={item.step} style={styles.stepCard}>
              <View style={styles.stepIcon}>
                <item.Icon size={ms(26)} />
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>{item.step}</Text>
                </View>
              </View>
              <View style={styles.stepBody}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDescription}>{item.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* <View style={[screenStyles.card, styles.footerCard]}>
          <Text style={styles.footerTitle}>Sustainable replacement lids</Text>
          <Text style={styles.footerText}>
            Scan or enter your jar’s barcode first — we match your jar, then you
            design the lid. No measuring tape required.
          </Text>
          <TouchableOpacity
            style={screenStyles.outlineButton}
            onPress={startScan}
            activeOpacity={0.85}
          >
            <Text style={screenStyles.secondaryButtonText}>Start scanning</Text>
          </TouchableOpacity>
        </View> */}
      </ScrollView>
    </View>
  );
};

export default Home;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: 0,
    // marginBottom: ms(14),
  },
  heroCard: {
    ...screenStyles.card,
    alignItems: 'center',
    marginBottom: ms(20),
  },
  heroLogo: {
    width: ms(56),
    height: ms(56),
    marginBottom: ms(14),
  },
  heroTitle: {
    ...typography.heroTitle,
    fontSize: ms(28),
    lineHeight: ms(34),
    marginBottom: ms(10),
  },
  heroSubtitle: {
    ...typography.heroSubtitle,
    marginBottom: ms(20),
  },
  heroTitleHighlight: {
    color: colors.primary,
  },
  previewCard: {
    ...screenStyles.cardMuted,
    marginTop: ms(24),
  },
  previewImage: {
    width: '100%',
    height: mvs(290),
  },
  previewBadge: {
    position: 'absolute',
    left: ms(12),
    bottom: ms(12),
    backgroundColor: colors.overlay,
    paddingHorizontal: ms(10),
    paddingVertical: ms(5),
    borderRadius: ms(8),
  },
  previewBadgeText: typography.caption,
  sectionTitle: {
    ...typography.sectionTitle,
    marginBottom: ms(6),
  },
  sectionSubtitle: {
    ...typography.sectionSubtitle,
    marginBottom: ms(16),
  },
  stepsList: {
    gap: ms(10),
    marginBottom: ms(24),
  },
  stepCard: {
    // flexDirection: 'row',
    alignItems: 'center',
    ...screenStyles.card,
    padding: ms(14),
  },
  stepIcon: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(12),
    shadowColor: colors.text,
    shadowOpacity: 0.08,
    shadowRadius: ms(10),
    shadowOffset: { width: 0, height: ms(4) },
    elevation: 3,
  },
  stepBadge: {
    position: 'absolute',
    right: -ms(2),
    bottom: -ms(2),
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  stepBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: colors.white,
  },
  stepBody: {
    flex: 1,
    paddingTop: ms(2),
    alignItems: 'center',
  },
  stepTitle: {
    ...typography.stepTitle,
  },
  stepDescription: {
    ...typography.stepBody,
    marginTop: ms(4),
    textAlign: 'center',
  },
  footerCard: {
    marginBottom: ms(8),
  },
  footerTitle: {
    ...typography.cardTitle,
    marginBottom: ms(6),
  },
  footerText: {
    ...typography.cardBody,
    marginBottom: ms(14),
  },
});
