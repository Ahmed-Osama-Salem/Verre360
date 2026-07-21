/**
 * Verre Assistant — spotlight mask.
 *
 * Dims the screen and cuts one or more static holes over the highlighted
 * elements. Rendered once per step change (no per-frame animation inside the
 * mask) — that's what keeps it cheap. The earlier heat/slow regression came
 * from animating shapes *inside* an SVG mask every frame; this version never
 * does that. Pure presentation — no scan/CV coupling.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';

export type SpotlightHole = {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
};

type SpotlightMaskProps = {
  screenWidth: number;
  screenHeight: number;
  holes: SpotlightHole[];
  dimOpacity?: number;
};

const SpotlightMask = ({
  screenWidth,
  screenHeight,
  holes,
  dimOpacity = 0.5,
}: SpotlightMaskProps) => {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width={screenWidth}
      height={screenHeight}
      pointerEvents="none"
    >
      <Defs>
        <Mask id="verreAssistantSpotlight">
          <Rect
            x={0}
            y={0}
            width={screenWidth}
            height={screenHeight}
            fill="white"
          />
          {holes.map((hole, i) => (
            <Rect
              key={i}
              x={hole.x}
              y={hole.y}
              width={hole.width}
              height={hole.height}
              rx={hole.rx}
              ry={hole.rx}
              fill="black"
            />
          ))}
        </Mask>
      </Defs>
      <Rect
        x={0}
        y={0}
        width={screenWidth}
        height={screenHeight}
        fill="#000000"
        fillOpacity={dimOpacity}
        mask="url(#verreAssistantSpotlight)"
      />
    </Svg>
  );
};

export default SpotlightMask;
