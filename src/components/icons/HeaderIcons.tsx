import React from 'react';
import SvgBase, {
  Circle as CircleBase,
  Path as PathBase,
} from 'react-native-svg';
import { colors } from '../../theme/colors';
import { ms } from '../../theme/scale';

const Svg = SvgBase as unknown as React.ComponentType<any>;
const Circle = CircleBase as unknown as React.ComponentType<any>;
const Path = PathBase as unknown as React.ComponentType<any>;

const DEFAULT_SIZE = ms(20);
const STROKE = colors.text;

export function ShopIcon({ size = DEFAULT_SIZE, color = STROKE }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 9.5 6.2 5.5A2 2 0 0 1 8 4.5h8a2 2 0 0 1 1.8 1l2.2 4"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M5 9.5h14l-1 9.5H6L5 9.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CartIcon({ size = DEFAULT_SIZE, color = STROKE }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 8.5h14l-1.2 10.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8.5Z"
        stroke={color}
        strokeWidth={1.7}
      />
      <Path
        d="M9 8.5V7a3 3 0 0 1 6 0v1.5"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function BellIcon({ size = DEFAULT_SIZE, color = STROKE }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4.5a4.5 4.5 0 0 0-4.5 4.5v3.2l-1.3 2.6a1 1 0 0 0 .9 1.5h9.8a1 1 0 0 0 .9-1.5l-1.3-2.6V9A4.5 4.5 0 0 0 12 4.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M10 18.5a2 2 0 0 0 4 0"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function OrdersIcon({ size = DEFAULT_SIZE, color = STROKE }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 8.5h14l-1.2 10.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8.5Z"
        stroke={color}
        strokeWidth={1.7}
      />
      <Path
        d="M9 8.5V7a3 3 0 0 1 6 0v1.5"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function AccountIcon({ size = DEFAULT_SIZE, color = STROKE }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8.5} r={3.2} stroke={color} strokeWidth={1.7} />
      <Path
        d="M5.5 18.5a6.5 6.5 0 0 1 13 0"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ScanIcon({ size = DEFAULT_SIZE, color = colors.white }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5V7a2 2 0 0 1 2-2h2M16 5h2a2 2 0 0 1 2 2v1.5M20 15.5V17a2 2 0 0 1-2 2h-2M8 19H6a2 2 0 0 1-2-2v-2"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12} r={3.2} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}
