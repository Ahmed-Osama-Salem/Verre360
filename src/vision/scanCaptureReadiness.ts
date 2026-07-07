import {
  CAPTURE_CALIBRATION,
  DISTANCE_METER,
  LIVE_SCAN,
  PHONE_TILT,
  SCAN_CAPTURE_READINESS,
} from './captureCalibration';
import type { LiveScanDetail, LiveScanStatus } from './liveScanStatus';
import { isLiveCardScaleOk } from './phoneTilt';

export type DistanceGuidanceState = 'waiting' | 'good' | 'closer' | 'back';

export type DistanceMeterZone = 'unknown' | 'far' | 'good' | 'close';

export type DistanceMeterState = {
  visible: boolean;
  /** 0 = far left (too far), 1 = far right (too close). */
  position: number;
  zone: DistanceMeterZone;
  cardRatio: number;
  /** Rough cm estimate from card ratio — UX only. */
  estimatedCm: number | null;
  /** Green band edges as 0–1 fractions of the bar width. */
  goldZoneStart: number;
  goldZoneEnd: number;
};

export type CaptureReadinessSnapshot = {
  lockedAtMs: number;
  cardSizeRatio: number;
  lidDiameterPx: number;
  /** Card long edge (preview px) at probe lock — vision tilt baseline. */
  cardLongEdgePx: number;
};

export function getCardSizeRatio(detail: LiveScanDetail): number {
  if (detail.cardSizeRatio > 0) {
    return detail.cardSizeRatio;
  }
  const frameMin = Math.min(detail.previewWidth, detail.previewHeight);
  if (!detail.cardFound || frameMin <= 0 || detail.cardLongEdgePx <= 0) {
    return 0;
  }
  return detail.cardLongEdgePx / frameMin;
}

export function getLidSizeRatio(detail: LiveScanDetail): number {
  const frameMin = Math.min(detail.previewWidth, detail.previewHeight);
  if (!detail.lidFound || frameMin <= 0 || detail.effectiveLidDiameterPx <= 0) {
    return 0;
  }
  return detail.effectiveLidDiameterPx / frameMin;
}

function meterSpan(): number {
  return DISTANCE_METER.meterMax - DISTANCE_METER.meterMin;
}

function ratioToMeterPosition(ratio: number): number {
  const span = meterSpan();
  if (span <= 0 || ratio <= 0) {
    return 0.5;
  }
  const clamped = Math.min(
    DISTANCE_METER.meterMax,
    Math.max(DISTANCE_METER.meterMin, ratio),
  );
  return (clamped - DISTANCE_METER.meterMin) / span;
}

function ratioToMeterZone(ratio: number): DistanceMeterZone {
  if (ratio <= 0) {
    return 'unknown';
  }
  if (ratio < DISTANCE_METER.goldMin) {
    return 'far';
  }
  if (ratio > DISTANCE_METER.goldMax) {
    return 'close';
  }
  return 'good';
}

/** Sticky zones — display only, reduces flip-flop on the distance meter. */
export function applyZoneHysteresis(
  ratio: number,
  previous: DistanceMeterZone,
): DistanceMeterZone {
  if (ratio <= 0) {
    return 'unknown';
  }
  const h = DISTANCE_METER.zoneHysteresis;
  const { goldMin, goldMax } = DISTANCE_METER;

  if (previous === 'good') {
    if (ratio < goldMin - h) {
      return 'far';
    }
    if (ratio > goldMax + h) {
      return 'close';
    }
    return 'good';
  }
  if (previous === 'far') {
    if (ratio >= goldMin + h) {
      return ratio > goldMax ? 'close' : 'good';
    }
    return 'far';
  }
  if (previous === 'close') {
    if (ratio <= goldMax - h) {
      return ratio < goldMin ? 'far' : 'good';
    }
    return 'close';
  }
  return ratioToMeterZone(ratio);
}

function estimatedCmFromCardRatio(cardRatio: number): number | null {
  if (cardRatio <= 0) {
    return null;
  }
  const goldCenter = (DISTANCE_METER.goldMin + DISTANCE_METER.goldMax) / 2;
  return DISTANCE_METER.targetDistanceCm * (goldCenter / cardRatio);
}

/** UX-only — coarser steps so the cm label does not flicker. */
export function formatDistanceDisplayCm(cm: number): number {
  const step = DISTANCE_METER.displayCmStep;
  return Math.round(cm / step) * step;
}

