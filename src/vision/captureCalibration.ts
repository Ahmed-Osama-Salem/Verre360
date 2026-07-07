/**
 * Capture calibration for converting analysis-space pixels to millimeters.
 *
 * Primary path: a bank card (ISO ID-1, 85.60 x 53.98 mm) laid flat next to the
 * lid gives a per-scan scale. mmPerPixel = CARD_LONG_EDGE_MM / cardLongEdgePx,
 * which cancels focal length and distance, so the same lid reads the same on any
 * device. See src/vision/cardReference.ts.
 *
 * Fallback path (no card detected): defaultMmPerPixel, a single device-tuned
 * constant. Less accurate across devices — surfaced as a "Device estimate" on
 * the result screen.
 *
 * Tuning defaultMmPerPixel (once per phone model at targetDistanceCm):
 * 1. Hold phone at targetDistanceCm above a flat surface (top-down).
 * 2. Scan a lid with a known diameter (measure with a ruler).
 * 3. Note diameter_px on the result screen (debug line).
 * 4. Set defaultMmPerPixel = known_diameter_mm / diameter_px
 */
export const CAPTURE_CALIBRATION = {
  /** Soft hint only — distance no longer affects accuracy when a card is used. */
  targetDistanceCm: 25,
  /**
   * Fallback millimeters per pixel in analysis space (after resize + ROI crop)
   * used only when no reference card is detected.
   * Tuned: ~90 mm lid @ ~25 cm → 249.5 px → 90 / 249.5
   */
  defaultMmPerPixel: 90 / 249.5,
  /** diameter_px / min(roiCols, roiRows) — post-capture distance warning. */
  expectedFillRatioMin: 0.35,
  expectedFillRatioMax: 0.92,
  /** Dynamic live band for thin-line range (45–105 mm) at ~25 cm. */
  liveFillRatioMin: 0.2,
  liveFillRatioMax: 0.58,
  liveFillScale: 1,
  /** Test mode: |measured − expected| thresholds on ScanResult. */
  measurementPassDeltaMm: 2,
  measurementWarnDeltaMm: 3,
  /** Min ms between live worklet analyses (lowers frame-was-late drops). */
  liveFrameIntervalMs: 450,
} as const;

/**
 * Empirical correction for card-calibrated lid measurements.
 *
 * The card lies on the table but the lid's measured edge is raised by the lid's
 * wall height, so the lid reads slightly large (height parallax). For a
 * consistent catalog of lids this is well-approximated by a linear fit:
 *   trueMm = slope * measuredMm + intercept
 *
 * Calibration protocol:
 * 1. Scan several known lids (e.g. 45, 60, 75, 90, 105 mm) with the card beside.
 * 2. Record the "[calibration sample]" measuredMm from the logs for each.
 * 3. Linear-fit trueMm vs measuredMm, set slope/intercept below, enabled = true.
 *
 * While disabled, measurements are reported raw so samples can be collected.
 */
export const LID_MEASUREMENT_CORRECTION = {
  enabled: true,
  // Re-fit (iPhone 16PM) for high-contrast white-surface reads. E/I/H on dark
  // surfaces also use this shrink; medium/large lids skip shrink when rim < 90.
  slope: 0.9376,
  intercept: 0.48,
  /** B/J band (raw ≥ 82 mm) — height parallax is milder on very large reads. */
  largeLidRawMmMin: 82,
  largeLidSlope: 0.968,
  /** A/C/D band — raw ≥ this uses medium parallax + standard correction class. */
  mediumLidRawMmMin: 60,
  mediumLidSlope: 0.952,
  smallLidParallaxRawMaxMm: 58,
  /** Over-read damping — used by fine correction, not per-size bands. */
  minOverreadMm: 4,
  maxOverreadMm: 12,
  /** Max allowed contour over-read vs class centroid on dark scenes (mm). */
  darkContourMaxOverreadMm: 8,
} as const;

/**
 * Reference card constants — ISO/IEC 7810 ID-1 (bank / ID card).
 * Long edge 85.60 mm, short edge 53.98 mm.
 */
export const CARD_REFERENCE = {
  /** Long edge of an ID-1 card in millimeters. */
  CARD_LONG_EDGE_MM: 85.6,
  /** Short edge of an ID-1 card in millimeters. */
  CARD_SHORT_EDGE_MM: 53.98,
  /** Long/short aspect ratio (~1.585). */
  CARD_ASPECT: 85.6 / 53.98,
  /** Accepted deviation of the detected aspect from CARD_ASPECT. */
  cardAspectTolerance: 0.18,
  /** Beyond this aspect deviation we still accept but flag a tilt warning. */
  cardTiltAspectTolerance: 0.1,
  /** Minimum long-edge length (px, analysis space) to trust a card. */
  cardMinEdgePx: 40,
  /** Card contour area as a fraction of the full analysis frame. */
  cardMinAreaRatio: 0.01,
  cardMaxAreaRatio: 0.45,
  /** Min rectangularity (contour area / minAreaRect area) for a card.
   * Card ≈ 1.0, circular lid ≈ 0.785, so 0.80 separates them. */
  cardMinRectangularity: 0.8,
  /**
   * Minimum card long-edge as a fraction of frame width. Resolution-independent
   * so it works on both the 240x180 live preview and the 800x600 capture.
   * ~40 px / 800 px ≈ 0.05.
   */
  cardMinEdgeRatio: 0.05,
} as const;

