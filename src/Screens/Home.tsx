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

type Navigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<AppStackParamList>
>;

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: SCAN_GUIDE_COPY.homeStep1Title,
    description: SCAN_GUIDE_COPY.homeStep1Body,
  },
  {
    step: '2',
    title: SCAN_GUIDE_COPY.homeStep2Title,
    description: SCAN_GUIDE_COPY.homeStep2Body,
  },
  {
    step: '3',
    title: SCAN_GUIDE_COPY.homeStep3Title,
    description: SCAN_GUIDE_COPY.homeStep3Body,
  },
  {
    step: '4',
    title: SCAN_GUIDE_COPY.homeStep4Title,
    description: SCAN_GUIDE_COPY.homeStep4Body,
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
          <Image
            source={require('../Assets/images/verre_logo.png')}
            style={styles.heroLogo}
            resizeMode="contain"
          />
          <Text style={styles.heroTitle}>Find your perfect lid</Text>
          <Text style={styles.heroSubtitle}>
            {SCAN_GUIDE_COPY.homeHeroSubtitle}
          </Text>
          <TouchableOpacity
            style={screenStyles.primaryButton}
            onPress={startScan}
            activeOpacity={0.85}
          >
            <Text style={screenStyles.primaryButtonText}>Start scanning</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.previewCard}>
          <Image
            source={require('../Assets/images/scan.png')}
            style={styles.previewImage}
            resizeMode="cover"
          />
          <View style={styles.previewBadge}>
            <Text style={styles.previewBadgeText}>Live scan preview</Text>
          </View>
        </View>

        <Text style={screenStyles.sectionEyebrow}>How it works</Text>
        <Text style={styles.sectionTitle}>Four simple steps</Text>
        <Text style={styles.sectionSubtitle}>
          From barcode to a custom replacement lid in under a minute.
        </Text>

        <View style={styles.stepsList}>
          {HOW_IT_WORKS_STEPS.map(item => (
            <View key={item.step} style={styles.stepCard}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{item.step}</Text>
              </View>
              <View style={styles.stepBody}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDescription}>{item.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={[screenStyles.card, styles.footerCard]}>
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
        </View>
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
    marginBottom: ms(14),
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
  previewCard: {
    ...screenStyles.cardMuted,
    marginBottom: ms(24),
  },
  previewImage: {
    width: '100%',
    height: mvs(280),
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...screenStyles.card,
    padding: ms(14),
  },
  stepNumber: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(12),
  },
  stepNumberText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.white,
  },
  stepBody: {
    flex: 1,
    paddingTop: ms(2),
  },
  stepTitle: {
    ...typography.stepTitle,
  },
  stepDescription: {
    ...typography.stepBody,
    marginTop: ms(4),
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
