import React from 'react';
import SvgBase, {
  Circle as CircleBase,
  Path as PathBase,
} from 'react-native-svg';

const Svg = SvgBase as unknown as React.ComponentType<any>;
const Circle = CircleBase as unknown as React.ComponentType<any>;
const Path = PathBase as unknown as React.ComponentType<any>;

type TabBarIconProps = {
  name: 'home' | 'scan' | 'orders' | 'shop' | 'account';
  color: string;
  size?: number;
};

const TabBarIcon = ({ name, color, size = 22 }: TabBarIconProps) => {
  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19v-8.5Z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M9.5 20.5V14a2.5 2.5 0 0 1 5 0v6.5"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'scan':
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
    case 'orders':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 8.5h14l-1.2 10.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8.5Z"
            stroke={color}
            strokeWidth={1.8}
          />
          <Path
            d="M9 8.5V7a3 3 0 0 1 6 0v1.5"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'shop':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 9.5 6.2 5.5A2 2 0 0 1 8 4.5h8a2 2 0 0 1 1.8 1l2.2 4"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M5 9.5h14l-1 9.5H6L5 9.5Z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M9.5 14v3M14.5 14v3"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'account':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={8.5} r={3.2} stroke={color} strokeWidth={1.8} />
          <Path
            d="M5.5 18.5a6.5 6.5 0 0 1 13 0"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      );
    default:
      return null;
  }
};

export default TabBarIcon;
