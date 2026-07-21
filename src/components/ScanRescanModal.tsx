import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { ScanRescanModalCopy } from '../vision/scanSessionCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanRescanModalProps = {
  visible: boolean;
  content: ScanRescanModalCopy | null;
  onScanAgain: () => void;
  onSetupGuide?: () => void;
};

const ScanRescanModal = ({
  visible,
  content,
  onScanAgain,
  onSetupGuide,
}: ScanRescanModalProps) => {
  const insets = useSafeAreaInsets();

  if (!visible || content == null) {
    return null;
  }

  return (
    <View style={styles.backdrop} pointerEvents="box-none">
      <View
        style={[
          styles.card,
          {
            marginTop: insets.top + ms(24),
            marginBottom: insets.bottom + ms(24),
          },
        ]}
      >
        <View style={styles.iconWrap}>
          <Text style={styles.iconText}>!</Text>
        </View>

        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.subtitle}>{content.subtitle}</Text>

        <Text style={styles.stepsHeading}>
          {SCAN_GUIDE_COPY.verificationRescanStepsHeading}
        </Text>
        <View style={styles.stepsList}>
          {content.steps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={onScanAgain}
          activeOpacity={0.88}
          accessibilityLabel={SCAN_GUIDE_COPY.verificationRescanPrimaryButton}
        >
          <Text style={styles.primaryButtonText}>
            {SCAN_GUIDE_COPY.verificationRescanPrimaryButton}
          </Text>
        </TouchableOpacity>

        {onSetupGuide != null ? (
          <Pressable onPress={onSetupGuide} style={styles.secondaryLink}>
            <Text style={styles.secondaryLinkText}>
              {SCAN_GUIDE_COPY.verificationRescanSetupGuideLink}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

export default ScanRescanModal;

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 40,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: ms(20),
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    paddingVertical: ms(22),
    paddingHorizontal: ms(20),
    gap: ms(10),
  },
  iconWrap: {
    alignSelf: 'center',
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: colors.warningMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(4),
  },
  iconText: {
    fontFamily: fonts.bold,
    fontSize: ms(18),
    color: colors.warning,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: ms(20),
    lineHeight: ms(26),
    letterSpacing: -0.3,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(14),
    lineHeight: ms(20),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: ms(4),
  },
  stepsHeading: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginTop: ms(4),
  },
  stepsList: {
    gap: ms(8),
    marginBottom: ms(8),
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(10),
  },
  stepBadge: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: ms(1),
  },
  stepBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.primaryDark,
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: ms(14),
    lineHeight: ms(20),
    color: colors.text,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: ms(50),
    paddingVertical: ms(14),
    alignItems: 'center',
    minHeight: ms(48),
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.white,
  },
  secondaryLink: {
    alignSelf: 'center',
    paddingVertical: ms(8),
  },
  secondaryLinkText: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.textSecondary,
  },
});
