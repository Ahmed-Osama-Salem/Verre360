import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import ScanCoachSection from './ScanCoachSection';
import ScanCoachStepList from './ScanCoachStepList';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const SETUP_CORRECT = require('../Assets/images/scan_setup_correct.jpg');
const SETUP_WRONG = require('../Assets/images/scan_setup_wrong.jpg');

type ComparePanelProps = {
  variant: 'correct' | 'wrong';
  image: number;
  stacked: boolean;
};

function ComparePanel({ variant, image, stacked }: ComparePanelProps) {
  const isCorrect = variant === 'correct';

  return (
    <View style={[styles.panel, stacked && styles.panelStacked]}>
      <View style={styles.imageWrap}>
        <Image source={image} style={styles.image} resizeMode="cover" />
        <View
          style={[
            styles.badge,
            isCorrect ? styles.badgeCorrect : styles.badgeWrong,
          ]}
        >
          <Text style={styles.badgeText}>{isCorrect ? '✓' : '✕'}</Text>
        </View>
        <Text style={styles.panelLabel}>{isCorrect ? 'Do this' : 'Avoid'}</Text>
      </View>
    </View>
  );
}

const ScanSetupCompare = () => {
  const { width } = useWindowDimensions();
  const stacked = width < ms(360);

  return (
    <ScanCoachSection
      step={1}
      title={SCAN_GUIDE_COPY.coachSetupStepTitle}
      subtitle={SCAN_GUIDE_COPY.coachSetupStepSubtitle}
    >
      <View style={[styles.row, stacked && styles.rowStacked]}>
        <ComparePanel variant="correct" image={SETUP_CORRECT} stacked={stacked} />
        <ComparePanel variant="wrong" image={SETUP_WRONG} stacked={stacked} />
      </View>

      <View style={styles.steps}>
        <ScanCoachStepList steps={SCAN_GUIDE_COPY.coachSetupSteps} compact />
      </View>
    </ScanCoachSection>
  );
};

export default ScanSetupCompare;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: ms(10),
  },
  rowStacked: {
    flexDirection: 'column',
  },
  panel: {
    flex: 1,
  },
  panelStacked: {
    flex: undefined,
  },
  imageWrap: {
    borderRadius: ms(14),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    aspectRatio: 0.82,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: ms(8),
    right: ms(8),
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCorrect: {
    backgroundColor: colors.primary,
  },
  badgeWrong: {
    backgroundColor: colors.error,
  },
  badgeText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(14),
    color: colors.white,
    lineHeight: ms(16),
  },
  panelLabel: {
    position: 'absolute',
    bottom: ms(8),
    left: ms(8),
    fontFamily: fonts.semiBold,
    fontSize: ms(11),
    color: colors.white,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingVertical: ms(4),
    paddingHorizontal: ms(10),
    borderRadius: ms(10),
    overflow: 'hidden',
  },
  steps: {
    marginTop: ms(14),
  },
});
