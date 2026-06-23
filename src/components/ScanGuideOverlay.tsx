import { Dimensions, StyleSheet, Text, View } from 'react-native';
import React, { useMemo } from 'react';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import type { LiveScanDetail, LiveScanStatus } from '../vision/liveScanStatus';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const GUIDE_SIZE = SCREEN_WIDTH * 0.72;
const CARD_GAP = ms(20);
const CARD_WIDTH = GUIDE_SIZE * 0.5;
const CARD_HEIGHT = CARD_WIDTH / 1.585;
const SCENE_HEIGHT = GUIDE_SIZE + CARD_GAP + CARD_HEIGHT;
const FRAME_RADIUS = ms(16);
/** Anchor frame so lid-zone center = camera ROI center (screen midline). */
const FRAME_TOP = SCREEN_HEIGHT / 2 - GUIDE_SIZE / 2;

type ScanGuideOverlayProps = {
  status?: LiveScanStatus;
  detail?: LiveScanDetail;
  /** Hide the distance pill when top scan banner is showing feedback. */
  compactTop?: boolean;
};

const DEFAULT_DETAIL: LiveScanDetail = {
  cardFound: false,
  lidFound: false,
  lidCentered: false,
  cardSide: null,
};

type ChipProps = {
  label: string;
  active: boolean;
};

const Chip = ({ label, active }: ChipProps) => (
  <View style={[styles.chip, active && styles.chipActive]}>
    <View style={[styles.chipDot, active && styles.chipDotActive]}>
      {active ? <Text style={styles.chipCheck}>✓</Text> : null}
    </View>
    <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
      {label}
    </Text>
  </View>
);

type LidCenterCrossProps = {
  lidFound: boolean;
  lidCentered: boolean;
};

const LidCenterCross = ({ lidFound, lidCentered }: LidCenterCrossProps) => {
  const lineStyle = [
    styles.crossLine,
    lidFound && styles.crossLineFound,
    lidCentered && styles.crossLineCentered,
  ];
  const dotStyle = [
    styles.crossDot,
    lidFound && styles.crossDotFound,
    lidCentered && styles.crossDotCentered,
  ];

  return (
    <View style={styles.crossStack}>
      <View style={styles.crosshair}>
        <View style={[styles.crossHorizontal, lineStyle]} />
        <View style={[styles.crossVertical, lineStyle]} />
        <View style={dotStyle} />
      </View>
      <View style={styles.crossHintPill}>
        <Text style={styles.crossHintText}>
          {SCAN_GUIDE_COPY.crossCenterHint}
        </Text>
      </View>
    </View>
  );
};

const ScanGuideOverlay = ({
  status = 'searching',
  detail = DEFAULT_DETAIL,
  compactTop = false,
}: ScanGuideOverlayProps) => {
  const isReady = status === 'ready';
  const isWarn =
    status === 'too_far' ||
    status === 'too_close' ||
    status === 'lid_only';
  const isPartial =
    !isReady &&
    !isWarn &&
    detail.cardFound &&
    detail.lidFound &&
    (status === 'align' || status === 'card_only');

  const frameStyle = useMemo(() => {
    if (isReady) {
      return styles.sceneFrameReady;
    }
    if (isWarn) {
      return styles.sceneFrameWarn;
    }
    if (isPartial) {
      return styles.sceneFramePartial;
    }
    return styles.sceneFrameNeutral;
  }, [isReady, isWarn, isPartial]);

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={[styles.topMask, { height: FRAME_TOP }]}>
        {!compactTop ? (
          <View style={styles.distancePill}>
            <Text style={styles.distancePillText}>
              {SCAN_GUIDE_COPY.cameraDistancePill}
            </Text>
          </View>
        ) : null}
        <View style={styles.chipRow}>
          <Chip label="Card detected" active={detail.cardFound} />
          <Chip label="Lid detected" active={detail.lidFound} />
        </View>
      </View>

      <View style={styles.middleRow}>
        <View style={styles.sideMask} />
        <View style={styles.guideWrap}>
          <View style={[styles.sceneFrame, frameStyle]}>
            {isReady ? <View style={styles.framePulse} /> : null}

            <View style={styles.lidZone}>
              <LidCenterCross
                lidFound={detail.lidFound}
                lidCentered={detail.lidCentered}
              />
            </View>

            <View style={styles.zoneDividerRow}>
              {/* <View style={styles.zoneDividerLine} /> */}
              {/* <Text style={styles.zoneDividerLabel}>
                {SCAN_GUIDE_COPY.gapLabel}
              </Text> */}
              {/* <View style={styles.zoneDividerLine} /> */}
            </View>

            <View style={styles.cardZone}>
              {!detail.cardFound && detail.lidFound ? (
                <View style={styles.cardHintPill}>
                  <Text style={styles.cardHintText}>
                    {SCAN_GUIDE_COPY.cardZoneDistanceHint}
                  </Text>
                </View>
              ) : null}
              <Text
                style={[
                  styles.zoneLabel,
                  detail.cardFound && styles.zoneLabelFound,
                ]}
              >
                card
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.sideMask} />
      </View>

      <View style={styles.bottomMask} />
    </View>
  );
};

