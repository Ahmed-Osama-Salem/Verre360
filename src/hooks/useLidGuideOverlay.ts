import { useEffect, useRef, useState } from 'react';
import { Dimensions } from 'react-native';
import type { CircleScanResult } from '../vision/circleAnalyzer';
import { SCAN_ALIGNMENT } from '../vision/captureCalibration';
import { CIRCLE_THRESHOLDS } from '../vision/circleThresholds';
import { SCAN_PERF } from '../vision/scanPerfProfile';
import {
  buildLiveScreenGuide,
  buildProbeScreenGuide,
} from '../vision/livePreviewMapping';
import type { LiveScanDetail, LiveScanStatus, ScreenLidLock } from '../vision/liveScanStatus';

type UseLidGuideOverlayOptions = {
  enabled: boolean;
  liveStatus: LiveScanStatus;
  detail: LiveScanDetail;
  probeResult: CircleScanResult | null;
  probeAtMs: number;
  captureValidated: boolean;
};

function captureFitThreshold(probe: CircleScanResult | null): number {
  if (probe?.rimContrastLuma != null && probe.rimContrastLuma < 90) {
    return SCAN_ALIGNMENT.captureFitPercentLowContrast;
  }
  return SCAN_PERF.isAndroidPerfMode
    ? SCAN_ALIGNMENT.captureFitPercent - 3
    : SCAN_ALIGNMENT.captureFitPercent;
}

function isProbeRadiusAgree(
  probeTarget: ScreenLidLock,
  calibratedLiveRadius: number,
): boolean {
  if (calibratedLiveRadius <= 4) {
    return false;
  }
  const ratio = probeTarget.radiusPx / calibratedLiveRadius;
  return (
    ratio >= SCAN_ALIGNMENT.liveProbeRadiusMinRatio &&
    ratio <= SCAN_ALIGNMENT.liveProbeRadiusMaxRatio
  );
}

function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Hybrid lid guide: live circle moves every preview tick; each probe calibrates
 * radius smoothly so the green ring hugs the real outer rim.
 */
