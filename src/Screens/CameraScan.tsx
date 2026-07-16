import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  type Photo,
} from 'react-native-vision-camera';
import type { Image } from 'react-native-nitro-image';
import ScanGuideOverlay, {
  AccurateLidCircleOverlay,
  type ScanOverlayMode,
  type ScanOverlayVariant,
} from '../components/ScanGuideOverlay';
import ScanCoachSheet from '../components/ScanCoachSheet';
import ScanRescanModal from '../components/ScanRescanModal';
import ScanDebugCopyPanel from '../components/ScanDebugCopyPanel';
import ScanSessionHud from '../components/ScanSessionHud';
import ScanAura from '../components/ScanAura';
import CameraScanHeader, {
  getCameraHeaderHeight,
} from '../components/CameraScanHeader';
import ScanSceneModeBar from '../components/ScanSceneModeBar';
import { useLiveScan } from '../hooks/useLiveScan';
import { useLidGuideOverlay } from '../hooks/useLidGuideOverlay';
import { usePhoneTiltMonitor } from '../hooks/usePhoneTiltMonitor';
import { useScanHudDensity } from '../hooks/useScanHudDensity';
import {
  SCAN_CAPTURE_READINESS,
  SCAN_SESSION,
} from '../vision/captureCalibration';
import type {
  AppStackParamList,
  MainTabParamList,
  ScanFlowParamList,
} from '../Navigation/types';
import {
  analyzeCircleFromCapturedPhoto,
  type CircleScanResult,
  type SceneMode,
} from '../vision/circleAnalyzer';
import { saveOrientedScanImage } from '../vision/saveDisplayScanImage';
import { syncOverlayToOrientedFile } from '../vision/syncOverlayToSavedImage';
import { logPhotoCapture } from '../vision/scanOverlayDiagnostics';
import { setPhotoCaptureInProgress } from '../vision/liveScanWorklet';
import { disposeOnce } from '../vision/safeDispose';
import {
  aggregateScanSession,
  buildAggregatedResult,
  buildSampleRecord,
  getProbeBaselineCardLongEdgePx,
  hasAcceptedSample,
  pickRepresentativeSample,
  type ScanSampleRecord,
  type ScanSessionSummary,
} from '../vision/scanSessionAggregator';
import { verifyScanSession } from '../vision/scanSessionVerification';
import { buildScanDebugReport } from '../vision/scanDebugReport';
import { logVerificationResult } from '../vision/scanSessionVerificationLog';
import {
  logSessionOutcomeFromSummary,
  logShotMeasurement,
} from '../vision/scanMeasurementLog';
import {
  isScanAuraEnabled,
  mapScanAuraStatus,
} from '../vision/mapScanAuraStatus';
import {
  getScanBannerMessage,
  getScanBannerVariant,
  getScanSessionCopy,
  getScanFailureToast,
  getScanTimeoutToast,
  getScanFailureCategory,
  getDominantFailureCategory,
  getProgressiveFailureToast,
  getVerificationRescanModalCopy,
  type ScanFailureCategory,
  type ScanRescanModalCopy,
} from '../vision/scanSessionCopy';
import { SCAN_ACTIVATING_MS, type ScanAuraStatus } from '../hooks/useScanAura';
import { scanHaptics } from '../utils/scanHaptics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import {
  getLiveScanMessage,
  type LiveScanDetail,
  type LiveScanStatus,
  type ScreenLidLock,
} from '../vision/liveScanStatus';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { SCAN_PERF } from '../vision/scanPerfProfile';
import { typography } from '../theme/typography';
import {
  buildCaptureReadinessSnapshot,
  evaluateCaptureReadiness,
  getDistanceGuidanceState,
  ReadinessHoldTracker,
  type CaptureReadinessSnapshot,
} from '../vision/scanCaptureReadiness';
import {
  logCaptureReadinessBurstStarted,
  logCaptureReadinessProgress,
  resetCaptureReadinessLog,
} from '../vision/scanCaptureReadinessLog';
import {
  getScanFrameMetrics,
  getScanHudHostTop,
} from '../vision/scanGuideLayout';

type CameraScanRoute = RouteProp<ScanFlowParamList, 'CameraScan'>;

type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'CameraScan'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList>,
    NativeStackNavigationProp<AppStackParamList>
  >
>;

const CAPTURE_SIZE = ms(76);

/** UI-only debounce before showing the GO green, so a briefly oscillating
 * captureValidated doesn't flicker the frame. Does not delay capture. */
const GO_DEBOUNCE_MS = 130;

const sleep = (delayMs: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, delayMs);
  });