/**
 * Live (preview) detection thresholds. The preview is small and grayscale, so
 * gating is presence + rough size, not precise measurement. Sizes are fractions
 * of the preview width to stay resolution-independent.
 */
export const LIVE_SCAN = {
  /** Lid diameter as a fraction of the preview min(width,height) for a good read. */
  /** Heuristic lid diameter / frameMin — looser than capture fill ratio. */
  /** Slightly lower for ~65 mm lids that read smaller in subsampled preview. */
  lidMinSizeRatio: 0.17,
  lidMaxSizeRatio: 0.88,
  /** Lid must be roughly centered: max center offset as a fraction of half-ROI. */
  lidMaxCenterOffsetRatio: 0.35,
  /** Consecutive positive frames required before declaring "ready". */
  readyFrameStreak: 2,
  /** Frames a positive detection stays "sticky" to avoid flicker between reads. */
  detectionHoldFrames: 3,
  /** ms before scan session ends and user can tap to try again. */
  antiLockoutMs: 15000,
  /** Min ms between live frames shipped to the JS detector. */
  frameIntervalMs: 500,
  /**
   * Steadiness: fraction the live lid diameter may change between consecutive
   * detections before we consider the camera to be moving. Two consecutive
   * over-threshold jumps trigger a "hold still" hint (motion blur otherwise
   * looks like a random reject). Lenient on purpose to avoid false nags.
   */
  steadyMaxDelta: 0.18,
  /**
   * Hard cap on the longest edge processed live. The camera ignores small
   * targetResolution hints and may deliver full-res (1080p+) YUV frames; we
   * subsample the Y-plane down to this in the worklet so the per-frame buffer
   * and OpenCV work stay tiny and bounded (prevents runaway memory). Detection
   * thresholds are ratio-based, so accuracy is unaffected.
   */
  maxProcessDim: 320,
  /**
   * Live preview is a subsampled Y-plane (lower contrast than capture JPEG).
   * These overrides are looser than the capture pipeline — presence only.
   */
  cardMinRectangularity: 0.75,
  cardMinAreaRatio: 0.005,
  /** Softer Canny on the small gray preview. */
  cannyLow: 20,
  cannyHigh: 80,
  cannyLowSensitive: 12,
  cannyHighSensitive: 60,
  lidMinCircularity: 0.62,
  lidMinAspect: 0.78,
  lidMinContourAreaRatio: 0.025,
} as const;

/**
 * Multi-shot scan session: probe captures while aligning, burst at green, then
 * median of card-calibrated readings.
 */
export const SCAN_SESSION = {
  /** Wait before first background probe so the user can settle framing. */
  probeStartDelayMs: 1200,
  /** Shorter delay when live preview already sees card + lid at scan start. */
  probeStartDelayMsReady: 450,
  /** Min ms between background probe captures during an active scan. */
  probeIntervalMs: 1000,
  /** Faster probe cadence once live sees card + lid but probe not yet accepted. */
  probeIntervalMsAccelerated: 750,
  /** Elapsed scan ms before switching to accelerated probe interval. */
  probeAccelerateAfterMs: 2500,
  /** Max probe shots before ready (avoids runaway captures). */
  maxProbeShots: 10,
  /** Rapid captures when live status hits ready. */
  burstCount: 3,
  burstGapMs: 260,
  /**
   * Extra captures taken when the first burst lands on an ambiguous or
   * low-confidence size (e.g. between two catalog sizes 5 mm apart). The session
   * re-aggregates with these added shots before resolving, trading ~1s for a
   * more reliable nearest-size match.
   */
  confirmBurstCount: 3,
  /**
   * "Blind" probing: when the live Y-plane heuristic never locks (dark or large
   * lids it can't see), start capturing probes anyway after this delay. The
   * full OpenCV capture pipeline is far stronger than the live detector and
   * often measures lids the preview misses — this prevents silent timeouts.
   */
  blindProbeStartDelayMs: 3000,
  /** Min spacing between blind probes (slower cadence than guided probes). */
  blindProbeIntervalMs: 2400,
} as const;

/** Live lid-guide overlay — hybrid live circle + OpenCV probe snap. */
export const SCAN_ALIGNMENT = {
  /** Tooltip / stroke turns "good" green. */
  goodFitPercent: 85,
  /** Auto-capture requires alignment at or above this while steady (high contrast). */
  captureFitPercent: 88,
  /** Dark-surface / low rim contrast — live cap aligns with this threshold. */
  captureFitPercentLowContrast: 72,
  /** ms after a validated probe before burst capture fires. */
  stableHoldMs: 280,
  /** Live-only alignment is capped below probe scores. */
  liveFitCap: 80,
  /** Probe/live radius ratio must stay within this band to auto-capture. */
  liveProbeRadiusMinRatio: 0.85,
  liveProbeRadiusMaxRatio: 1.15,
  /** Cap OpenCV contour to live fill × this on dark scenes. */
  liveDiameterHintMaxScale: 1.08,
} as const;