export function useLidGuideOverlay({
  enabled,
  liveStatus,
  detail,
  probeResult,
  probeAtMs,
  captureValidated,
}: UseLidGuideOverlayOptions): {
  guide: ScreenLidLock | null;
  fitStable: boolean;
  liveProbeAgree: boolean;
} {
  const [guide, setGuide] = useState<ScreenLidLock | null>(null);
  const [fitStable, setFitStable] = useState(false);
  const [liveProbeAgree, setLiveProbeAgree] = useState(false);
  const smoothRef = useRef({
    cx: 0,
    cy: 0,
    radiusPx: 0,
    ready: false,
  });
  const radiusCalibRef = useRef(1);
  const stableSinceRef = useRef<number | null>(null);
  const lastProbeFitRef = useRef<Pick<
    ScreenLidLock,
    'fitPercent' | 'fitTier' | 'diameterMm' | 'sizePreview'
  > | null>(null);
  const screenRef = useRef(Dimensions.get('window'));
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const id = setInterval(() => {
      setLiveTick(t => t + 1);
    }, SCAN_PERF.lidGuideTickMs);
    return () => clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => {
      screenRef.current = window;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!enabled) {
      smoothRef.current.ready = false;
      radiusCalibRef.current = 1;
      stableSinceRef.current = null;
      lastProbeFitRef.current = null;
      setGuide(null);
      setFitStable(false);
      setLiveProbeAgree(false);
      return;
    }

    const { width, height } = screenRef.current;
    const liveTarget = buildLiveScreenGuide(
      detail,
      liveStatus,
      width,
      height,
    );

    const probeFresh =
      probeResult != null &&
      probeAtMs > 0 &&
      Date.now() - probeAtMs < 4500 &&
      probeResult.scanOverlay?.chosen != null;

    let probeTarget: ScreenLidLock | null = null;
    if (probeFresh && probeResult!.scanOverlay != null) {
      probeTarget = buildProbeScreenGuide(
        probeResult!,
        probeResult!.scanOverlay,
        width,
        height,
        detail.steady,
        detail.lidCentered,
      );
      if (probeTarget != null) {
        lastProbeFitRef.current = {
          fitPercent: probeTarget.fitPercent,
          fitTier: probeTarget.fitTier,
          diameterMm: probeTarget.diameterMm,
          sizePreview: probeTarget.sizePreview,
        };
        if (liveTarget != null && liveTarget.radiusPx > 4) {
          const raw = probeTarget.radiusPx / liveTarget.radiusPx;
          const calibMax =
            (probeTarget.diameterMm ?? 0) >= 95 ? 1.48 : 1.38;
          radiusCalibRef.current = lerp(
            radiusCalibRef.current,
            clamp(raw, 0.92, calibMax),
            0.35,
          );
        } else {
          radiusCalibRef.current = lerp(radiusCalibRef.current, 1.08, 0.35);
        }
      }
    }

    if (liveTarget == null) {
      if (probeTarget == null) {
        smoothRef.current.ready = false;
        stableSinceRef.current = null;
        setGuide(null);
        setFitStable(false);
        setLiveProbeAgree(false);
        return;
      }
      const fitMeta = lastProbeFitRef.current;
      const highContrastProbeAccepted =
        captureValidated &&
        probeResult?.rimContrastLuma != null &&
        probeResult.rimContrastLuma >= CIRCLE_THRESHOLDS.lowContrastSceneThreshold;
      const merged = mergeGeometry(smoothRef.current, probeTarget, 0.45);
      setGuide({ ...merged, liveProbeAgree: highContrastProbeAccepted });
      setLiveProbeAgree(highContrastProbeAccepted);

      const now = Date.now();
      if (captureValidated) {
        if (stableSinceRef.current == null) {
          stableSinceRef.current = now;
        }
        setFitStable(
          now - stableSinceRef.current >= SCAN_ALIGNMENT.stableHoldMs,
        );
      } else {
        const fitThreshold = captureFitThreshold(probeResult);
        const alignmentOk =
          detail.steady &&
          fitMeta != null &&
          probeFresh &&
          fitMeta.fitPercent >= fitThreshold;
        if (alignmentOk) {
          if (stableSinceRef.current == null) {
            stableSinceRef.current = now;
          }
          setFitStable(
            now - stableSinceRef.current >= SCAN_ALIGNMENT.stableHoldMs,
          );
        } else {
          stableSinceRef.current = null;
          setFitStable(false);
        }
      }
      return;
    }

    const calibratedLiveRadius = liveTarget.radiusPx * radiusCalibRef.current;
    const probeAgree =
      probeTarget != null &&
      liveTarget.radiusPx > 4 &&
      isProbeRadiusAgree(probeTarget, calibratedLiveRadius);

    const liveEdgeReliable =
      detail.lidFound &&
      detail.effectiveLidDiameterPx > 0 &&
      detail.previewWidth > 0;
    const darkProbeAccepted =
      captureValidated &&
      (probeResult?.rimContrastLuma == null ||
        probeResult.rimContrastLuma < 90);
    const highContrastProbeAccepted =
      captureValidated &&
      probeResult?.rimContrastLuma != null &&
      probeResult.rimContrastLuma >= CIRCLE_THRESHOLDS.lowContrastSceneThreshold;
    const probeAgreed =
      probeAgree || darkProbeAccepted || highContrastProbeAccepted;
    setLiveProbeAgree(probeAgreed);

    const fitMeta = lastProbeFitRef.current;
    const hasProbeFit = fitMeta != null && probeFresh;
    const showProbeFit = hasProbeFit || (captureValidated && fitMeta != null);
    const displayTarget: ScreenLidLock = {
      ...liveTarget,
      radiusPx: liveTarget.radiusPx * radiusCalibRef.current,
      ...(showProbeFit && fitMeta != null ? fitMeta : {}),
      source: showProbeFit ? 'probe' : 'live',
      liveProbeAgree: probeAgreed,
      fitPercent: showProbeFit
        ? fitMeta!.fitPercent
        : liveTarget.fitPercent,
      fitTier: showProbeFit ? fitMeta!.fitTier : liveTarget.fitTier,
      diameterMm: showProbeFit ? fitMeta!.diameterMm : undefined,
      sizePreview: showProbeFit ? fitMeta!.sizePreview : undefined,
    };

    const merged = mergeGeometry(smoothRef.current, displayTarget, 0.32);
    setGuide(merged);

    const now = Date.now();
    if (captureValidated) {
      if (stableSinceRef.current == null) {
        stableSinceRef.current = now;
      }
      setFitStable(
        now - stableSinceRef.current >= SCAN_ALIGNMENT.stableHoldMs,
      );
    } else {
      const fitThreshold = captureFitThreshold(probeResult);
      const alignmentOk =
        detail.steady &&
        (probeAgreed || !liveEdgeReliable || darkProbeAccepted) &&
        fitMeta != null &&
        probeFresh &&
        fitMeta.fitPercent >= fitThreshold;
      if (alignmentOk) {
        if (stableSinceRef.current == null) {
          stableSinceRef.current = now;
        }
        setFitStable(
          now - stableSinceRef.current >= SCAN_ALIGNMENT.stableHoldMs,
        );
      } else {
        stableSinceRef.current = null;
        setFitStable(false);
      }
    }
  }, [
    enabled,
    liveStatus,
    detail,
    detail.cardFound,
    detail.lidFound,
    detail.lidCentered,
    detail.steady,
    detail.previewWidth,
    detail.previewHeight,
    detail.effectiveLidDiameterPx,
    probeResult,
    probeAtMs,
    captureValidated,
    liveTick,
  ]);

  useEffect(() => {
    if (!enabled || captureValidated || stableSinceRef.current == null) {
      return;
    }
    const id = setInterval(() => {
      const since = stableSinceRef.current;
      if (since == null) {
        return;
      }
      setFitStable(Date.now() - since >= SCAN_ALIGNMENT.stableHoldMs);
    }, 120);
    return () => clearInterval(id);
  }, [enabled, guide?.fitPercent, detail.steady, captureValidated]);

  return { guide, fitStable, liveProbeAgree };
}

function mergeGeometry(
  smooth: { cx: number; cy: number; radiusPx: number; ready: boolean },
  target: ScreenLidLock,
  alpha: number,
): ScreenLidLock {
  if (!smooth.ready) {
    smooth.cx = target.cx;
    smooth.cy = target.cy;
    smooth.radiusPx = target.radiusPx;
    smooth.ready = true;
    return target;
  }
  return {
    ...target,
    cx: lerp(smooth.cx, target.cx, alpha),
    cy: lerp(smooth.cy, target.cy, alpha),
    radiusPx: lerp(smooth.radiusPx, target.radiusPx, alpha),
  };
}