const CameraScan = () => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<CameraScanRoute>();
  const productSession = route.params?.productSession;

  const cameraFlowSubtitle = useMemo(() => {
    if (productSession?.flowMode === 'validation') {
      return SCAN_GUIDE_COPY.cameraCopyValidation;
    }
    if (productSession?.flowMode === 'discovery') {
      return SCAN_GUIDE_COPY.cameraCopyDiscovery;
    }
    return SCAN_GUIDE_COPY.cameraSubtitle;
  }, [productSession?.flowMode]);

  const insets = useSafeAreaInsets();
  const hudDensity = useScanHudDensity();
  const scanGuideLayout = useMemo(() => getScanFrameMetrics(), []);
  const hudHostTop = useMemo(
    () => getScanHudHostTop(insets.top, hudDensity),
    [hudDensity, insets.top],
  );
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission, canRequestPermission } =
    useCameraPermission();
  const photoOutput = usePhotoOutput({
    containerFormat: 'jpeg',
    quality: SCAN_PERF.photoQuality,
    targetResolution: SCAN_PERF.photoTargetResolution,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCapturePending, setIsCapturePending] = useState(false);
  const [coachVisible, setCoachVisible] = useState(true);

  const [sceneMode, setSceneMode] = useState<SceneMode>('auto');
  const [scanActive, setScanActive] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [scanTimedOut, setScanTimedOut] = useState(false);
  const [captureFlash, setCaptureFlash] = useState(false);
  const [scanToast, setScanToast] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [rescanModal, setRescanModal] = useState<ScanRescanModalCopy | null>(
    null,
  );
  const [sessionDebugLog, setSessionDebugLog] = useState<string | null>(null);
  const [captureValidated, setCaptureValidated] = useState(false);
  const [lastProbeResult, setLastProbeResult] =
    useState<CircleScanResult | null>(null);
  const [lastProbeAtMs, setLastProbeAtMs] = useState(0);
  const [captureGuidance, setCaptureGuidance] = useState<string | null>(null);
  const [analyzingLabel, setAnalyzingLabel] = useState<string>(
    SCAN_GUIDE_COPY.analyzingMeasuring,
  );
  const [frozenLidGuide, setFrozenLidGuide] = useState<ScreenLidLock | null>(
    null,
  );
  const [isCapturing, setIsCapturing] = useState(false);
  const samplesRef = useRef<ScanSampleRecord[]>([]);
  const pendingSaveTasksRef = useRef<Promise<void>[]>([]);
  const activatingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevAuraStatusRef = useRef<ScanAuraStatus>('idle');
  const logLinesRef = useRef<string[]>([]);
  const shotIndexRef = useRef(0);
  const sessionFinishingRef = useRef(false);
  const captureFiredRef = useRef(false);
  const finishStartedRef = useRef(false);
  const finishSessionRef = useRef<(() => Promise<void>) | null>(null);
  const scanStartedAtRef = useRef(0);
  const scanStartedLiveReadyRef = useRef(false);
  const lastProbeAtRef = useRef(0);
  const goodFitHapticFiredRef = useRef(false);
  const validatedAtRef = useRef(0);
  const readinessSnapshotRef = useRef<CaptureReadinessSnapshot | null>(null);
  const readinessTrackerRef = useRef(new ReadinessHoldTracker());
  const detailRef = useRef<LiveScanDetail | null>(null);
  const statusRef = useRef<LiveScanStatus>('searching');
  const phoneParallelRef = useRef(true);
  const [captureReady, setCaptureReady] = useState(false);
  // GO state + hold ring — pure observers of captureValidated / the existing
  // readiness tick. Never read by capture logic.
  const [goActive, setGoActive] = useState(false);
  const [holdHeldMs, setHoldHeldMs] = useState(0);

  const phoneTiltEnabled = hasPermission && !isAnalyzing && !coachVisible;
  const phoneTilt = usePhoneTiltMonitor(phoneTiltEnabled);
  useEffect(() => {
    phoneParallelRef.current = phoneTilt.phoneParallel;
  }, [phoneTilt.phoneParallel]);

  const liveScanEnabled =
    hasPermission &&
    device != null &&
    !isAnalyzing &&
    !coachVisible &&
    scanActive;
  const { status, detail, frameOutput } = useLiveScan({
    enabled: liveScanEnabled,
    debug: false,
  });
  detailRef.current = detail;
  statusRef.current = status;

  const lidGuideEnabled = scanActive && !isAnalyzing && !coachVisible;
  const { guide: lidGuide, fitStable } = useLidGuideOverlay({
    enabled: lidGuideEnabled,
    liveStatus: status,
    detail,
    probeResult: lastProbeResult,
    probeAtMs: lastProbeAtMs,
    captureValidated,
  });

  const bothDetectedLive = detail.cardFound && detail.lidFound;
  const isHoldWaitingForBurst =
    captureValidated && !captureReady && !isCapturing && !isAnalyzing;
  const isLockedCapturing = (captureValidated || isCapturing) && !isAnalyzing;
  const captureConfirmed = captureValidated && captureReady;
  const overlayStatus = isLockedCapturing
    ? 'ready'
    : captureConfirmed
    ? 'ready'
    : captureValidated
    ? 'align'
    : fitStable && captureValidated
    ? 'align'
    : status === 'ready'
    ? 'align'
    : status;

  const cameraOutputs = useMemo(() => {
    if (frameOutput == null || isAnalyzing) {
      return [photoOutput];
    }
    return [photoOutput, frameOutput];
  }, [photoOutput, frameOutput, isAnalyzing]);

  const auraEnabled =
    SCAN_PERF.enableScanAura &&
    isScanAuraEnabled({
      coachVisible,
      hasPermission,
      scanActive,
      isActivating,
      isAnalyzing,
      isCapturing,
      captureFlash,
    });

  const auraStatus = useMemo(
    () =>
      mapScanAuraStatus({
        liveStatus: status,
        detail,
        scanActive,
        isActivating,
        isAnalyzing,
        captureFlash,
        captureValidated,
        isCapturing,
      }),
    [
      status,
      detail,
      scanActive,
      isActivating,
      isAnalyzing,
      captureFlash,
      captureValidated,
      isCapturing,
    ],
  );

  useEffect(() => {
    if (auraStatus === 'ready' && prevAuraStatusRef.current !== 'ready') {
      scanHaptics.ready();
    }
    prevAuraStatusRef.current = auraStatus;
  }, [auraStatus]);

  useEffect(() => {
    if (fitStable && !goodFitHapticFiredRef.current) {
      goodFitHapticFiredRef.current = true;
      scanHaptics.goodFit();
    }
    if (!fitStable) {
      goodFitHapticFiredRef.current = false;
    }
  }, [fitStable]);

  useEffect(() => {
    if (!captureValidated || lidGuide == null || frozenLidGuide != null) {
      return;
    }
    setFrozenLidGuide({
      ...lidGuide,
      liveProbeAgree: true,
      fitTier: 'good',
    });
  }, [captureValidated, lidGuide, frozenLidGuide]);

  useEffect(
    () => () => {
      if (activatingTimerRef.current != null) {
        clearTimeout(activatingTimerRef.current);
      }
    },
    [],
  );

  const appendLog = useCallback((line: string) => {
    logLinesRef.current.push(line);
  }, []);

  const resetSession = useCallback(() => {
    samplesRef.current = [];
    pendingSaveTasksRef.current = [];
    logLinesRef.current = [];
    shotIndexRef.current = 0;
    sessionFinishingRef.current = false;
    captureFiredRef.current = false;
    finishStartedRef.current = false;
    lastProbeAtRef.current = 0;
    validatedAtRef.current = 0;
    readinessSnapshotRef.current = null;
    readinessTrackerRef.current.reset(Date.now());
    resetCaptureReadinessLog();
    scanStartedLiveReadyRef.current = false;
    goodFitHapticFiredRef.current = false;
    if (activatingTimerRef.current != null) {
      clearTimeout(activatingTimerRef.current);
      activatingTimerRef.current = null;
    }
    setCaptureValidated(false);
    setCaptureReady(false);
    setLastProbeResult(null);
    setLastProbeAtMs(0);
    setCaptureGuidance(null);
    setCaptureFlash(false);
    setFrozenLidGuide(null);
    setIsCapturing(false);
    setIsAnalyzing(false);
    setIsActivating(false);
    setScanActive(false);
    setScanTimedOut(false);
    setScanToast(null);
    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingMeasuring);
  }, []);

  const dismissScanToast = useCallback(() => {
    setScanToast(null);
  }, []);

  const dismissRescanModal = useCallback(() => {
    setRescanModal(null);
  }, []);

  // Debug-copy tooling (this report + the copy panels in ScanResult /
  // ScanRescanModal / the compact bar below) is dev-only — every consumer
  // already guards on `debugLog != null`, so returning null here in
  // production hides all of it without touching those components.
  const buildSessionDebugLog = useCallback(
    (
      outcome: 'show' | 'rescan' | 'fail',
      summary: ScanSessionSummary,
      verification: ReturnType<typeof verifyScanSession> | null,
      result: CircleScanResult | null,
    ) => {
      if (!__DEV__) {
        return null;
      }
      return buildScanDebugReport({
        logLines: logLinesRef.current,
        summary,
        verification,
        result,
        outcome,
      });
    },
    [],
  );

  // Failures surface inside the guide frame — user stays on camera to retry.
  const showScanToast = useCallback(
    (copy: { title: string; message: string }) => {
      setScanToast(copy);
      scanHaptics.failure();
    },
    [],
  );

  const showScanFailure = useCallback(
    (
      copy: { title: string; message: string },
      _samples: ScanSampleRecord[],
    ) => {
      showScanToast(copy);
    },
    [showScanToast],
  );

  // Progressive coaching: when the same failure category repeats across
  // consecutive sessions, escalate to a more specific micro-tip that points at
  // the setup guide instead of repeating the same generic message.
  const failureStreakRef = useRef<{
    category: ScanFailureCategory;
    count: number;
  }>({ category: 'other', count: 0 });

  const resolveFailureToast = useCallback((samples: ScanSampleRecord[]) => {
    const category = getDominantFailureCategory(samples);
    const streak = failureStreakRef.current;
    if (category !== 'other' && category === streak.category) {
      streak.count += 1;
    } else {
      failureStreakRef.current = { category, count: 1 };
    }
    if (category !== 'other' && failureStreakRef.current.count >= 2) {
      return getProgressiveFailureToast(category);
    }
    return getScanFailureToast(samples);
  }, []);

  const clearFailureStreak = useCallback(() => {
    failureStreakRef.current = { category: 'other', count: 0 };
  }, []);

  useEffect(() => {
    if (!hasPermission && canRequestPermission) {
      requestPermission();
    }
  }, [hasPermission, canRequestPermission, requestPermission]);

  // Clear locked circle / capturing UI when leaving the camera (e.g. result page).
  useFocusEffect(
    useCallback(() => {
      return () => {
        resetSession();
      };
    }, [resetSession]),
  );

  // Shared failure logging so capture-stage and analyze-stage errors produce
  // the exact same log shape as the original single try/catch did.
  const logCaptureFailure = useCallback(
    (phase: ScanSampleRecord['phase'], error: unknown) => {
      logShotMeasurement(
        {
          index: shotIndexRef.current + 1,
          phase,
          filePath: '',
          accepted: false,
          skipReason: error instanceof Error ? error.message : 'capture failed',
          measuredMm: null,
          nominalMm: null,
          sizeCode: null,
          tilted: false,
          phoneTilted: false,
          result: {
            isCircular: false,
            circularity: 0,
            aspectRatio: 0,
            confidence: 0,
            failureReason:
              error instanceof Error ? error.message : 'capture failed',
          },
        },
        appendLog,
      );
    },
    [appendLog],
  );

  // Capture-only stage, split out of the original captureSample so the burst
  // orchestrator below can fire the next capture before analyzing the
  // current one. Never throws — mirrors the original blanket try/catch by
  // resolving to null on any failure, which callers treat as "no sample".
  const capturePhotoRaw = useCallback(
    async (
      phase: ScanSampleRecord['phase'],
    ): Promise<{ photo: Photo; captureMs: number } | null> => {
      const perfCaptureStartMs = __DEV__ ? Date.now() : 0;
      try {
        const photo = await photoOutput.capturePhoto(
          { flashMode: 'off', enableShutterSound: false },
          {},
        );
        const captureMs = __DEV__ ? Date.now() - perfCaptureStartMs : 0;
        scanHaptics.capture();
        if (__DEV__) {
          logPhotoCapture(photo);
        }
        return { photo, captureMs };
      } catch (error) {
        logCaptureFailure(phase, error);
        return null;
      }
    },
    [photoOutput, logCaptureFailure],
  );

  // Analyze-and-build-sample stage — identical logic/order to the original
  // captureSample's post-capture body. analyzeCircleFromCapturedPhoto and
  // everything downstream of it (aggregation, verification, matching) is
  // untouched; only capture was pulled out of this function.
  const analyzeCapturedPhoto = useCallback(
    async (
      photo: Photo,
      phase: ScanSampleRecord['phase'],
      perfCaptureMs: number,
    ): Promise<ScanSampleRecord | null> => {
      const photoHolder: { current: Photo | null } = { current: photo };
      const burstImageHolder: { current: Image | null } = { current: null };
      try {
        const liveFillRatio =
          detail.previewWidth > 0 && detail.previewHeight > 0
            ? detail.effectiveLidDiameterPx /
              Math.min(detail.previewWidth, detail.previewHeight)
            : undefined;

        const perfAnalyzeStartMs = __DEV__ ? Date.now() : 0;
        const result = await analyzeCircleFromCapturedPhoto(photo, {
          verbose: __DEV__,
          sceneMode,
          liveLidFillRatio:
            phase === 'burst' &&
            liveFillRatio != null &&
            liveFillRatio > 0 &&
            detail.lidFound
              ? liveFillRatio
              : undefined,
        });
        const perfAnalyzeMs = __DEV__ ? Date.now() - perfAnalyzeStartMs : 0;

        // Burst-phase disk save (display-oriented JPEG + debug overlay sync)
        // never feeds the measurement — `result` above is already final.
        // `toImageAsync()` must still happen now, before `photo` is disposed
        // below, but the actual disk write is kicked off in the background
        // so it doesn't block the next burst capture; only the
        // representative sample's path is awaited later, before navigation.
        let filePath = '';
        if (phase === 'burst') {
          burstImageHolder.current = await photo.toImageAsync();
        } else {
          filePath = await photo.saveToTemporaryFileAsync();
        }

        shotIndexRef.current += 1;
        const baselineCardLongEdgePx = getProbeBaselineCardLongEdgePx(
          samplesRef.current,
        );
        const sample = buildSampleRecord(
          shotIndexRef.current,
          phase,
          filePath,
          result,
          { baselineCardLongEdgePx },
        );
        samplesRef.current.push(sample);

        if (__DEV__) {
          appendLog(
            `[perf] ${phase.toUpperCase()} #${
              sample.index
            } capture=${perfCaptureMs}ms analyze=${perfAnalyzeMs}ms` +
              (phase === 'burst' ? ' save=pending' : ''),
          );
          if (result.perfStages != null && result.perfStages.length > 0) {
            appendLog(
              `[perf-stage] ${phase.toUpperCase()} #${sample.index} ` +
                result.perfStages.map(s => `${s.name}=${s.ms}ms`).join(' '),
            );
          }
        }

        if (phase === 'burst' && burstImageHolder.current != null) {
          const image = burstImageHolder.current;
          // Ownership of `image` transfers to the background task below;
          // the outer finally must no longer dispose it.
          burstImageHolder.current = null;
          const saveTask = (async () => {
            const perfSaveStartMs = __DEV__ ? Date.now() : 0;
            try {
              const saved = await saveOrientedScanImage(image);
              sample.filePath = saved.filePath;
              await syncOverlayToOrientedFile(result, saved);
              if (__DEV__) {
                appendLog(
                  `[perf] BURST #${sample.index} save=${
                    Date.now() - perfSaveStartMs
                  }ms (background)`,
                );
              }
            } catch (error) {
              // Display-only save; a failure here must not drop an
              // already-computed measurement from the session pool.
              if (__DEV__) {
                appendLog(
                  `save failed: ${
                    error instanceof Error ? error.message : String(error)
                  }`,
                );
              }
            } finally {
              disposeOnce({ current: image });
            }
          })();
          pendingSaveTasksRef.current.push(saveTask);
        }

        logShotMeasurement(sample, appendLog);
        if (phase === 'probe') {
          if (result.isCircular && result.scanOverlay?.chosen != null) {
            setLastProbeResult(result);
            setLastProbeAtMs(Date.now());
          }
          if (sample.accepted) {
            setCaptureValidated(true);
            setCaptureGuidance(null);
          } else {
            const category = getScanFailureCategory(sample.skipReason);
            if (category === 'contrast') {
              setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeContrastHint);
            } else if (category === 'card') {
              setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeCardHint);
            } else if (category === 'lid') {
              setCaptureGuidance(
                detail.cardFound && detail.lidFound
                  ? SCAN_GUIDE_COPY.liveProbeGapHint
                  : SCAN_GUIDE_COPY.liveProbeLidHint,
              );
            }
          }
        }
        return sample;
      } catch (error) {
        logCaptureFailure(phase, error);
        return null;
      } finally {
        disposeOnce(burstImageHolder);
        disposeOnce(photoHolder);
      }
    },
    [appendLog, detail, sceneMode, logCaptureFailure],
  );

  // Sequential capture+analyze, used by the background probe scheduler.
  // Behaviorally identical to the original captureSample: isCapturePending
  // and photoCaptureInProgress both span the full capture+analyze duration.
  const captureSample = useCallback(
    async (
      phase: ScanSampleRecord['phase'],
    ): Promise<ScanSampleRecord | null> => {
      if (isCapturePending) {
        return null;
      }
      setIsCapturePending(true);
      setPhotoCaptureInProgress(true);
      try {
        const captured = await capturePhotoRaw(phase);
        if (captured == null) {
          return null;
        }
        return await analyzeCapturedPhoto(
          captured.photo,
          phase,
          captured.captureMs,
        );
      } finally {
        setPhotoCaptureInProgress(false);
        setIsCapturePending(false);
      }
    },
    [isCapturePending, capturePhotoRaw, analyzeCapturedPhoto],
  );

  // Burst orchestration only: fires the next shot's capturePhoto() while the
  // current shot's analyzeCircleFromCapturedPhoto() is still running, so the
  // native camera and the JS/OpenCV analysis overlap instead of serializing.
  // Analysis itself always stays strictly sequential — only ever one
  // analyzeCapturedPhoto() call in flight at a time, in original shot order.
  // If an overlapped capture ever fails, falls back to plain sequential
  // capture-then-analyze for the remaining shots in this burst.
  const runOverlappedBurst = useCallback(
    async (
      count: number,
      logLabel: string,
      leadingGap: boolean,
    ): Promise<void> => {
      if (count <= 0) {
        return;
      }
      setPhotoCaptureInProgress(true);
      const batchStartMs = __DEV__ ? Date.now() : 0;
      let sequentialEstimateMs = 0;
      let overlapEnabled = true;
      let overlapAttempts = 0;
      let overlapWaitTotalMs = 0;

      try {
        if (leadingGap) {
          await sleep(SCAN_SESSION.burstGapMs);
        }
        let current = await capturePhotoRaw('burst');

        for (let i = 0; i < count; i += 1) {
          let pendingNext: Promise<{
            photo: Photo;
            captureMs: number;
          } | null> | null = null;

          if (overlapEnabled && i + 1 < count) {
            // Same inter-shot spacing as the sequential loop — only the fire
            // point (before vs. after analyze) changes.
            await sleep(SCAN_SESSION.burstGapMs);
            pendingNext = capturePhotoRaw('burst');
            overlapAttempts += 1;
          }

          let analyzeMs = 0;
          if (current != null) {
            const analyzeStartMs = __DEV__ ? Date.now() : 0;
            const capturedShot = current;
            await analyzeCapturedPhoto(
              capturedShot.photo,
              'burst',
              capturedShot.captureMs,
            );
            analyzeMs = __DEV__ ? Date.now() - analyzeStartMs : 0;
            sequentialEstimateMs += capturedShot.captureMs + analyzeMs;
          }

          if (i + 1 < count) {
            if (pendingNext != null) {
              const waitStartMs = __DEV__ ? Date.now() : 0;
              const resolved = await pendingNext;
              const waitMs = __DEV__ ? Date.now() - waitStartMs : 0;
              overlapWaitTotalMs += waitMs;
              if (__DEV__) {
                const hiddenMs = Math.max(0, analyzeMs - waitMs);
                appendLog(
                  `[perf-overlap] ${logLabel} shot#${
                    i + 2
                  } capture fired during analyze#${i + 1}; ` +
                    `waitedForPhoto=${waitMs}ms hiddenBehindAnalyze≈${hiddenMs}ms`,
                );
              }
              if (resolved == null) {
                // Requirement: if the overlapped capture fails for any
                // reason, fall back to the original sequential behavior for
                // the rest of this burst instead of trying to recover it.
                overlapEnabled = false;
                if (__DEV__) {
                  appendLog(
                    `[perf-overlap] ${logLabel} overlapped capture failed — falling back to sequential capture for remaining shots`,
                  );
                }
                current = await capturePhotoRaw('burst');
              } else {
                current = resolved;
              }
            } else {
              await sleep(SCAN_SESSION.burstGapMs);
              current = await capturePhotoRaw('burst');
            }
          }
        }
      } finally {
        setPhotoCaptureInProgress(false);
      }

      if (__DEV__) {
        const wallMs = Date.now() - batchStartMs;
        appendLog(
          `[perf-burst] ${logLabel} wall=${wallMs}ms sequentialEstimate=${sequentialEstimateMs}ms ` +
            `savedApprox=${Math.max(
              0,
              sequentialEstimateMs - wallMs,
            )}ms overlapAttempts=${overlapAttempts} totalWaitForPhoto=${overlapWaitTotalMs}ms`,
        );
      }
    },
    [appendLog, capturePhotoRaw, analyzeCapturedPhoto],
  );

  const finishSession = useCallback(async () => {
    if (finishStartedRef.current) {
      return;
    }
    finishStartedRef.current = true;
    sessionFinishingRef.current = true;
    setCaptureFlash(true);
    setIsCapturing(true);
    setScanActive(false);
    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingCapturing);

    await runOverlappedBurst(SCAN_SESSION.burstCount, 'BURST', false);

    setIsCapturing(false);
    setIsAnalyzing(true);

    const logSink = (line: string) => appendLog(line);
    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingMatching);
    let summary: ScanSessionSummary = {
      ...aggregateScanSession(samplesRef.current, logSink),
      logLines: [...logLinesRef.current],
    };

    if (summary.medianMm == null || summary.acceptedCount === 0) {
      logSessionOutcomeFromSummary('fail', summary, null, logSink);
      setSessionDebugLog(buildSessionDebugLog('fail', summary, null, null));
      showScanFailure(resolveFailureToast(samplesRef.current), [
        ...samplesRef.current,
      ]);
      resetSession();
      setIsCapturing(false);
      setTimeout(() => setCaptureFlash(false), 1100);
      setIsAnalyzing(false);
      return;
    }

    const runVerification = (isAfterConfirm: boolean) =>
      verifyScanSession({
        samples: samplesRef.current,
        medianMm: summary.medianMm,
        closestMatch: summary.closestMatch,
        isAfterConfirm,
      });

    const finishUnstableVerification = (
      verificationResult?: ReturnType<typeof runVerification>,
    ) => {
      const resolvedVerification = verificationResult ?? verification;
      logSessionOutcomeFromSummary(
        'rescan',
        summary,
        resolvedVerification,
        logSink,
      );
      setSessionDebugLog(
        buildSessionDebugLog('rescan', summary, resolvedVerification, null),
      );
      setRescanModal(getVerificationRescanModalCopy(resolvedVerification));
      scanHaptics.failure();
      resetSession();
      setIsCapturing(false);
      setTimeout(() => setCaptureFlash(false), 1100);
      setIsAnalyzing(false);
    };

    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingVerifying);
    let verification = runVerification(false);
    logVerificationResult(verification, summary.medianMm, logSink);

    if (verification.decision === 'rescan') {
      finishUnstableVerification();
      return;
    }

    if (verification.decision === 'confirm_burst') {
      setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingConfirming);
      await runOverlappedBurst(SCAN_SESSION.confirmBurstCount, 'CONFIRM', true);
      summary = {
        ...aggregateScanSession(samplesRef.current, logSink),
        logLines: [...logLinesRef.current],
      };
      if (summary.medianMm == null || summary.acceptedCount === 0) {
        finishUnstableVerification(verification);
        return;
      }
      setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingVerifying);
      verification = runVerification(true);
      logVerificationResult(verification, summary.medianMm, logSink);
      if (verification.decision !== 'show') {
        finishUnstableVerification(verification);
        return;
      }
    }

    const representative = pickRepresentativeSample(
      samplesRef.current,
      summary.medianMm,
    );
    if (representative == null) {
      setIsAnalyzing(false);
      return;
    }

    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingFinding);
    const result = buildAggregatedResult(
      representative,
      summary.medianMm,
      summary,
    );

    logSessionOutcomeFromSummary('show', summary, verification, logSink);

    const successDebugLog = buildSessionDebugLog(
      'show',
      summary,
      verification,
      result,
    );

    // Burst photo saves run in the background during capture/analysis/
    // verification above; only block here if one is still finishing.
    await Promise.all(pendingSaveTasksRef.current);

    clearFailureStreak();
    scanHaptics.success();
    setTimeout(() => setCaptureFlash(false), 1100);
    resetSession();

    navigation.navigate('ScanResult', {
      filePath: representative.filePath,
      result,
      productSession,
      debugLog: successDebugLog ?? undefined,
    });
    setIsAnalyzing(false);
  }, [
    appendLog,
    runOverlappedBurst,
    navigation,
    resetSession,
    showScanFailure,
    resolveFailureToast,
    clearFailureStreak,
    buildSessionDebugLog,
    productSession,
  ]);

  finishSessionRef.current = finishSession;

  const startScan = useCallback(() => {
    if (isAnalyzing || scanActive || isActivating) {
      return;
    }
    dismissScanToast();
    dismissRescanModal();
    setSessionDebugLog(null);
    resetSession();
    setScanTimedOut(false);
    scanStartedLiveReadyRef.current = detail.cardFound && detail.lidFound;
    scanHaptics.start();
    setIsActivating(true);
    if (activatingTimerRef.current != null) {
      clearTimeout(activatingTimerRef.current);
    }
    activatingTimerRef.current = setTimeout(() => {
      setIsActivating(false);
      scanStartedAtRef.current = Date.now();
      setScanActive(true);
      activatingTimerRef.current = null;
    }, SCAN_ACTIVATING_MS);
  }, [
    appendLog,
    detail.cardFound,
    detail.lidFound,
    dismissScanToast,
    dismissRescanModal,
    isAnalyzing,
    isActivating,
    resetSession,
    scanActive,
  ]);

  // Background probe captures — must pass before burst.
  useEffect(() => {
    if (!scanActive || isAnalyzing || sessionFinishingRef.current) {
      return;
    }

    const tick = () => {
      if (
        sessionFinishingRef.current ||
        isCapturePending ||
        captureFiredRef.current ||
        (SCAN_CAPTURE_READINESS.pauseProbesWhileHolding && captureValidated)
      ) {
        return;
      }
      const elapsed = Date.now() - scanStartedAtRef.current;
      const probeStartDelayMs = scanStartedLiveReadyRef.current
        ? SCAN_SESSION.probeStartDelayMsReady
        : SCAN_SESSION.probeStartDelayMs;
      if (elapsed < probeStartDelayMs) {
        return;
      }
      const probeShots = samplesRef.current.filter(
        s => s.phase === 'probe',
      ).length;
      if (probeShots >= SCAN_PERF.maxProbeShots) {
        return;
      }
      const sinceLastProbe = Date.now() - lastProbeAtRef.current;
      const liveHasSignal =
        status !== 'searching' || detail.cardFound || detail.lidFound;
      let probeIntervalMs: number = SCAN_PERF.probeIntervalMs;
      if (!captureValidated) {
        if (liveHasSignal && detail.cardFound && detail.lidFound) {
          probeIntervalMs = SCAN_PERF.probeIntervalMsAccelerated;
        } else if (elapsed > SCAN_SESSION.probeAccelerateAfterMs) {
          probeIntervalMs = SCAN_PERF.probeIntervalMsAccelerated;
        }
      }
      if (sinceLastProbe < probeIntervalMs) {
        return;
      }
      // When the live heuristic sees nothing, don't give up — the OpenCV
      // capture pipeline is much stronger and often measures dark/large lids
      // the preview misses. After a grace period, probe anyway on a slower
      // cadence so the session resolves instead of silently timing out.
      if (!liveHasSignal) {
        if (elapsed < SCAN_SESSION.blindProbeStartDelayMs) {
          return;
        }
        if (sinceLastProbe < SCAN_SESSION.blindProbeIntervalMs) {
          return;
        }
      }
      lastProbeAtRef.current = Date.now();
      captureSample('probe');
    };

    const id = setInterval(tick, SCAN_PERF.probeTickIntervalMs);
    return () => clearInterval(id);
  }, [
    scanActive,
    isAnalyzing,
    isCapturePending,
    captureSample,
    status,
    detail,
    captureValidated,
  ]);

  // UI-only debounce: show the GO green after captureValidated has held for
  // GO_DEBOUNCE_MS, clear it immediately when validation drops. Never read
  // by capture logic.
  useEffect(() => {
    if (!captureValidated) {
      setGoActive(false);
      setHoldHeldMs(0);
      return;
    }
    const id = setTimeout(() => setGoActive(true), GO_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [captureValidated]);

  // After probe accept, wait until live scene is ready then burst.
  useEffect(() => {
    if (!captureValidated) {
      readinessSnapshotRef.current = null;
      readinessTrackerRef.current.reset(Date.now());
      setCaptureReady(false);
      validatedAtRef.current = 0;
      return;
    }

    if (readinessSnapshotRef.current == null) {
      const lockAtMs = Date.now();
      const liveDetail = detailRef.current;
      if (liveDetail == null) {
        return;
      }
      readinessSnapshotRef.current = buildCaptureReadinessSnapshot(
        liveDetail,
        lockAtMs,
      );
      readinessTrackerRef.current.reset(lockAtMs);
      validatedAtRef.current = lockAtMs;
    }

    if (!SCAN_CAPTURE_READINESS.enabled) {
      const remaining = Math.max(
        0,
        SCAN_CAPTURE_READINESS.readyHoldMs -
          (Date.now() - validatedAtRef.current),
      );
      const id = setTimeout(() => {
        setCaptureReady(true);
      }, remaining);
      return () => clearTimeout(id);
    }

    if (captureReady || captureFiredRef.current) {
      return;
    }

    const tick = () => {
      const currentDetail = detailRef.current;
      if (currentDetail == null) {
        return;
      }
      const evalResult = evaluateCaptureReadiness(
        currentDetail,
        statusRef.current,
        readinessSnapshotRef.current,
        readinessTrackerRef.current,
        phoneParallelRef.current,
      );
      logCaptureReadinessProgress(evalResult);
      // Display-only observation of the hold timer for the progress ring.
      setHoldHeldMs(evalResult.heldMs);
      if (evalResult.readyForBurst) {
        logCaptureReadinessBurstStarted();
        setCaptureReady(true);
      }
    };

    tick();
    const id = setInterval(tick, SCAN_CAPTURE_READINESS.tickMs);
    return () => clearInterval(id);
  }, [captureValidated, captureReady]);

  // Validated probe → burst + aggregate.
  useEffect(() => {
    if (!scanActive || isAnalyzing || !captureReady) {
      if (!scanActive || isAnalyzing) {
        captureFiredRef.current = false;
      }
      return;
    }
    if (captureFiredRef.current) {
      return;
    }
    if (!hasAcceptedSample(samplesRef.current)) {
      return;
    }
    captureFiredRef.current = true;
    sessionFinishingRef.current = true;
    finishSessionRef.current?.();
  }, [scanActive, isAnalyzing, captureReady]);

  // Session timeout — salvage if we already have accepted probe(s).
  useEffect(() => {
    if (!scanActive || isAnalyzing) {
      return;
    }
    const timer = setTimeout(() => {
      if (
        !captureFiredRef.current &&
        !sessionFinishingRef.current &&
        hasAcceptedSample(samplesRef.current)
      ) {
        captureFiredRef.current = true;
        sessionFinishingRef.current = true;
        finishSessionRef.current?.();
        return;
      }
      const timeoutSummary = {
        ...aggregateScanSession(samplesRef.current, appendLog),
        logLines: [...logLinesRef.current],
      };
      logSessionOutcomeFromSummary('fail', timeoutSummary, null, appendLog);
      setSessionDebugLog(
        buildScanDebugReport({
          logLines: logLinesRef.current,
          summary: timeoutSummary,
          verification: null,
          result: null,
          outcome: 'fail',
        }),
      );
      setScanActive(false);
      setScanTimedOut(true);
      // Prefer a specific, actionable reason (card / lid / both not detected)
      // over a vague "timed out" when we actually captured and rejected photos.
      const timeoutToast =
        samplesRef.current.length > 0
          ? resolveFailureToast(samplesRef.current)
          : getScanTimeoutToast();
      showScanFailure(timeoutToast, [...samplesRef.current]);
    }, SCAN_PERF.antiLockoutMs);
    return () => clearTimeout(timer);
  }, [
    scanActive,
    isAnalyzing,
    appendLog,
    showScanFailure,
    resolveFailureToast,
  ]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('BarcodeHub');
  }, [navigation]);

  const goHome = useCallback(() => {
    navigation.navigate('Home');
  }, [navigation]);

  const openSetupGuide = useCallback(() => {
    dismissScanToast();
    dismissRescanModal();
    setCoachVisible(true);
  }, [dismissScanToast, dismissRescanModal]);

  const scanSessionActive = scanActive || isActivating || isCapturing;
  const displayGuide = isLockedCapturing ? frozenLidGuide : lidGuide;
  const showAccurateLidCircle =
    displayGuide != null && (scanSessionActive || isLockedCapturing);
  const distanceState = useMemo(
    () => getDistanceGuidanceState(detail, status),
    [detail, status],
  );
  const distanceGood =
    detail.cardFound && detail.lidFound && distanceState === 'good';
  const showSessionHud = !coachVisible && !isAnalyzing && !scanTimedOut;
  const scanBannerMessage = useMemo(
    () =>
      getScanBannerMessage({
        coachVisible,
        isAnalyzing,
        scanTimedOut,
        scanActive: scanActive || isCapturing,
        isActivating,
        auraStatus,
        liveStatus: status,
        captureValidated,
        bothDetectedLive,
        captureGuidance,
        steady: detail.steady,
        phoneParallel: phoneTilt.phoneParallel,
        fitStable,
        isLockedCapturing: isCapturing,
        isHoldWaitingForBurst,
        distanceState,
      }),
    [
      coachVisible,
      isAnalyzing,
      scanTimedOut,
      scanActive,
      isCapturing,
      isActivating,
      auraStatus,
      status,
      captureValidated,
      bothDetectedLive,
      captureGuidance,
      detail.steady,
      phoneTilt.phoneParallel,
      fitStable,
      isHoldWaitingForBurst,
      distanceState,
    ],
  );
  const scanBannerVariant = getScanBannerVariant(
    status,
    isAnalyzing,
    captureValidated,
    bothDetectedLive,
    fitStable,
    isLockedCapturing,
  );

  // All live feedback now lives inside the guide frame, so the header keeps a
  // static subtitle and shows it only when idle (not during scan/analyzing).
  const showHeaderSubtitle =
    !coachVisible &&
    !scanSessionActive &&
    !isAnalyzing &&
    !isCapturing &&
    !scanTimedOut;

  // Compose the in-frame feedback: live guidance while scanning, real progress
  // while analyzing, and the failure reason after a failed/timed-out session.
  const overlayMode: ScanOverlayMode = isAnalyzing
    ? 'analyzing'
    : scanToast != null && !scanSessionActive
    ? 'failed'
    : 'scanning';
  const overlayMessage =
    overlayMode === 'analyzing'
      ? analyzingLabel
      : overlayMode === 'failed'
      ? scanToast?.message ?? null
      : isHoldWaitingForBurst
      ? SCAN_GUIDE_COPY.liveHoldStillForCapture
      : isCapturing
      ? SCAN_GUIDE_COPY.liveLockedCapturing
      : scanBannerMessage;
  const overlayTitle =
    overlayMode === 'failed' ? scanToast?.title ?? null : null;
  const overlayVariant: ScanOverlayVariant =
    overlayMode === 'failed'
      ? 'warn'
      : overlayMode === 'analyzing'
      ? 'ready'
      : scanBannerVariant;

  const showProductInHeader =
    productSession != null && !coachVisible && !isAnalyzing;

  const sceneBarTop =
    getCameraHeaderHeight(insets.top, {
      hasProduct: showProductInHeader,
      hasSubtitle: showHeaderSubtitle && !showProductInHeader,
    }) + ms(6);
  const showSceneModeBar = !coachVisible && !isAnalyzing && !isCapturing;

  const showSetupGuideBtn = !coachVisible && !isAnalyzing && !isCapturing;

  const header = (
    <CameraScanHeader
      topInset={insets.top}
      onBack={handleBack}
      showSetupGuide={false}
      showSubtitle={false}
      subtitle={cameraFlowSubtitle}
      subtitleVariant="default"
      productSession={showProductInHeader ? productSession : undefined}
    />
  );

  const sceneModeBar = showSceneModeBar ? (
    <ScanSceneModeBar
      value={sceneMode}
      onChange={setSceneMode}
      style={{ top: sceneBarTop }}
      disabled={scanSessionActive}
    />
  ) : null;

  if (!hasPermission) {
    return (
      <View style={[styles.permissionScreen, { paddingTop: insets.top }]}>
        {header}
        <View style={styles.permissionBody}>
          {canRequestPermission ? (
            <>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.permissionTitle}>Camera access needed</Text>
              <Text style={styles.permissionMessage}>
                We use the camera to measure your lid and find the closest
                catalog size.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => requestPermission()}
              >
                <Text style={styles.primaryButtonText}>Allow camera</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.permissionTitle}>
                Enable camera in Settings
              </Text>
              <Text style={styles.permissionMessage}>
                Camera access is required to scan lids. Turn it on for Verre 360
                in your device settings.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => Linking.openSettings()}
              >
                <Text style={styles.primaryButtonText}>Open Settings</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  if (device == null) {
    return (
      <View style={[styles.permissionScreen, { paddingTop: insets.top }]}>
        {header}
        <View style={styles.permissionBody}>
          <Text style={styles.permissionTitle}>No camera found</Text>
          <Text style={styles.permissionMessage}>
            This device does not have a back camera available for scanning.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={goHome}>
            <Text style={styles.primaryButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const isReady = captureConfirmed;
  const shutterEnabled =
    !isAnalyzing &&
    !scanActive &&
    !isActivating &&
    !coachVisible &&
    (!phoneTilt.sensorAvailable || phoneTilt.phoneParallel);
  const shutterReady = scanActive && isReady && !isAnalyzing;

  const captureLabel =
    scanActive && !isAnalyzing
      ? captureGuidance ??
        (bothDetectedLive && !captureValidated
          ? SCAN_GUIDE_COPY.liveVerifying
          : getLiveScanMessage(status))
      : phoneTilt.sensorAvailable && !phoneTilt.phoneParallel
      ? SCAN_GUIDE_COPY.livePhoneTiltHint
      : getScanSessionCopy({
          auraStatus,
          coachVisible,
          isAnalyzing,
          scanTimedOut,
          scanIdle: !scanSessionActive,
        });
  const showBottomCaptureLabel =
    !coachVisible && !scanSessionActive && !isAnalyzing;

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        isActive={hasPermission}
        device={device}
        outputs={cameraOutputs}
      />

      <ScanGuideOverlay
        status={overlayStatus}
        detail={detail}
        mode={overlayMode}
        message={overlayMessage}
        title={overlayTitle}
        variant={overlayVariant}
        showAccurateLidCircle={showAccurateLidCircle}
        isLockedCapturing={isLockedCapturing}
        phoneTilt={phoneTilt}
        goActive={goActive}
        holdProgress={
          SCAN_CAPTURE_READINESS.enabled
            ? captureReady || isCapturing
              ? 1
              : Math.min(
                  1,
                  holdHeldMs / Math.max(1, SCAN_CAPTURE_READINESS.readyHoldMs),
                )
            : null
        }
        holdAutoFillMs={
          SCAN_CAPTURE_READINESS.enabled
            ? null
            : SCAN_CAPTURE_READINESS.readyHoldMs
        }
      />

      {showAccurateLidCircle && displayGuide != null ? (
        <AccurateLidCircleOverlay
          lock={displayGuide}
          lockedCapture={isLockedCapturing}
        />
      ) : null}

      <ScanAura status={auraStatus} enabled={auraEnabled} />
      {/* 
      {showSessionHud ? (
        <ScanSessionHud
          topInset={insets.top}
          panelTop={hudHostTop}
          frameSideInset={scanGuideLayout.frameSideInset}
          onBack={handleBack}
          productSession={showProductInHeader ? productSession : undefined}
          scanActive={scanSessionActive}
          cardFound={detail.cardFound}
          lidFound={detail.lidFound}
          distanceGood={distanceGood}
          distanceState={distanceState}
          isBurstCapturing={isCapturing}
        />
      ) : (
        header
      )}
      */}
      {header}
      {coachVisible ? (
        <ScanCoachSheet onStart={() => setCoachVisible(false)} />
      ) : null}

      <ScanRescanModal
        visible={rescanModal != null && !coachVisible}
        content={rescanModal}
        debugLog={sessionDebugLog}
        onScanAgain={dismissRescanModal}
        onSetupGuide={openSetupGuide}
      />

      {sessionDebugLog != null &&
      scanToast != null &&
      !scanSessionActive &&
      !coachVisible &&
      rescanModal == null ? (
        <View
          style={[styles.debugLogBar, { top: insets.top + ms(56) }]}
          pointerEvents="box-none"
        >
          <ScanDebugCopyPanel debugLog={sessionDebugLog} compact />
        </View>
      ) : null}

      <View
        style={[styles.bottomBar, { paddingBottom: insets.bottom + ms(20) }]}
      >
        {showBottomCaptureLabel ? (
          <Text style={styles.captureLabel}>{captureLabel}</Text>
        ) : null}
        <View style={styles.captureRow}>
          <View style={styles.captureRowSide} />
          <Pressable
            style={({ pressed }) => [
              styles.captureButtonOuter,
              (shutterReady || (shutterEnabled && !scanTimedOut)) &&
                styles.captureButtonReady,
              (scanSessionActive || isAnalyzing) &&
                !shutterReady &&
                styles.captureButtonScanning,
              pressed && shutterEnabled && styles.captureButtonPressed,
              !shutterEnabled && styles.captureButtonDisabled,
            ]}
            onPress={startScan}
            disabled={!shutterEnabled}
            accessibilityLabel={
              scanTimedOut ? 'Start scan again' : 'Start scan session'
            }
          >
            <View
              style={[
                styles.captureButtonInner,
                shutterReady && styles.captureButtonInnerReady,
                (scanSessionActive || isAnalyzing) &&
                  !shutterReady &&
                  styles.captureButtonInnerScanning,
              ]}
            />
          </Pressable>
          <View style={[styles.captureRowSide, styles.captureRowSideEnd]}>
            {showSetupGuideBtn ? (
              <TouchableOpacity
                onPress={openSetupGuide}
                accessibilityLabel="Open setup guide"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.85}
                style={styles.setupGuideBtn}
              >
                <Text style={styles.setupGuideText}>
                  {SCAN_GUIDE_COPY.setupGuideButton}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
};

export default CameraScan;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  permissionBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(28),
    gap: ms(14),
  },
  permissionTitle: {
    ...typography.sectionTitle,
    textAlign: 'center',
    marginTop: ms(8),
  },
  permissionMessage: {
    ...typography.sectionSubtitle,
    textAlign: 'center',
    marginBottom: ms(8),
  },
  primaryButton: {
    paddingVertical: ms(14),
    paddingHorizontal: ms(32),
    backgroundColor: colors.primary,
    borderRadius: ms(50),
    minWidth: ms(200),
    alignItems: 'center',
    marginTop: ms(8),
  },
  primaryButtonText: typography.button,
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 10,
    gap: ms(12),
    paddingHorizontal: ms(20),
  },
  phoneLevelHost: {
    width: '100%',
    alignItems: 'center',
  },
  captureRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(20),
  },
  captureRowSide: {
    flex: 1,
  },
  captureRowSideEnd: {
    alignItems: 'flex-end',
  },
  setupGuideBtn: {
    paddingVertical: ms(8),
    paddingHorizontal: ms(12),
    borderRadius: ms(18),
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: colors.primaryLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.18,
    shadowRadius: ms(4),
    elevation: 4,
  },
  setupGuideText: {
    fontFamily: fonts.semiBold,
    fontSize: ms(12),
    color: colors.primaryDark,
    letterSpacing: 0.2,
  },
  captureLabel: {
    fontFamily: fonts.medium,
    fontSize: ms(13),
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 0.3,
    textAlign: 'center',
    paddingHorizontal: ms(24),
  },
  captureButtonOuter: {
    width: CAPTURE_SIZE,
    height: CAPTURE_SIZE,
    borderRadius: CAPTURE_SIZE / 2,
    borderWidth: ms(4),
    borderColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  captureButtonReady: {
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: ms(10),
    elevation: 6,
  },
  captureButtonScanning: {
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  captureButtonInner: {
    width: CAPTURE_SIZE - ms(18),
    height: CAPTURE_SIZE - ms(18),
    borderRadius: (CAPTURE_SIZE - ms(18)) / 2,
    backgroundColor: colors.white,
  },
  captureButtonInnerReady: {
    backgroundColor: colors.primary,
  },
  captureButtonInnerScanning: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  captureButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.96 }],
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  debugLogBar: {
    position: 'absolute',
    left: ms(20),
    right: ms(20),
    zIndex: 25,
  },
});
