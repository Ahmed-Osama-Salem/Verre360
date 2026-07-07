import { useEffect, useRef, useState } from 'react';
import { NativeEventEmitter, NativeModules } from 'react-native';
import {
  computeGravityTiltPlane,
  isPhoneParallelByGravity,
} from '../vision/phoneTilt';
import { PHONE_TILT } from '../vision/captureCalibration';

const ACCELEROMETER_EVENT = 'RNSensorsAccelerometer';

type AccelerometerNative = {
  isAvailable: () => Promise<boolean>;
  setUpdateInterval: (intervalMs: number) => void;
  startUpdates: () => void;
  stopUpdates: () => void;
  addListener?: (event: string) => void;
  removeListeners?: (count: number) => void;
};

function getAccelerometerNative(): AccelerometerNative | null {
  const module = NativeModules.RNSensorsAccelerometer as
    | AccelerometerNative
    | undefined;
  return module ?? null;
}

export type PhoneTiltState = {
  /** Streak-smoothed — used for capture gates. */
  phoneParallel: boolean;
  /** Instant reading — used for live level UI. */
  instantParallel: boolean;
  lateralGravityFraction: number;
  /** Normalized gravity in screen plane — drives bullseye position. */
  gravityX: number;
  gravityY: number;
  sensorAvailable: boolean;
};

const INITIAL: PhoneTiltState = {
  phoneParallel: true,
  instantParallel: true,
  lateralGravityFraction: 0,
  gravityX: 0,
  gravityY: 0,
  sensorAvailable: false,
};

/**
 * Tracks phone tilt via accelerometer while scanning.
 * Portrait hold, camera on back pointing at the lid — lateral gravity rises
 * when the phone tilts toward the user (perspective scale error).
 *
 * Avoids importing `react-native-sensors` directly — that package throws at
 * module load when the native binary has not been rebuilt yet.
 */
export function usePhoneTiltMonitor(enabled: boolean): PhoneTiltState {
  const [state, setState] = useState<PhoneTiltState>(INITIAL);
  const parallelStreakRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      parallelStreakRef.current = 0;
      setState(INITIAL);
      return;
    }

    const accNative = getAccelerometerNative();
    if (accNative == null) {
      setState(prev => ({
        ...prev,
        sensorAvailable: false,
        phoneParallel: true,
      }));
      return;
    }

    let subscription: { remove: () => void } | null = null;
    let cancelled = false;

    const onReading = (x: number, y: number, z: number) => {
      const plane = computeGravityTiltPlane(x, y, z);
      const instantParallel = isPhoneParallelByGravity(
        plane.lateralGravityFraction,
      );
      if (instantParallel) {
        parallelStreakRef.current += 1;
      } else {
        parallelStreakRef.current = 0;
      }
      const phoneParallel =
        parallelStreakRef.current >= PHONE_TILT.parallelStreakSamples;
      setState({
        phoneParallel,
        instantParallel,
        lateralGravityFraction: plane.lateralGravityFraction,
        gravityX: plane.gravityX,
        gravityY: plane.gravityY,
        sensorAvailable: true,
      });
    };

    void (async () => {
      try {
        await accNative.isAvailable();
        if (cancelled) {
          return;
        }

        accNative.setUpdateInterval(PHONE_TILT.sampleIntervalMs);
        const emitter = new NativeEventEmitter(accNative);
        subscription = emitter.addListener(
          ACCELEROMETER_EVENT,
          ({ x, y, z }: { x: number; y: number; z: number }) => {
            onReading(x, y, z);
          },
        );
        // Register listener before startUpdates to avoid native warning.
        accNative.startUpdates();
      } catch {
        if (!cancelled) {
          setState(prev => ({
            ...prev,
            sensorAvailable: false,
            phoneParallel: true,
          }));
        }
      }
    })();

    return () => {
      cancelled = true;
      parallelStreakRef.current = 0;
      subscription?.remove();
      try {
        accNative.stopUpdates();
      } catch {
        // Native module may already be torn down.
      }
    };
  }, [enabled]);

  return state;
}
