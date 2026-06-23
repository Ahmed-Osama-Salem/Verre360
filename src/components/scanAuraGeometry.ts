import { Dimensions } from 'react-native';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

export const AURA_SCREEN = { width: SCREEN_W, height: SCREEN_H } as const;

/** How far the glow bleeds inward from top/bottom edges. */
export const AURA_EDGE_DEPTH = Math.round(Math.min(SCREEN_W, SCREEN_H) * 0.1);

/** Left/right edges — slightly narrower so side glow doesn’t dominate. */
export const AURA_SIDE_DEPTH = Math.round(Math.min(SCREEN_W, SCREEN_H) * 0.1);
