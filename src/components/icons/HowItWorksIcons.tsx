import React from 'react';
import SvgBase, {
  Circle as CircleBase,
  Path as PathBase,
  Rect as RectBase,
} from 'react-native-svg';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';

const Svg = SvgBase as unknown as React.ComponentType<any>;
const Circle = CircleBase as unknown as React.ComponentType<any>;
const Path = PathBase as unknown as React.ComponentType<any>;
const Rect = RectBase as unknown as React.ComponentType<any>;

const DEFAULT_SIZE = ms(24);
const STROKE = colors.primaryDark;

type IconProps = { size?: number; color?: string };

export function BarcodeScanIcon({ size = DEFAULT_SIZE, color = STROKE }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8V6.5A1.5 1.5 0 0 1 5.5 5H7M17 5h1.5A1.5 1.5 0 0 1 20 6.5V8M20 16v1.5a1.5 1.5 0 0 1-1.5 1.5H17M7 19H5.5A1.5 1.5 0 0 1 4 17.5V16"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.5 9v6M10 9v6M12.3 9v6M15 9v6M17.5 9v6"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function JarIdentifyIcon({ size = DEFAULT_SIZE, color = STROKE }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 4.5h6v2.2H9V4.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M8 6.7h8l1 11.3a2 2 0 0 1-2 2.2H9a2 2 0 0 1-2-2.2L8 6.7Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Circle cx={15.4} cy={13.4} r={2.6} stroke={color} strokeWidth={1.5} />
      <Path
        d="M17.3 15.3 19 17"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function LidScanIcon({ size = DEFAULT_SIZE, color = STROKE }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={7.2} stroke={color} strokeWidth={1.7} />
      <Circle cx={12} cy={12} r={3.4} stroke={color} strokeWidth={1.5} />
      <Path
        d="M12 4.8v1.6M12 17.6v1.6M4.8 12h1.6M17.6 12h1.6"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function DesignSwatchIcon({ size = DEFAULT_SIZE, color = STROKE }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={4.5}
        y={4.5}
        width={15}
        height={15}
        rx={3}
        stroke={color}
        strokeWidth={1.7}
      />
      <Circle cx={8.6} cy={8.6} r={1.6} fill={color} />
      <Path
        d="m8 16 3.2-4.2a1.4 1.4 0 0 1 2 -0.2L16 14.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
