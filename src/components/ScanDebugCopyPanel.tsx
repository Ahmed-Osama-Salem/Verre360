import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { copyScanDebugLog } from '../utils/copyScanDebugLog';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

type ScanDebugCopyPanelProps = {
  debugLog: string;
  compact?: boolean;
};

const ScanDebugCopyPanel = ({
  debugLog,
  compact = false,
}: ScanDebugCopyPanelProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await copyScanDebugLog(debugLog);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }, [debugLog]);

  const previewLines = debugLog.split('\n').slice(-4).join('\n');

  return (
    <View style={[styles.panel, compact && styles.panelCompact]}>
      {!compact ? (
        <>
          <Text style={styles.title}>{SCAN_GUIDE_COPY.scanDebugTitle}</Text>
          <Text style={styles.subtitle}>{SCAN_GUIDE_COPY.scanDebugSubtitle}</Text>
        </>
      ) : null}
      <View style={styles.previewBox}>
        <Text style={styles.previewText} numberOfLines={compact ? 3 : 5}>
          {previewLines}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.copyButton}
        onPress={handleCopy}
        activeOpacity={0.88}
        accessibilityLabel={SCAN_GUIDE_COPY.scanDebugCopyButton}
      >
        <Text style={styles.copyButtonText}>
          {copied
            ? SCAN_GUIDE_COPY.scanDebugCopiedButton
            : SCAN_GUIDE_COPY.scanDebugCopyButton}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default ScanDebugCopyPanel;

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.border,
    padding: ms(14),
    gap: ms(8),
  },
  panelCompact: {
    padding: ms(12),
    gap: ms(6),
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: ms(12),
    color: colors.textSecondary,
    lineHeight: ms(17),
  },
  previewBox: {
    backgroundColor: colors.background,
    borderRadius: ms(8),
    padding: ms(10),
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewText: {
    fontFamily: fonts.regular,
    fontSize: ms(10),
    color: colors.textMuted,
    lineHeight: ms(14),
  },
  copyButton: {
    backgroundColor: colors.primaryMuted,
    borderRadius: ms(10),
    paddingVertical: ms(11),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  copyButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(13),
    color: colors.primaryDark,
  },
});
