import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export type ScanToastProps = {
  visible: boolean;
  title: string;
  message: string;
  onDismiss: () => void;
  bottomOffset?: number;
  autoHideMs?: number;
};

const ScanToast = ({
  visible,
  title,
  message,
  onDismiss,
  bottomOffset = 0,
  autoHideMs = 5000,
}: ScanToastProps) => {
  useEffect(() => {
    if (!visible) {
      return;
    }
    const timer = setTimeout(onDismiss, autoHideMs);
    return () => clearTimeout(timer);
  }, [visible, onDismiss, autoHideMs, title, message]);

  if (!visible) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { bottom: bottomOffset }]}
    >
      <Pressable
        style={styles.card}
        onPress={onDismiss}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
      </Pressable>
    </View>
  );
};

export default ScanToast;

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: ms(16),
    right: ms(16),
    zIndex: 30,
  },
  card: {
    backgroundColor: 'rgba(28, 32, 30, 0.94)',
    borderRadius: ms(14),
    paddingVertical: ms(14),
    paddingHorizontal: ms(16),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    gap: ms(4),
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: ms(15),
    color: colors.white,
    lineHeight: ms(20),
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: ms(13),
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: ms(18),
  },
});