export default ScanGuideOverlay;

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 5,
  },
  topMask: {
    backgroundColor: colors.cameraScrim,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: ms(14),
    gap: ms(10),
  },
  distancePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: ms(8),
    paddingHorizontal: ms(16),
    borderRadius: ms(24),
    borderWidth: 1,
    borderColor: colors.border,
  },
  distancePillText: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  chipActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: colors.primary,
  },
  chipDot: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDotActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipCheck: {
    fontFamily: fonts.semiBold,
    fontSize: ms(10),
    color: colors.white,
    lineHeight: ms(12),
  },
  chipLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(12),
    color: 'rgba(255, 255, 255, 0.92)',
  },
  chipLabelActive: {
    color: colors.text,
  },
  middleRow: {
    flexDirection: 'row',
    height: SCENE_HEIGHT,
  },
  sideMask: {
    flex: 1,
    backgroundColor: colors.cameraScrim,
  },
  guideWrap: {
    width: GUIDE_SIZE,
    height: SCENE_HEIGHT,
  },
  sceneFrame: {
    flex: 1,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(3),
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  framePulse: {
    ...StyleSheet.absoluteFill,
    borderRadius: FRAME_RADIUS,
    borderWidth: ms(2),
    borderColor: colors.primaryLight,
    opacity: 0.55,
    margin: ms(-6),
  },
  lidZone: {
    height: GUIDE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossStack: {
    alignItems: 'center',
    gap: ms(10),
  },
  crossHintPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: GUIDE_SIZE * 0.88,
  },
  crossHintText: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(15),
  },
  crosshair: {
    width: ms(64),
    height: ms(64),
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossLine: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: ms(1),
  },
  crossLineFound: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  crossLineCentered: {
    backgroundColor: colors.primaryLight,
  },
  crossHorizontal: {
    width: ms(64),
    height: ms(2.5),
  },
  crossVertical: {
    width: ms(2.5),
    height: ms(64),
  },
  crossDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  crossDotFound: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  crossDotCentered: {
    backgroundColor: colors.primaryLight,
  },
  zoneDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: CARD_GAP,
    paddingHorizontal: ms(12),
    gap: ms(6),
  },
  zoneDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    maxWidth: ms(48),
  },
  zoneDividerLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.2,
    textAlign: 'center',
    maxWidth: ms(72),
  },
  cardZone: {
    height: CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(6),
  },
  cardHintPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: ms(5),
    paddingHorizontal: ms(10),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: GUIDE_SIZE * 0.92,
  },
  cardHintText: {
    fontFamily: fonts.medium,
    fontSize: ms(10),
    color: colors.text,
    textAlign: 'center',
    lineHeight: ms(14),
  },
  zoneLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(11),
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  zoneLabelFound: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  sceneFrameNeutral: {
    borderColor: 'rgba(255, 255, 255, 0.88)',
  },
  sceneFramePartial: {
    borderColor: colors.primaryLight,
    borderWidth: ms(3.5),
  },
  sceneFrameReady: {
    borderColor: colors.primary,
    borderWidth: ms(4),
  },
  sceneFrameWarn: {
    borderColor: colors.warning,
    borderWidth: ms(4),
  },
  bottomMask: {
    flex: 1,
    backgroundColor: colors.cameraScrim,
  },
});
