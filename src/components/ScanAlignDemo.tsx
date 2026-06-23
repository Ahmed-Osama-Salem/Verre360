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

const CROSS_CENTER_DEMO = require('../Assets/images/cross_center.jpg');

type ScanAlignDemoProps = {
  step?: number;
  compact?: boolean;
  isolated?: boolean;
};

const ScanAlignDemo = ({
  step = 2,
  compact = false,
  isolated = false,
}: ScanAlignDemoProps) => {
  const { width: windowWidth } = useWindowDimensions();
  const demoWidth = windowWidth - ms(44);
  const aspect = isolated ? 1.32 : compact ? 1.08 : 1.42;
  const demoHeight = Math.round(demoWidth * aspect);

  const content = (
    <>
      <View style={[styles.imageWrap, { width: demoWidth, height: demoHeight }]}>
        <Image
          source={CROSS_CENTER_DEMO}
          style={styles.image}
          resizeMode="contain"
          accessibilityLabel="Camera view showing cross centered on lid with card in frame"
        />
      </View>

      <View style={[styles.steps, (compact || isolated) && styles.stepsTight]}>
        <ScanCoachStepList
          steps={SCAN_GUIDE_COPY.coachAlignSteps}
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
      title={SCAN_GUIDE_COPY.coachAlignStepTitle}
      subtitle={SCAN_GUIDE_COPY.coachAlignStepSubtitle}
    >
      {content}
    </ScanCoachSection>
  );
};

export default ScanAlignDemo;

const styles = StyleSheet.create({
  isolatedWrap: {
    marginBottom: ms(8),
  },
  imageWrap: {
    alignSelf: 'center',
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
  },
  image: {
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
