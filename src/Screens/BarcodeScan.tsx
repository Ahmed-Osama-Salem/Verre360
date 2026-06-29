import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  isScannedCode,
  useCameraDevice,
  useCameraPermission,
  useObjectOutput,
  type ScannedObject,
} from 'react-native-vision-camera';
import BarcodeGlassHeader from '../components/barcode/BarcodeGlassHeader';
import BarcodeLookupStatus from '../components/barcode/BarcodeLookupStatus';
import BarcodeScanFrame from '../components/barcode/BarcodeScanFrame';
import ScanAura from '../components/ScanAura';
import { lookupProductBarcode } from '../api/productBarcodeLookup';
import { isValidBarcode, normalizeBarcode } from '../api/normalizeBarcode';
import { navigateAfterBarcodeLookup, type BarcodeLookupNavigation } from '../utils/navigateAfterBarcodeLookup';
import { SCAN_GUIDE_COPY } from '../copy/scanGuideCopy';
import { scanHaptics } from '../utils/scanHaptics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ms } from '../theme/scale';
import { screenStyles } from '../theme/screenStyles';

type Navigation = BarcodeLookupNavigation;

const BARCODE_TYPES = ['ean-13', 'ean-8', 'upc-e', 'code-128'] as const;

const BarcodeScan = () => {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission, canRequestPermission } =
    useCameraPermission();
  const [isLoading, setIsLoading] = useState(false);
  const [detected, setDetected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    SCAN_GUIDE_COPY.barcodeCameraLooking,
  );
  const scanLockRef = useRef(false);

  const handleBarcode = useCallback(
    async (rawValue: string) => {
      if (scanLockRef.current) {
        return;
      }
      const barcode = normalizeBarcode(rawValue);
      if (!isValidBarcode(barcode)) {
        return;
      }

      scanLockRef.current = true;
      setDetected(true);
      setIsLoading(true);
      setError(null);
      setStatusMessage(SCAN_GUIDE_COPY.barcodeCameraLoading);
      scanHaptics.success();

      try {
        const lookup = await lookupProductBarcode(barcode);
        navigateAfterBarcodeLookup(navigation, lookup);
      } catch {
        scanLockRef.current = false;
        setDetected(false);
        setIsLoading(false);
        setError(SCAN_GUIDE_COPY.barcodeCameraError);
        setStatusMessage(SCAN_GUIDE_COPY.barcodeCameraLooking);
        scanHaptics.failure();
      }
    },
    [navigation],
  );

  const onObjectsScanned = useCallback(
    (objects: ScannedObject[]) => {
      if (scanLockRef.current || isLoading) {
        return;
      }
      for (const object of objects) {
        if (!isScannedCode(object)) {
          continue;
        }
        const value = object.value?.trim();
        if (value) {
          void handleBarcode(value);
          break;
        }
      }
    },
    [handleBarcode, isLoading],
  );

  const objectOutput = useObjectOutput({
    types: [...BARCODE_TYPES],
    onObjectsScanned,
  });

  const cameraOutputs = useMemo(() => [objectOutput], [objectOutput]);

  if (!hasPermission) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <BarcodeGlassHeader
          title={SCAN_GUIDE_COPY.barcodeCameraTitle}
          topInset={0}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.permissionBody}>
          {canRequestPermission ? (
            <>
              <Text style={styles.permissionTitle}>Camera access needed</Text>
              <Text style={styles.permissionMessage}>
                We use the camera to read product barcodes on your jar.
              </Text>
              <TouchableOpacity
                style={screenStyles.primaryButton}
                onPress={() => requestPermission()}
              >
                <Text style={screenStyles.primaryButtonText}>Allow camera</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.permissionTitle}>Enable camera in Settings</Text>
              <TouchableOpacity
                style={screenStyles.primaryButton}
                onPress={() => Linking.openSettings()}
              >
                <Text style={screenStyles.primaryButtonText}>Open Settings</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  if (device == null) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <BarcodeGlassHeader
          title={SCAN_GUIDE_COPY.barcodeCameraTitle}
          topInset={0}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.permissionBody}>
          <Text style={styles.permissionTitle}>No camera found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Camera
        style={StyleSheet.absoluteFill}
        isActive={hasPermission && !isLoading}
        device={device}
        outputs={cameraOutputs}
      />

      <ScanAura status={detected ? 'success' : 'searching'} enabled />

      <View style={styles.overlay}>
        <BarcodeGlassHeader
          title={SCAN_GUIDE_COPY.barcodeCameraTitle}
          subtitle={SCAN_GUIDE_COPY.barcodeCameraSubtitle}
          topInset={insets.top}
          onBack={() => navigation.goBack()}
        />

        <BarcodeScanFrame scanning={!isLoading} success={detected} />

        <View style={styles.statusHost}>
          <BarcodeLookupStatus
            message={error ?? statusMessage}
            loading={isLoading}
            variant={error ? 'error' : detected ? 'success' : 'default'}
          />
        </View>

        <View style={{ height: insets.bottom + ms(24) }} />
      </View>
    </View>
  );
};

export default BarcodeScan;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
  },
  statusHost: {
    paddingHorizontal: ms(24),
    paddingBottom: ms(8),
  },
  permissionBody: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: ms(24),
    gap: ms(12),
  },
  permissionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: ms(20),
    color: colors.text,
    textAlign: 'center',
  },
  permissionMessage: {
    fontFamily: fonts.regular,
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: ms(8),
  },
});
