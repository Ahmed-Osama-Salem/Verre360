import { useEffect, useRef, useState } from 'react';
import { useFrameOutput } from 'react-native-vision-camera';
import {
  setLiveScanDebug,
  setLiveScanProcessingEnabled,
  setLiveScanSink,
} from '../vision/liveScanBridge';
import { liveScanOnFrame } from '../vision/liveScanWorklet';
import type { LiveScanDetail, LiveScanStatus } from '../vision/liveScanStatus';

const LIVE_FRAME_SIZE = { width: 240, height: 180 } as const;

const INITIAL_DETAIL: LiveScanDetail = {
  cardFound: false,
  lidFound: false,
  lidCentered: false,
  cardSide: null,
  steady: true,
  previewWidth: 0,
  previewHeight: 0,
  cardLongEdgePx: 0,
  cardSizeRatio: 0,
  effectiveLidDiameterPx: 0,
};

type UseLiveScanOptions = {
  enabled: boolean;
  debug?: boolean;
};

export function useLiveScan({ enabled, debug = false }: UseLiveScanOptions) {
  const [status, setStatus] = useState<LiveScanStatus>('searching');
  const [detail, setDetail] = useState<LiveScanDetail>(INITIAL_DETAIL);
  const sinkRef = useRef({ setStatus, setDetail });
  sinkRef.current = { setStatus, setDetail };

  useEffect(() => {
    setLiveScanSink(state => {
      sinkRef.current.setStatus(state.status);
      sinkRef.current.setDetail(state.detail);
    });
    return () => setLiveScanSink(null);
  }, []);

  useEffect(() => {
    setLiveScanDebug(debug);
  }, [debug]);

  useEffect(() => {
    setLiveScanProcessingEnabled(enabled);
    if (!enabled) {
      setStatus('searching');
      setDetail(INITIAL_DETAIL);
    }
    return () => setLiveScanProcessingEnabled(false);
  }, [enabled]);

  const frameOutput = useFrameOutput({
    targetResolution: LIVE_FRAME_SIZE,
    pixelFormat: 'yuv',
    dropFramesWhileBusy: true,
    onFrame: liveScanOnFrame,
    onFrameDropped: () => {},
  });

  // Always return frameOutput so Camera outputs stay stable on Android.
  return { status, detail, frameOutput };
}
