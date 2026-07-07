import { PHONE_TILT } from './captureCalibration';
import type { CircleScanResult } from './circleAnalyzer';
import {
  bullseyeDotOffsetPx,
  bullseyePhoneRotationDeg,
  computeGravityTiltPlane,
  computeLateralGravityFraction,
  detectVisionPhoneTilt,
  isLiveCardScaleOk,
  isPhoneParallelByGravity,
  isSamplePhoneTilted,
  lateralFractionToTiltDegrees,
} from './phoneTilt';

function mockResult(overrides: Partial<CircleScanResult> = {}): CircleScanResult {
  return {
    isCircular: true,
    circularity: 0.9,
    aspectRatio: 0.98,
    confidence: 90,
    diameterMm: 70,
    rawDiameterMm: 73,
    scaleSource: 'card',
    cardLongEdgePx: 179,
    mmPerPixelUsed: 0.478,
    ...overrides,
  };
}

describe('phoneTilt', () => {
  it('flags card scale shrink like tilted C scan (172/179)', () => {
    expect(
      detectVisionPhoneTilt(
        mockResult({ cardLongEdgePx: 172 }),
        179,
      ),
    ).toBe(true);
  });

  it('passes parallel C scan card scale (179/179)', () => {
    expect(
      detectVisionPhoneTilt(
        mockResult({ cardLongEdgePx: 179 }),
        179,
      ),
    ).toBe(false);
  });

  it('blocks live card scale below ratio threshold', () => {
    expect(isLiveCardScaleOk(172, 179)).toBe(false);
    expect(isLiveCardScaleOk(173, 179)).toBe(true);
  });

  it('uses vision only for session phoneTilted', () => {
    expect(isSamplePhoneTilted(mockResult({ cardLongEdgePx: 179 }), 179)).toBe(
      false,
    );
    expect(isSamplePhoneTilted(mockResult({ cardLongEdgePx: 172 }), 179)).toBe(
      true,
    );
  });

  it('uses lateral gravity fraction for camera-down pose', () => {
    const parallel = computeLateralGravityFraction(0, 0, -9.8);
    const tilted = computeLateralGravityFraction(0, 2.5, -9.2);
    expect(parallel).toBeCloseTo(0, 5);
    expect(isPhoneParallelByGravity(parallel)).toBe(true);
    expect(isPhoneParallelByGravity(tilted)).toBe(false);
    expect(PHONE_TILT.maxLateralGravityFraction).toBe(0.08);
  });

  it('maps lateral fraction to display degrees', () => {
    expect(lateralFractionToTiltDegrees(0)).toBeCloseTo(0, 5);
    expect(lateralFractionToTiltDegrees(0.08)).toBeCloseTo(4.6, 0);
  });

  it('moves bullseye in 2D with gravity plane', () => {
    const parallel = computeGravityTiltPlane(0, 0, -9.8);
    const center = bullseyeDotOffsetPx(
      parallel.gravityX,
      parallel.gravityY,
      22,
    );
    expect(center.x).toBeCloseTo(0, 5);
    expect(center.y).toBeCloseTo(0, 5);

    const towardUser = computeGravityTiltPlane(0, 0.8, -9.5);
    const userOffset = bullseyeDotOffsetPx(
      towardUser.gravityX,
      towardUser.gravityY,
      22,
    );
    expect(userOffset.y).toBeLessThan(0);

    const tiltRight = computeGravityTiltPlane(0.8, 0, -9.5);
    const rightOffset = bullseyeDotOffsetPx(
      tiltRight.gravityX,
      tiltRight.gravityY,
      22,
    );
    expect(rightOffset.x).toBeGreaterThan(0);
  });
});
