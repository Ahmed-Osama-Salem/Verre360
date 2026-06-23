import {
  ActivityIndicator,
  Alert,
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
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  CommonResolutions,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  type Photo,
} from 'react-native-vision-camera';
import type { Image } from 'react-native-nitro-image';
import ScanGuideOverlay from '../components/ScanGuideOverlay';
import ScanCoachSheet from '../components/ScanCoachSheet';
import ScanAnalyzingOverlay from '../components/ScanAnalyzingOverlay';
import ScanAura from '../components/ScanAura';
import ScanToast from '../components/ScanToast';
import CameraScanHeader from '../components/CameraScanHeader';
import { useLiveScan } from '../hooks/useLiveScan';
import { LIVE_SCAN, SCAN_SESSION } from '../vision/captureCalibration';
import type { AppStackParamList, MainTabParamList } from '../Navigation/types';
import { analyzeCircleFromCapturedPhoto } from '../vision/circleAnalyzer';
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
  shouldReopenCoachOnFailure,
  getScanFailureCategory,
} from '../vision/scanSessionCopy';
import { SCAN_ACTIVATING_MS, type ScanAuraStatus } from '../hooks/useScanAura';
import { scanHaptics } from '../utils/scanHaptics';
import { logFinalScanMeasurement } from '../vision/scanLogger';
import {
  buildScanFailureAlertMessage,
  SHOW_SCAN_FAILURE_DEBUG_ALERT,
} from '../vision/scanFailureDebug';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { getLiveScanMessage } from '../vision/liveScanStatus';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { typography } from '../theme/typography';

type Navigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Scan'>,
  NativeStackNavigationProp<AppStackParamList>
>;

const CAPTURE_SIZE = ms(76);
const SCAN_TOAST_ABOVE_SHUTTER = ms(132);

const sleep = (delayMs: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, delayMs);
  });