/** EMA on live card ratio — display only, does not affect capture readiness. */
export function smoothMeterCardRatio(previous: number, incoming: number): number {
  if (incoming <= 0) {
    return previous;
  }
  if (previous <= 0) {
    return incoming;
  }
  const alpha = DISTANCE_METER.ratioSmoothAlpha;
  return previous * (1 - alpha) + incoming * alpha;
}

function meterGoldZones(): { goldZoneStart: number; goldZoneEnd: number } {
  const span = meterSpan();
  return {
    goldZoneStart:
      span > 0 ? (DISTANCE_METER.goldMin - DISTANCE_METER.meterMin) / span : 0.35,
    goldZoneEnd:
      span > 0 ? (DISTANCE_METER.goldMax - DISTANCE_METER.meterMin) / span : 0.65,
  };
}

export function buildDistanceMeterStateFromCardRatio(
  cardRatio: number,
  visible: boolean,
): DistanceMeterState {
  const { goldZoneStart, goldZoneEnd } = meterGoldZones();
  if (cardRatio <= 0) {
    return {
      visible,
      position: 0.5,
      zone: 'unknown',
      cardRatio: 0,
      estimatedCm: null,
      goldZoneStart,
      goldZoneEnd,
    };
  }
  const rawCm = estimatedCmFromCardRatio(cardRatio);
  return {
    visible,
    position: ratioToMeterPosition(cardRatio),
    zone: ratioToMeterZone(cardRatio),
    cardRatio,
    estimatedCm: rawCm != null ? formatDistanceDisplayCm(rawCm) : null,
    goldZoneStart,
    goldZoneEnd,
  };
}

function isCardInGoldBand(cardRatio: number): boolean {
  return (
    cardRatio >= DISTANCE_METER.goldMin && cardRatio <= DISTANCE_METER.goldMax
  );
}

/** Live distance ruler — card-primary, lid fallback when card ratio missing. */
export function getDistanceMeterState(
  detail: LiveScanDetail,
): DistanceMeterState {
  const { goldZoneStart, goldZoneEnd } = meterGoldZones();
  const span = meterSpan();
  const visible = detail.cardFound && detail.lidFound;
  const cardRatio = getCardSizeRatio(detail);

  if (cardRatio > 0) {
    return buildDistanceMeterStateFromCardRatio(cardRatio, visible);
  }

  const lidRatio = getLidSizeRatio(detail);
  if (lidRatio > 0) {
    const liveMin = CAPTURE_CALIBRATION.liveFillRatioMin;
    const liveMax = CAPTURE_CALIBRATION.liveFillRatioMax;
    const position =
      liveMax > liveMin
        ? Math.min(1, Math.max(0, (lidRatio - liveMin) / (liveMax - liveMin)))
        : 0.5;
    return {
      visible,
      position,
      zone: ratioToMeterZone(
        DISTANCE_METER.meterMin +
          position * span,
      ),
      cardRatio: 0,
      estimatedCm: null,
      goldZoneStart,
      goldZoneEnd,
    };
  }

  return buildDistanceMeterStateFromCardRatio(0, visible);
}

/** Shared distance chip + banner state — no OpenCV. */
export function getDistanceGuidanceState(
  detail: LiveScanDetail,
  liveStatus: LiveScanStatus,
): DistanceGuidanceState {
  if (!detail.cardFound || !detail.lidFound) {
    return 'waiting';
  }

  const cardRatio = getCardSizeRatio(detail);
  const lidRatio = getLidSizeRatio(detail);

  if (liveStatus === 'too_far') {
    return 'closer';
  }
  if (liveStatus === 'too_close') {
    return 'back';
  }

  if (cardRatio > 0) {
    if (cardRatio < DISTANCE_METER.warnMin) {
      return 'closer';
    }
    if (cardRatio > DISTANCE_METER.warnMax) {
      return 'back';
    }
    if (cardRatio < DISTANCE_METER.goldMin) {
      return 'closer';
    }
    if (cardRatio > DISTANCE_METER.goldMax) {
      return 'back';
    }
  } else {
    if (lidRatio > 0 && lidRatio < LIVE_SCAN.lidMinSizeRatio) {
      return 'closer';
    }
    if (lidRatio > LIVE_SCAN.lidMaxSizeRatio) {
      return 'back';
    }
  }

  if (!detail.steady || liveStatus !== 'ready') {
    return 'waiting';
  }

  if (cardRatio > 0 && isCardInGoldBand(cardRatio)) {
    return 'good';
  }

  if (
    cardRatio === 0 &&
    lidRatio >= LIVE_SCAN.lidMinSizeRatio &&
    lidRatio <= LIVE_SCAN.lidMaxSizeRatio
  ) {
    return 'good';
  }

  return 'waiting';
}

