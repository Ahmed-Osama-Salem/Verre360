import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Marker,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { colors } from '../theme/colors';
import { ms } from '../theme/scale';

type ScanPlacementDiagramProps = {
  size?: number;
};

/**
 * Vector top-down illustration: the lid as a circle with a bank card laid flat
 * beside it on the same surface, plus a downward arrow indicating a top-down
 * shot. No raster asset required and fully theme-aware.
 */
const ScanPlacementDiagram = ({ size = ms(220) }: ScanPlacementDiagramProps) => {
  const width = size;
  const height = size * 0.72;
  const surfaceY = height * 0.32;

  return (
    <View style={styles.wrap}>
      <Svg width={width} height={height} viewBox="0 0 220 158">
        <Defs>
          <Marker
            id="arrow"
            markerWidth="8"
            markerHeight="8"
            refX="4"
            refY="6"
            orient="0"
          >
            <Path d="M0,0 L4,6 L8,0 Z" fill={colors.primaryDark} />
          </Marker>
        </Defs>

        {/* Surface */}
        <Rect
          x="14"
          y={surfaceY + 38}
          width="192"
          height="78"
          rx="14"
          fill={colors.surfaceMuted}
        />

        {/* Lid (circle) */}
        <Circle
          cx="78"
          cy={surfaceY + 70}
          r="34"
          fill={colors.primaryMuted}
          stroke={colors.primary}
          strokeWidth="3"
        />
        <Circle
          cx="78"
          cy={surfaceY + 70}
          r="20"
          fill="none"
          stroke={colors.primary}
          strokeWidth="1.5"
          opacity={0.5}
        />

        {/* Card (dashed rounded rect) beside the lid */}
        <G>
          <Rect
            x="128"
            y={surfaceY + 52}
            width="60"
            height="38"
            rx="5"
            fill={colors.surface}
            stroke={colors.primaryDark}
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          <SvgText
            x="158"
            y={surfaceY + 75}
            fill={colors.textSecondary}
            fontSize="10"
            fontWeight="600"
            textAnchor="middle"
          >
            CARD
          </SvgText>
        </G>

        {/* Top-down shot cue: arrow pointing straight down */}
        <Line
          x1="110"
          y1="14"
          x2="110"
          y2={surfaceY + 18}
          stroke={colors.primaryDark}
          strokeWidth="2.5"
          strokeDasharray="2 5"
          strokeLinecap="round"
          markerEnd="url(#arrow)"
        />
      </Svg>
    </View>
  );
};

export default ScanPlacementDiagram;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