/**
 * Live distance meter — card long-edge / frameMin at ~25 cm gold protocol.
 * Card is size-independent so one ruler works for all lid diameters.
 */
export const DISTANCE_METER = {
  /** Bar left edge — card ratio at ~35+ cm. */
  meterMin: 0.22,
  /** Bar right edge — card ratio at ~17 cm. */
  meterMax: 0.55,
  /** Green band (~23–27 cm). */
  goldMin: 0.34,
  goldMax: 0.44,
  /** Banner / chip warn — move closer when below. */
  warnMin: 0.28,
  /** Banner / chip warn — move back when above. */
  warnMax: 0.5,
  targetDistanceCm: CAPTURE_CALIBRATION.targetDistanceCm,
  /** EMA weight on each live card-ratio sample (display only). */
  ratioSmoothAlpha: 0.14,
  /** Per-frame lerp toward target position on the UI thread (0–1). */
  frameLerp: 0.07,
  /** Hysteresis on zone changes so the meter does not flicker. */
  zoneHysteresis: 0.03,
  /** Round displayed cm to this step to reduce label flicker. */
  displayCmStep: 2,
} as const;

/**
 * Soft capture readiness — delays burst until live scene is stable.
 * Does not change OpenCV measurement; only gates when burst fires.
 */
export const SCAN_CAPTURE_READINESS = {
  enabled: true,
  /** Card long edge / frameMin — gold band min (see DISTANCE_METER). */
  cardSizeRatioMin: DISTANCE_METER.goldMin,
  /** Card long edge / frameMin — gold band max (see DISTANCE_METER). */
  cardSizeRatioMax: DISTANCE_METER.goldMax,
  /** Max relative lid diameter change during hold window. */
  diameterStabilityMaxDriftRatio: 0.08,
  /** Ms distance + steady + stable diameter must hold before burst. */
  readyHoldMs: 600,
  /** Poll interval while waiting for readiness after probe lock. */
  tickMs: 80,
  /** After probe accept, ignore diameter drift while live preview catches up. */
  postProbeGraceMs: 400,
  /** Stop background probes while holding for burst. */
  pauseProbesWhileHolding: true,
} as const;

/**
 * Phone must stay parallel to the table (camera not tilted toward the user).
 * Uses device accelerometer live + card/lid vision on each capture.
 */
export const PHONE_TILT = {
  /** Lateral gravity fraction above this → phone not parallel. Tune on device. */
  maxLateralGravityFraction: 0.05,
  /** Accelerometer sample interval (ms). */
  sampleIntervalMs: 100,
  /** Consecutive parallel samples before live gate opens. */
  parallelStreakSamples: 2,
  /** Burst card long-edge / probe baseline — below this implies scale inflation. */
  minCardScaleRatio: 0.965,
  /** Lid contour min(w,h)/max(h,w) — ellipse from viewing angle. */
  minLidAspectRatio: 0.93,
  /** Block burst until phoneParallel (after probe lock). */
  blockCaptureWhenTilted: true,
  /** UI scale max for the live level meter (lateral fraction axis). */
  levelDisplayMax: 0.22,
} as const;

/**
 * Session trust verification — decides whether burst evidence is consistent
 * enough to show a result. Measurement-agnostic: votes, spread, probe, neighbors.
 */
export const SCAN_SESSION_VERIFICATION = {
  enabled: true,
  weights: {
    votes: 40,
    spread: 30,
    probe: 20,
    quality: 10,
  },
  /** Evidence score at or above → TRUSTED (unless hard override). */
  trustedMin: 85,
  /** Evidence score at or above → UNCERTAIN; below → UNSTABLE. */
  uncertainMin: 55,
  /** Max corrected-mm spread on burst pool for full spread points. */
  spreadTrustedMaxMm: 2,
  /** Spread above this forces UNSTABLE. */
  spreadUncertainMaxMm: 4,
  /** Rim contrast below this applies a quality penalty (not a reject). */
  lowContrastLumaThreshold: 90,
  /**
   * When median sits in a neighbor dispute band, still TRUST unanimous burst
   * evidence if probe agrees with the winner and spread is tight (Build 11.1).
   */
  trustUnanimousInNeighborBand: true,
  neighborPairs: [
    { pair: ['C', 'D'] as const, disputeMinMm: 67.5, disputeMaxMm: 72.5 },
    { pair: ['D', 'B'] as const, disputeMinMm: 76.5, disputeMaxMm: 79.5 },
    { pair: ['I', 'H'] as const, disputeMinMm: 52.5, disputeMaxMm: 57.5 },
  ],
} as const;
