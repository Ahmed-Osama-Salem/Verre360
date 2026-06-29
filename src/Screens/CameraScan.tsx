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
import ScanAura from '../components/ScanAura';
import CameraScanHeader, {
  getCameraHeaderHeight,
} from '../components/CameraScanHeader';
import ScanSceneModeBar from '../components/ScanSceneModeBar';
import { useLiveScan } from '../hooks/useLiveScan';
import { useLidGuideOverlay } from '../hooks/useLidGuideOverlay';
import {
  SCAN_ALIGNMENT,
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
  formatSampleLogLine,
  hasAcceptedSample,
  pickRepresentativeSample,
  type ScanSampleRecord,
  type ScanSessionSummary,
} from '../vision/scanSessionAggregator';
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
  type ScanFailureCategory,
} from '../vision/scanSessionCopy';
import { SCAN_ACTIVATING_MS, type ScanAuraStatus } from '../hooks/useScanAura';
import { scanHaptics } from '../utils/scanHaptics';
import { formatContourExtractionLine } from '../vision/contour/contourExtractionLog';
import { logFinalScanMeasurement } from '../vision/scanLogger';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { getLiveScanMessage, type ScreenLidLock } from '../vision/liveScanStatus';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { SCAN_PERF } from '../vision/scanPerfProfile';
import { typography } from '../theme/typography';

type CameraScanRoute = RouteProp<ScanFlowParamList, 'CameraScan'>;

type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<ScanFlowParamList, 'CameraScan'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList>,
    NativeStackNavigationProp<AppStackParamList>
  >
>;