export function buildCaptureReadinessSnapshot(
  detail: LiveScanDetail,
  lockedAtMs: number = Date.now(),
): CaptureReadinessSnapshot {
  return {
    lockedAtMs,
    cardSizeRatio: getCardSizeRatio(detail),
    lidDiameterPx: detail.effectiveLidDiameterPx,
    cardLongEdgePx: detail.cardLongEdgePx,
  };
}

export function relDrift(baseline: number, current: number): number {
  if (baseline <= 0 || current <= 0) {
    return 0;
  }
  return Math.abs(current - baseline) / baseline;
}

export type CaptureReadinessEval = {
  distanceOk: boolean;
  steady: boolean;
  diameterStable: boolean;
  phoneParallel: boolean;
  instantChecksOk: boolean;
  heldMs: number;
  readyForBurst: boolean;
  distanceState: DistanceGuidanceState;
};

function diameterDriftOk(
  diameterPx: number,
  snapshot: CaptureReadinessSnapshot | null,
  inGrace: boolean,
): boolean {
  if (inGrace || snapshot == null || diameterPx <= 0) {
    return true;
  }
  return (
    relDrift(snapshot.lidDiameterPx, diameterPx) <=
    SCAN_CAPTURE_READINESS.diameterStabilityMaxDriftRatio
  );
}

/** Evaluate whether live scene is ready to start/continue the hold timer. */
export function evaluateInstantReadiness(
  detail: LiveScanDetail,
  liveStatus: LiveScanStatus,
  snapshot: CaptureReadinessSnapshot | null,
  nowMs: number,
  phoneParallelByGravity: boolean,
): Omit<CaptureReadinessEval, 'heldMs' | 'readyForBurst'> {
  const distanceState = getDistanceGuidanceState(detail, liveStatus);
  const distanceOk = distanceState === 'good';
  const steady = detail.steady;
  const inGrace =
    snapshot != null &&
    nowMs - snapshot.lockedAtMs < SCAN_CAPTURE_READINESS.postProbeGraceMs;
  const diameterStable = diameterDriftOk(
    detail.effectiveLidDiameterPx,
    snapshot,
    inGrace,
  );
  const phoneParallelVision =
    snapshot == null
      ? true
      : isLiveCardScaleOk(detail.cardLongEdgePx, snapshot.cardLongEdgePx);
  const phoneParallel =
    !PHONE_TILT.blockCaptureWhenTilted ||
    (phoneParallelByGravity && phoneParallelVision);
  const instantChecksOk =
    distanceOk && steady && diameterStable && phoneParallel;

  return {
    distanceOk,
    steady,
    diameterStable,
    phoneParallel,
    instantChecksOk,
    distanceState,
  };
}

export class ReadinessHoldTracker {
  private stableSinceMs: number | null = null;

  reset(_nowMs: number): void {
    this.stableSinceMs = null;
  }

  update(
    instantChecksOk: boolean,
    nowMs: number,
  ): { heldMs: number; didReset: boolean } {
    if (!instantChecksOk) {
      const didReset = this.stableSinceMs != null;
      this.stableSinceMs = null;
      return { heldMs: 0, didReset };
    }
    if (this.stableSinceMs == null) {
      this.stableSinceMs = nowMs;
    }
    return {
      heldMs: nowMs - this.stableSinceMs,
      didReset: false,
    };
  }
}

export function evaluateCaptureReadiness(
  detail: LiveScanDetail,
  liveStatus: LiveScanStatus,
  snapshot: CaptureReadinessSnapshot | null,
  tracker: ReadinessHoldTracker,
  phoneParallelByGravity: boolean,
  nowMs: number = Date.now(),
): CaptureReadinessEval {
  const instant = evaluateInstantReadiness(
    detail,
    liveStatus,
    snapshot,
    nowMs,
    phoneParallelByGravity,
  );
  const { heldMs } = tracker.update(instant.instantChecksOk, nowMs);
  const readyForBurst =
    SCAN_CAPTURE_READINESS.enabled &&
    instant.instantChecksOk &&
    heldMs >= SCAN_CAPTURE_READINESS.readyHoldMs;

  return {
    ...instant,
    heldMs,
    readyForBurst,
  };
}
