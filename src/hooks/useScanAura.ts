import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export const SCAN_ACTIVATING_MS = 700;

export type ScanAuraStatus =
  | 'idle'
  | 'activating'
  | 'searching'
  | 'cardDetected'
  | 'lidDetected'
  | 'ready'
  | 'capturing'
  | 'analyzing'
  | 'success';

type AuraConfig = {
  baseIntensity: number;
  breatheAmp: number;
  breatheMs: number;
  shimmerMs: number;
  pulseEveryMs: number;
  pulseAmp: number;
};

const CONFIG: Record<ScanAuraStatus, AuraConfig> = {
  idle: {
    baseIntensity: 0,
    breatheAmp: 0,
    breatheMs: 0,
    shimmerMs: 0,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
  activating: {
    baseIntensity: 0.55,
    breatheAmp: 0,
    breatheMs: 0,
    shimmerMs: 0,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
  searching: {
    baseIntensity: 0.58,
    breatheAmp: 0.18,
    breatheMs: 4800,
    shimmerMs: 14000,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
  cardDetected: {
    baseIntensity: 0.66,
    breatheAmp: 0.15,
    breatheMs: 4200,
    shimmerMs: 12000,
    pulseEveryMs: 3200,
    pulseAmp: 0.1,
  },
  lidDetected: {
    baseIntensity: 0.72,
    breatheAmp: 0.13,
    breatheMs: 3800,
    shimmerMs: 10000,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
  ready: {
    baseIntensity: 0.7,
    breatheAmp: 0.2,
    breatheMs: 3400,
    shimmerMs: 9000,
    pulseEveryMs: 2600,
    pulseAmp: 0.12,
  },
  capturing: {
    baseIntensity: 0.82,
    breatheAmp: 0,
    breatheMs: 0,
    shimmerMs: 0,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
  analyzing: {
    baseIntensity: 0.8,
    breatheAmp: 0.14,
    breatheMs: 2600,
    shimmerMs: 4800,
    pulseEveryMs: 1600,
    pulseAmp: 0.16,
  },
  success: {
    baseIntensity: 0.5,
    breatheAmp: 0,
    breatheMs: 0,
    shimmerMs: 0,
    pulseEveryMs: 0,
    pulseAmp: 0,
  },
};

export type ScanAuraMotion = {
  breathe: SharedValue<number>;
  pulse: SharedValue<number>;
  shimmer: SharedValue<number>;
  flash: SharedValue<number>;
  fade: SharedValue<number>;
  greenMix: SharedValue<number>;
  intensity: SharedValue<number>;
  syncBloom: SharedValue<number>;
};

function runBreathing(
  breathe: SharedValue<number>,
  amp: number,
  ms: number,
): void {
  if (ms <= 0 || amp <= 0) {
    breathe.value = 0;
    return;
  }
  breathe.value = withRepeat(
    withSequence(
      withTiming(amp, { duration: ms / 2, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: ms / 2, easing: Easing.inOut(Easing.sin) }),
    ),
    -1,
    false,
  );
}

function runShimmer(shimmer: SharedValue<number>, ms: number): void {
  if (ms <= 0) {
    shimmer.value = 0;
    return;
  }
  shimmer.value = 0;
  shimmer.value = withRepeat(
    withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }),
    -1,
    false,
  );
}

function runPulse(
  pulse: SharedValue<number>,
  everyMs: number,
  amp: number,
): void {
  if (everyMs <= 0 || amp <= 0) {
    pulse.value = 0;
    return;
  }
  pulse.value = withRepeat(
    withSequence(
      withTiming(amp, {
        duration: everyMs * 0.25,
        easing: Easing.inOut(Easing.sin),
      }),
      withTiming(0, {
        duration: everyMs * 0.75,
        easing: Easing.inOut(Easing.sin),
      }),
    ),
    -1,
    false,
  );
}

export function useScanAura(status: ScanAuraStatus): ScanAuraMotion {
  const breathe = useSharedValue(0);
  const pulse = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const flash = useSharedValue(0);
  const fade = useSharedValue(1);
  const greenMix = useSharedValue(0);
  const intensity = useSharedValue(0);
  const syncBloom = useSharedValue(0);

  useEffect(() => {
    const cfg = CONFIG[status];

    cancelAnimation(breathe);
    cancelAnimation(pulse);
    cancelAnimation(shimmer);
    cancelAnimation(flash);
    cancelAnimation(intensity);

    greenMix.value = withTiming(
      status === 'ready' ||
        status === 'capturing' ||
        status === 'analyzing' ||
        status === 'success'
        ? 1
        : status === 'lidDetected'
          ? 0.15
          : 0,
      { duration: 600 },
    );

    if (status === 'activating') {
      syncBloom.value = 1;
      shimmer.value = 0;
      breathe.value = 0;
      pulse.value = 0;
      fade.value = withTiming(1, { duration: 150 });
      intensity.value = 0;
      intensity.value = withSequence(
        withTiming(0.85, {
          duration: SCAN_ACTIVATING_MS / 2,
          easing: Easing.out(Easing.sin),
        }),
        withTiming(0.55, {
          duration: SCAN_ACTIVATING_MS / 2,
          easing: Easing.inOut(Easing.sin),
        }),
      );
      return;
    }

    syncBloom.value = withTiming(0, { duration: 200 });

    if (status === 'capturing') {
      intensity.value = withTiming(cfg.baseIntensity, { duration: 200 });
      flash.value = 0;
      flash.value = withSequence(
        withTiming(1, { duration: 400, easing: Easing.out(Easing.sin) }),
        withTiming(0, { duration: 500, easing: Easing.inOut(Easing.sin) }),
      );
      return;
    }

    if (status === 'success') {
      flash.value = 0;
      flash.value = withSequence(
        withTiming(1, { duration: 350, easing: Easing.out(Easing.sin) }),
        withTiming(0, { duration: 600, easing: Easing.in(Easing.quad) }),
      );
      fade.value = withSequence(
        withTiming(1, { duration: 400 }),
        withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }),
      );
      return;
    }

    if (status === 'idle') {
      fade.value = withTiming(0, { duration: 400 });
      intensity.value = withTiming(0, { duration: 350 });
      shimmer.value = 0;
      breathe.value = 0;
      pulse.value = 0;
      return;
    }

    fade.value = withTiming(1, { duration: 400 });
    intensity.value = withTiming(cfg.baseIntensity, { duration: 500 });
    runShimmer(shimmer, cfg.shimmerMs);
    runBreathing(breathe, cfg.breatheAmp, cfg.breatheMs);
    runPulse(pulse, cfg.pulseEveryMs, cfg.pulseAmp);
  }, [status, breathe, pulse, shimmer, flash, fade, greenMix, intensity, syncBloom]);

  return {
    breathe,
    pulse,
    shimmer,
    flash,
    fade,
    greenMix,
    intensity,
    syncBloom,
  };
}

export function edgeShimmer(
  shimmer: number,
  offset: number,
  breathe: number,
  pulse: number,
): number {
  'worklet';
  const wave = Math.sin((shimmer + offset) * Math.PI * 2) * 0.5 + 0.5;
  return 0.62 + wave * 0.38 + breathe * 1.6 + pulse * 1.4;
}
