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
import ScanDebugCopyPanel from './ScanDebugCopyPanel';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanRescanModalProps = {
  visible: boolean;
  content: ScanRescanModalCopy | null;
  debugLog?: string | null;
  onScanAgain: () => void;
  onSetupGuide?: () => void;
};

const ScanRescanModal = ({
  visible,
  content,
  debugLog,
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
        {debugLog != null && debugLog.length > 0 ? (
          <View style={styles.debugSection}>
            <ScanDebugCopyPanel debugLog={debugLog} compact />
          </View>
        ) : null}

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
          <Pressable
            onPress={onSetupGuide}
            hitSlop={8}
            accessibilityLabel={SCAN_GUIDE_COPY.verificationRescanSetupGuideLink}
          >
            <Text style={styles.setupGuideLink}>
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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(22),
    zIndex: 30,
  },
  card: {
    width: '100%',
    maxWidth: ms(360),
    backgroundColor: colors.background,
    borderRadius: ms(24),
    paddingHorizontal: ms(22),
    paddingTop: ms(28),
    paddingBottom: ms(22),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.18,
    shadowRadius: ms(20),
    elevation: 8,
  },
  iconWrap: {
    alignSelf: 'center',
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    backgroundColor: colors.warningMuted,
    borderWidth: ms(2),
    borderColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(16),
  },
  iconText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(26),
    color: colors.warning,
    lineHeight: ms(30),
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(22),
    color: colors.text,
    textAlign: 'center',
    marginBottom: ms(8),
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: ms(22),
    marginBottom: ms(20),
  },
  stepsHeading: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.text,
    letterSpacing: 0.3,
    marginBottom: ms(10),
  },
  stepsList: {
    gap: ms(10),
    marginBottom: ms(22),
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
    fontSize: ms(12),
    color: colors.primaryDark,
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: ms(14),
    color: colors.text,
    lineHeight: ms(20),
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: ms(50),
    paddingVertical: ms(15),
    alignItems: 'center',
    marginBottom: ms(12),
  },
  primaryButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(16),
    color: colors.white,
  },
  setupGuideLink: {
    fontFamily: fonts.medium,
    fontSize: ms(14),
    color: colors.primaryDark,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  debugSection: {
    marginBottom: ms(16),
  },
});