const CAPTURE_SIZE = ms(76);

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
  const [captureReady, setCaptureReady] = useState(false);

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
    logLinesRef.current = [];
    shotIndexRef.current = 0;
    sessionFinishingRef.current = false;
    captureFiredRef.current = false;
    finishStartedRef.current = false;
    lastProbeAtRef.current = 0;
    validatedAtRef.current = 0;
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

  const captureSample = useCallback(
    async (
      phase: ScanSampleRecord['phase'],
    ): Promise<ScanSampleRecord | null> => {
      if (isCapturePending) {
        return null;
      }
      setIsCapturePending(true);
      setPhotoCaptureInProgress(true);
      const photoHolder: { current: Photo | null } = { current: null };
      const imageHolder: { current: Image | null } = { current: null };
      try {
        photoHolder.current = await photoOutput.capturePhoto(
          { flashMode: 'off', enableShutterSound: false },
          {},
        );
        const photo = photoHolder.current;
        scanHaptics.capture();

        if (__DEV__) {
          logPhotoCapture(photo);
        }

        const liveFillRatio =
          detail.previewWidth > 0 && detail.previewHeight > 0
            ? detail.effectiveLidDiameterPx /
              Math.min(detail.previewWidth, detail.previewHeight)
            : undefined;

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

        let filePath: string;
        if (phase === 'burst') {
          imageHolder.current = await photo.toImageAsync();
          const saved = await saveOrientedScanImage(imageHolder.current);
          filePath = saved.filePath;
          await syncOverlayToOrientedFile(result, saved);
        } else {
          filePath = await photo.saveToTemporaryFileAsync();
        }

        shotIndexRef.current += 1;
        const sample = buildSampleRecord(
          shotIndexRef.current,
          phase,
          filePath,
          result,
        );
        samplesRef.current.push(sample);
        appendLog(formatSampleLogLine(sample));
        if (__DEV__ && result.extractionDiagnostics != null) {
          appendLog(
            `[${phase.toUpperCase()} #${sample.index}] extraction ${formatContourExtractionLine(
              result.extractionDiagnostics,
              result.extractionDiagnostics.phase,
            )}`,
          );
        }
        if (phase === 'probe') {
          if (result.isCircular && result.scanOverlay?.chosen != null) {
            setLastProbeResult(result);
            setLastProbeAtMs(Date.now());
          }
          if (sample.accepted) {
            setCaptureValidated(true);
            setCaptureGuidance(null);
            validatedAtRef.current = Date.now();
          } else {
            const category = getScanFailureCategory(sample.skipReason);
            if (category === 'contrast') {
              setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeContrastHint);
            } else if (category === 'card') {
              setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeCardHint);
            } else if (category === 'lid') {
              setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeLidHint);
            }
          }
        }
        return sample;
      } catch (error) {
        appendLog(
          `[${phase.toUpperCase()}] ERROR — ${
            error instanceof Error ? error.message : 'capture failed'
          }`,
        );
        return null;
      } finally {
        disposeOnce(imageHolder);
        disposeOnce(photoHolder);
        setPhotoCaptureInProgress(false);
        setIsCapturePending(false);
      }
    },
    [
      appendLog,
      detail,
      isCapturePending,
      photoOutput,
      sceneMode,
    ],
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

    appendLog('── Capture validated — finishing session ──');
    appendLog(
      `Accepted probes: ${
        samplesRef.current.filter(s => s.phase === 'probe' && s.accepted).length
      } · total samples: ${samplesRef.current.length}`,
    );

    for (let i = 0; i < SCAN_SESSION.burstCount; i += 1) {
      if (i > 0) {
        await sleep(SCAN_SESSION.burstGapMs);
      }
      appendLog(`Burst capture ${i + 1}/${SCAN_SESSION.burstCount}…`);
      await captureSample('burst');
    }

    setIsCapturing(false);
    setIsAnalyzing(true);

    const logSink = (line: string) => appendLog(line);
    setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingMatching);
    let summary: ScanSessionSummary = {
      ...aggregateScanSession(samplesRef.current, logSink),
      logLines: [...logLinesRef.current],
    };

    // Neighboring catalog sizes are only ~5 mm apart, so an ambiguous or
    // low-confidence first read can flip between two sizes. Capture a few more
    // shots and re-aggregate before committing to a result.
    const closest = summary.closestMatch;
    const needsConfirm =
      summary.medianMm != null &&
      closest != null &&
      (closest.ambiguous || closest.confidence === 'low');
    if (needsConfirm) {
      setAnalyzingLabel(SCAN_GUIDE_COPY.analyzingConfirming);
      appendLog(
        `── Ambiguous match (Size ${closest!.sizeCode}, ${closest!.confidence}${
          closest!.ambiguous ? ', ambiguous' : ''
        }) — capturing ${SCAN_SESSION.confirmBurstCount} more to confirm ──`,
      );
      for (let i = 0; i < SCAN_SESSION.confirmBurstCount; i += 1) {
        await sleep(SCAN_SESSION.burstGapMs);
        appendLog(
          `Confirm capture ${i + 1}/${SCAN_SESSION.confirmBurstCount}…`,
        );
        await captureSample('burst');
      }
      summary = {
        ...aggregateScanSession(samplesRef.current, logSink),
        logLines: [...logLinesRef.current],
      };
    }

    const lastSample = samplesRef.current[samplesRef.current.length - 1];
    const lastResult = lastSample?.result ?? null;

    const sampleDiametersMm = summary.samples
      .filter(s => s.accepted && s.measuredMm != null)
      .map(s => s.measuredMm!);

    if (summary.medianMm == null || summary.acceptedCount === 0) {
      appendLog('── Result: no valid lid measurement ──');
      for (const sample of samplesRef.current) {
        appendLog(formatSampleLogLine(sample));
      }
      logFinalScanMeasurement({
        ok: false,
        finalDiameterMm: null,
        sampleDiametersMm,
        scaleSource: lastResult?.scaleSource,
        skipReasons: samplesRef.current
          .filter(sample => !sample.accepted)
          .map(sample => sample.skipReason ?? 'unknown'),
      });
      showScanFailure(resolveFailureToast(samplesRef.current), [
        ...samplesRef.current,
      ]);
      resetSession();
      setIsCapturing(false);
      setTimeout(() => setCaptureFlash(false), 1100);
      setIsAnalyzing(false);
      return;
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

    logFinalScanMeasurement({
      ok: true,
      finalDiameterMm: summary.medianMm,
      rawDiameterMm: representative.result.rawDiameterMm ?? null,
      diameterPx: representative.result.diameterPx,
      scaleSource: result.scaleSource,
      matchedSizeCode: summary.closestMatch?.sizeCode ?? null,
      matchedNominalMm: summary.closestMatch?.nominalMm ?? null,
      confidence: summary.closestMatch?.confidence ?? null,
      rimContrastLuma: representative.result.rimContrastLuma ?? null,
      sampleDiametersMm,
    });

    clearFailureStreak();
    scanHaptics.success();
    setTimeout(() => setCaptureFlash(false), 1100);
    resetSession();

    appendLog('── Navigating to result ──');

    navigation.navigate('ScanResult', {
      filePath: representative.filePath,
      result,
      productSession,
    });
    setIsAnalyzing(false);
  }, [
    appendLog,
    captureSample,
    navigation,
    resetSession,
    showScanFailure,
    resolveFailureToast,
    clearFailureStreak,
    productSession,
  ]);

  finishSessionRef.current = finishSession;

  const startScan = useCallback(() => {
    if (isAnalyzing || scanActive || isActivating) {
      return;
    }
    dismissScanToast();
    resetSession();
    setScanTimedOut(false);
    scanStartedLiveReadyRef.current = detail.cardFound && detail.lidFound;
    const probeDelayMs = scanStartedLiveReadyRef.current
      ? SCAN_SESSION.probeStartDelayMsReady
      : SCAN_SESSION.probeStartDelayMs;
    appendLog('── Scan session started ──');
    appendLog(
      `Hold lid and card in frame — photo checks start after ${
        probeDelayMs / 1000
      }s`,
    );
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
        captureFiredRef.current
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

  // Once a probe photo passes analysis, wait briefly then burst.
  useEffect(() => {
    if (!captureValidated) {
      setCaptureReady(false);
      validatedAtRef.current = 0;
      return;
    }
    if (validatedAtRef.current <= 0) {
      validatedAtRef.current = Date.now();
    }
    const remaining = Math.max(
      0,
      SCAN_ALIGNMENT.stableHoldMs - (Date.now() - validatedAtRef.current),
    );
    const id = setTimeout(() => {
      setCaptureReady(true);
    }, remaining);
    return () => clearTimeout(id);
  }, [captureValidated]);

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
        appendLog(
          '── Timeout — finishing with accepted probe measurement(s) ──',
        );
        captureFiredRef.current = true;
        sessionFinishingRef.current = true;
        finishSessionRef.current?.();
        return;
      }
      appendLog('── Session timed out (no validated capture) ──');
      for (const sample of samplesRef.current) {
        appendLog(formatSampleLogLine(sample));
      }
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
    setCoachVisible(true);
  }, [dismissScanToast]);

  const scanSessionActive = scanActive || isActivating || isCapturing;
  const displayGuide = isLockedCapturing ? frozenLidGuide : lidGuide;
  const showAccurateLidCircle =
    displayGuide != null && (scanSessionActive || isLockedCapturing);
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
        fitStable,
        isLockedCapturing,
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
      fitStable,
      isLockedCapturing,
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
      : isCapturing || isLockedCapturing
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

  const sceneBarTop = getCameraHeaderHeight(insets.top, {
    hasProduct: showProductInHeader,
    hasSubtitle: showHeaderSubtitle && !showProductInHeader,
  }) + ms(6);
  const showSceneModeBar = !coachVisible && !isAnalyzing && !isCapturing;

  const header = (
    <CameraScanHeader
      topInset={insets.top}
      onBack={handleBack}
      onOpenSetupGuide={openSetupGuide}
      showSetupGuide={!coachVisible && !isAnalyzing && !isCapturing}
      showSubtitle={showHeaderSubtitle && !showProductInHeader}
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
    !coachVisible;
  const shutterReady = scanActive && isReady && !isAnalyzing;

  const captureLabel =
    scanActive && !isAnalyzing
      ? captureGuidance ??
        (bothDetectedLive && !captureValidated
          ? SCAN_GUIDE_COPY.liveVerifying
          : getLiveScanMessage(status))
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
        compactTop={
          scanSessionActive || isAnalyzing || overlayMode === 'failed'
        }
        mode={overlayMode}
        message={overlayMessage}
        title={overlayTitle}
        variant={overlayVariant}
        showAccurateLidCircle={showAccurateLidCircle}
        isLockedCapturing={isLockedCapturing}
        isBurstCapturing={isCapturing}
      />

      {showAccurateLidCircle && displayGuide != null ? (
        <AccurateLidCircleOverlay
          lock={displayGuide}
          lockedCapture={isLockedCapturing}
        />
      ) : null}

      <ScanAura status={auraStatus} enabled={auraEnabled} />

      {header}
      {/* {sceneModeBar} */}

      {coachVisible ? (
        <ScanCoachSheet onStart={() => setCoachVisible(false)} />
      ) : null}

      <View
        style={[styles.bottomBar, { paddingBottom: insets.bottom + ms(20) }]}
      >
        {showBottomCaptureLabel ? (
          <Text style={styles.captureLabel}>{captureLabel}</Text>
        ) : null}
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
});