const CameraScan = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission, canRequestPermission } =
    useCameraPermission();
  const photoOutput = usePhotoOutput({
    containerFormat: 'jpeg',
    quality: 0.9,
    targetResolution: CommonResolutions.FHD_4_3,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCapturePending, setIsCapturePending] = useState(false);
  const [coachVisible, setCoachVisible] = useState(true);
  const [scanActive, setScanActive] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [scanTimedOut, setScanTimedOut] = useState(false);
  const [captureFlash, setCaptureFlash] = useState(false);
  const [scanToast, setScanToast] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [captureValidated, setCaptureValidated] = useState(false);
  const [captureGuidance, setCaptureGuidance] = useState<string | null>(null);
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

  const bothDetectedLive = detail.cardFound && detail.lidFound;
  const captureConfirmed = captureValidated && bothDetectedLive;
  const overlayStatus =
    captureConfirmed ? 'ready' : status === 'ready' ? 'align' : status;

  const cameraOutputs = useMemo(() => {
    if (frameOutput == null || isAnalyzing) {
      return [photoOutput];
    }
    return [photoOutput, frameOutput];
  }, [photoOutput, frameOutput, isAnalyzing]);

  const auraEnabled = isScanAuraEnabled({
    coachVisible,
    hasPermission,
    scanActive,
    isActivating,
    isAnalyzing,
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
      }),
    [
      status,
      detail,
      scanActive,
      isActivating,
      isAnalyzing,
      captureFlash,
      captureValidated,
    ],
  );

  useEffect(() => {
    if (auraStatus === 'ready' && prevAuraStatusRef.current !== 'ready') {
      scanHaptics.ready();
    }
    prevAuraStatusRef.current = auraStatus;
  }, [auraStatus]);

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
    setCaptureValidated(false);
    setCaptureGuidance(null);
    setCaptureFlash(false);
  }, []);

  const dismissScanToast = useCallback(() => {
    setScanToast(null);
  }, []);

  const showScanToast = useCallback(
    (copy: { title: string; message: string }, reopenCoach = false) => {
      setScanToast(copy);
      scanHaptics.failure();
      if (reopenCoach) {
        setCoachVisible(true);
      }
    },
    [],
  );

  const showScanFailure = useCallback(
    (
      copy: { title: string; message: string },
      samples: ScanSampleRecord[],
      reopenCoach = false,
    ) => {
      showScanToast(copy, reopenCoach);
      if (!SHOW_SCAN_FAILURE_DEBUG_ALERT) {
        return;
      }
      Alert.alert(
        copy.title,
        buildScanFailureAlertMessage(copy, samples, logLinesRef.current),
        [{ text: 'OK' }],
      );
    },
    [showScanToast],
  );

  useEffect(() => {
    if (!hasPermission && canRequestPermission) {
      requestPermission();
    }
  }, [hasPermission, canRequestPermission, requestPermission]);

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

        const result = await analyzeCircleFromCapturedPhoto(photo, {
          verbose: false,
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
        if (phase === 'probe' && sample.accepted) {
          setCaptureValidated(true);
          setCaptureGuidance(null);
        } else if (phase === 'probe' && !sample.accepted) {
          const category = getScanFailureCategory(sample.skipReason);
          if (category === 'card') {
            setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeCardHint);
          } else if (category === 'lid') {
            setCaptureGuidance(SCAN_GUIDE_COPY.liveProbeLidHint);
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
    [appendLog, isCapturePending, photoOutput],
  );

  const finishSession = useCallback(async () => {
    if (finishStartedRef.current) {
      return;
    }
    finishStartedRef.current = true;
    sessionFinishingRef.current = true;
    setCaptureFlash(true);
    setScanActive(false);
    setIsAnalyzing(true);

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

    const logSink = (line: string) => appendLog(line);
    const summary: ScanSessionSummary = {
      ...aggregateScanSession(samplesRef.current, logSink),
      logLines: [...logLinesRef.current],
    };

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
      showScanFailure(
        getScanFailureToast(samplesRef.current),
        [...samplesRef.current],
        shouldReopenCoachOnFailure(samplesRef.current),
      );
      resetSession();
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
      sampleDiametersMm,
    });

    appendLog('── Navigating to result ──');

    scanHaptics.success();
    setTimeout(() => setCaptureFlash(false), 1100);

    navigation.navigate('ScanResult', {
      filePath: representative.filePath,
      result,
    });
    setIsAnalyzing(false);
  }, [appendLog, captureSample, navigation, resetSession, showScanFailure]);

  finishSessionRef.current = finishSession;

  const startScan = useCallback(() => {
    if (isAnalyzing || scanActive || isActivating) {
      return;
    }
    dismissScanToast();
    resetSession();
    setScanTimedOut(false);
    appendLog('── Scan session started ──');
    appendLog(
      `Hold lid and card in frame — photo checks start after ${
        SCAN_SESSION.probeStartDelayMs / 1000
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
    dismissScanToast,
    isAnalyzing,
    isActivating,
    resetSession,
    scanActive,
  ]);

  // Background probe captures — must pass before burst (capture-gated ready).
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
      if (elapsed < SCAN_SESSION.probeStartDelayMs) {
        return;
      }
      if (status === 'searching' && !detail.cardFound && !detail.lidFound) {
        return;
      }
      const probeShots = samplesRef.current.filter(
        s => s.phase === 'probe',
      ).length;
      if (probeShots >= SCAN_SESSION.maxProbeShots) {
        return;
      }
      captureSample('probe');
    };

    const id = setInterval(tick, SCAN_SESSION.probeIntervalMs);
    return () => clearInterval(id);
  }, [
    scanActive,
    isAnalyzing,
    isCapturePending,
    captureSample,
    status,
    detail.cardFound,
    detail.lidFound,
  ]);

  // Accepted probe + live sees both → burst + aggregate.
  useEffect(() => {
    if (!scanActive || isAnalyzing || !captureConfirmed) {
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
  }, [scanActive, isAnalyzing, captureConfirmed]);

  // Session timeout.
  useEffect(() => {
    if (!scanActive || isAnalyzing) {
      return;
    }
    const timer = setTimeout(() => {
      appendLog('── Session timed out (no validated capture) ──');
      for (const sample of samplesRef.current) {
        appendLog(formatSampleLogLine(sample));
      }
      setScanActive(false);
      setScanTimedOut(true);
      showScanFailure(
        getScanTimeoutToast(),
        [...samplesRef.current],
        true,
      );
    }, LIVE_SCAN.antiLockoutMs);
    return () => clearTimeout(timer);
  }, [scanActive, isAnalyzing, appendLog, showScanFailure]);

  const goHome = useCallback(() => {
    navigation.navigate('Home');
  }, [navigation]);

  const openSetupGuide = useCallback(() => {
    dismissScanToast();
    setCoachVisible(true);
  }, [dismissScanToast]);

  const scanSessionActive = scanActive || isActivating;
  const scanBannerMessage = useMemo(
    () =>
      getScanBannerMessage({
        coachVisible,
        isAnalyzing,
        scanTimedOut,
        scanActive,
        isActivating,
        auraStatus,
        liveStatus: status,
        captureValidated,
        bothDetectedLive,
        captureGuidance,
      }),
    [
      coachVisible,
      isAnalyzing,
      scanTimedOut,
      scanActive,
      isActivating,
      auraStatus,
      status,
      captureValidated,
      bothDetectedLive,
      captureGuidance,
    ],
  );
  const scanBannerVariant = getScanBannerVariant(
    status,
    isAnalyzing,
    captureValidated,
    bothDetectedLive,
  );
  const headerSubtitle = scanBannerMessage ?? SCAN_GUIDE_COPY.cameraSubtitle;
  const showHeaderSubtitle = !coachVisible;
  const showScanFeedback = scanSessionActive || isAnalyzing || scanTimedOut;

  const header = (
    <CameraScanHeader
      topInset={insets.top}
      onGoHome={goHome}
      onOpenSetupGuide={openSetupGuide}
      showSetupGuide={!coachVisible && !isAnalyzing}
      showSubtitle={showHeaderSubtitle}
      subtitle={headerSubtitle}
      subtitleVariant={showScanFeedback ? scanBannerVariant : 'default'}
    />
  );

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
    !isAnalyzing && !scanActive && !isActivating && !coachVisible;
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

      {isAnalyzing ? null : (
        <ScanGuideOverlay
          status={overlayStatus}
          detail={detail}
          compactTop={showScanFeedback}
        />
      )}

      <ScanAura status={auraStatus} enabled={auraEnabled} />

      {header}

      {coachVisible ? (
        <ScanCoachSheet onStart={() => setCoachVisible(false)} />
      ) : null}

      <ScanToast
        visible={scanToast != null}
        title={scanToast?.title ?? ''}
        message={scanToast?.message ?? ''}
        onDismiss={dismissScanToast}
        bottomOffset={insets.bottom + SCAN_TOAST_ABOVE_SHUTTER}
      />

      <View
        style={[styles.bottomBar, { paddingBottom: insets.bottom + ms(20) }]}
      >
        {isAnalyzing ? (
          <ScanAnalyzingOverlay bottomInset={0} />
        ) : (
          <>
            {showBottomCaptureLabel ? (
              <Text style={styles.captureLabel}>{captureLabel}</Text>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                styles.captureButtonOuter,
                (shutterReady || (shutterEnabled && !scanTimedOut)) &&
                  styles.captureButtonReady,
                scanSessionActive &&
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
                  scanSessionActive &&
                    !shutterReady &&
                    styles.captureButtonInnerScanning,
                ]}
              />
            </Pressable>
          </>
        )}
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
