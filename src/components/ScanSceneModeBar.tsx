import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { SceneMode } from '../vision/measurement/sceneMode';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

export const SCAN_SCENE_MODE_BAR_HEIGHT = ms(40);

const SCENE_MODE_OPTIONS: { id: SceneMode; label: string }[] = [
  { id: 'auto', label: SCAN_GUIDE_COPY.coachSceneModeAuto },
  { id: 'dark_lid', label: SCAN_GUIDE_COPY.coachSceneModeDark },
  { id: 'light_lid', label: SCAN_GUIDE_COPY.coachSceneModeLight },
  { id: 'metallic', label: SCAN_GUIDE_COPY.coachSceneModeMetallic },
];

type ScanSceneModeBarProps = {
  value: SceneMode;
  onChange: (mode: SceneMode) => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

const ScanSceneModeBar = ({
  value,
  onChange,
  style,
  disabled = false,
}: ScanSceneModeBarProps) => (
  <View
    style={[styles.host, style]}
    pointerEvents={disabled ? 'none' : 'auto'}
  >
    <View style={[styles.bar, disabled && styles.barDisabled]}>
      <View style={styles.row}>
        {SCENE_MODE_OPTIONS.map(option => {
          const selected = value === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.chip, selected && styles.chipActive]}
              onPress={() => onChange(option.id)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={option.label}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextActive]}
                numberOfLines={1}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  </View>
);

export default ScanSceneModeBar;

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: ms(14),
    right: ms(14),
    zIndex: 12,
  },
  bar: {
    borderRadius: ms(22),
    paddingHorizontal: ms(6),
    paddingVertical: ms(5),
    borderWidth: 1,
    borderColor: colors.primaryLight,
    backgroundColor: colors.white,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.1,
    shadowRadius: ms(6),
    elevation: 3,
  },
  barDisabled: {
    opacity: 0.55,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ms(4),
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ms(6),
    paddingHorizontal: ms(4),
    borderRadius: ms(16),
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
  },
  chipText: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    textAlign: 'center',
    color: colors.textSecondary,
  },
  chipTextActive: {
    fontFamily: fonts.semiBold,
    color: colors.primaryDark,
  },
});
