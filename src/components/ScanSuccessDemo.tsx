import React from 'react';
import {
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import ScanCoachSection from './ScanCoachSection';
import ScanCoachStepList from './ScanCoachStepList';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { colors } from '../theme/colors';
import { ms } from '../theme/scale';

const SCAN_SUCCESS_DEMO = require('../Assets/images/scan_success_demo.gif');

type ScanSuccessDemoProps = {
  step?: number;
  /** Smaller media when sharing a slide with other sections. */
  compact?: boolean;
  /** Full slide dedicated to the success GIF (step 3). */
  isolated?: boolean;
};

const ScanSuccessDemo = ({
  step = 3,
  compact = false,
  isolated = false,
}: ScanSuccessDemoProps) => {
  const { width: windowWidth } = useWindowDimensions();
  const demoWidth = windowWidth - ms(44);
  const aspect = isolated ? 1.38 : compact ? 0.92 : 1.35;
  const demoHeight = Math.round(demoWidth * aspect);

  const content = (
    <>
      <View style={[styles.gifWrap, { width: demoWidth, height: demoHeight }]}>
        <Image
          source={SCAN_SUCCESS_DEMO}
          style={styles.gif}
          resizeMode="contain"
          accessibilityLabel="Successful lid scan demonstration"
        />
      </View>

      <View style={[styles.steps, (compact || isolated) && styles.stepsTight]}>
        <ScanCoachStepList
          steps={SCAN_GUIDE_COPY.coachScanSteps}
          compact={compact || isolated}
        />
      </View>
    </>
  );

  if (isolated) {
    return <View style={styles.isolatedWrap}>{content}</View>;
  }

  return (
    <ScanCoachSection
      step={step}
      title={SCAN_GUIDE_COPY.coachDemoTitle}
      subtitle={SCAN_GUIDE_COPY.coachDemoSubtitle}
    >
      {content}
    </ScanCoachSection>
  );
};

export default ScanSuccessDemo;

const styles = StyleSheet.create({
  isolatedWrap: {
    marginBottom: ms(8),
  },
  gifWrap: {
    alignSelf: 'center',
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
  },
  gif: {
    width: '100%',
    height: '100%',
  },
  steps: {
    marginTop: ms(14),
  },
  stepsTight: {
    marginTop: ms(10),
  },
});
