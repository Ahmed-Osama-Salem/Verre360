/** Tunable thresholds for circular lid POC — adjust after device testing. */
export const CIRCLE_THRESHOLDS = {
  /**
   * Minimum circularity (4π×area/perimeter²).
   * Square ≈ 0.785 — keep above that to reject rectangles/squares.
   */
  /** Lowered for metallic / labeled lids (gold, handwritten marks). */
  minCircularity: 0.78,
  /** min(width,height)/max(width,height) from minAreaRect. */
  minAspectRatio: 0.9,
  /** Contour area vs convex hull (filters jagged/random blobs). */
  minSolidity: 0.9,
  /** Contour must cover at least this fraction of ROI. */
  /** Slightly lower so ~65 mm (size A) lids still register at normal distance. */
  minContourAreaRatio: 0.03,
  /** Contour must not cover almost the entire ROI (table edge).
   * Raised so large lids (e.g. 90 mm) that fill the guide are still accepted;
   * a full circle in the ROI is ~0.785, so this allows a near-filling lid. */
  maxContourAreaRatio: 0.85,
  /** Max distance of contour center from ROI center (fraction of ROI radius). */
  maxCenterOffsetRatio: 0.28,
  /** Center crop as fraction of image width (matches scan guide ~70%). */
  roiWidthRatio: 0.7,
  maxAnalysisDimension: 800,
  /** Strict Canny (primary — fewer false positives). */
  cannyLow: 40,
  cannyHigh: 120,
  /** Softer Canny combined with Otsu for low-contrast wood. */
  cannyLowSensitive: 25,
  cannyHighSensitive: 90,
  blurKernelSize: 5,
  morphCloseIterations: 2,
  /** approxPolyDP: reject shapes with ≤ this many vertices (square ≈ 4). */
  minApproxVertices: 8,
  /**
   * Rim luma gap (inner vs outer ring). Used only as a diagnostic flag on the
   * result (`lowContrast`) and to switch the analyzer into the low-contrast
   * measurement path — samples are NOT rejected based on this value.
   */
  minRimContrast: 50,
  /**
   * Below this rim gap the scene uses the low-contrast measurement path.
   * High-contrast white-surface reads land at ~147–183; B-on-black ~65;
   * light-on-light ~20. Do NOT use global scene flatness — a uniform white
   * table has low std-dev but is high-contrast at the rim.
   */
  lowContrastSceneThreshold: 90,
  /** Max radius expansion in low-contrast mode (small lids I/H/E). */
  lowContrastMaxExpandRatio: 1.14,
  /** Small lids (I/H ~50–55 mm) — limit rim over-expansion on dark surfaces. */
  smallLidLowContrastFillRatio: 0.22,
  lowContrastMaxExpandRatioSmall: 1.06,
  /** Skip outward low-contrast remeasure / rim walk for E–H lids. */
  smallLidOutwardExpandMaxFill: 0.28,
  /** Medium lids (C/B ~70–80 mm) — softer rim on light surfaces. */
  mediumLidLowContrastFillRatio: 0.28,
  lowContrastMaxExpandRatioMedium: 1.24,
  /** Large lids (B/J) fill more of frame and under-cut more on dark surfaces. */
  largeLidLowContrastFillRatio: 0.34,
  lowContrastMaxExpandRatioLarge: 1.26,
  /**
   * Sub-pixel rim refinement. The threshold/Canny contour always bites slightly
   * INTO the lid (binarization loses the soft edge), and on low-contrast scenes
   * (dark lid on a dark surface) it under-cuts the diameter by several percent,
   * reading a size too small. After a contour is chosen we re-find the true rim
   * by luminance gradients along radial rays.
   *
   * High-contrast: peak gradient in a band, expand only when clearly outside.
   * Low-contrast: polarity-aware outermost edge search (see rimRefine*Low).
   */
  rimRefineEnabled: true,
  /** Only apply high-contrast refinement when edge is >this fraction beyond contour. */
  rimRefineMinUnderCut: 0.02,
  /** Radial rays cast around the circle to vote on the true edge radius. */
  rimRefineRays: 64,
  /** Search window for the edge as a fraction of the contour radius. */
  rimRefineInnerRatio: 0.85,
  /** Tighter outer search — glare halos under extra room lights were reading J. */
  rimRefineOuterRatio: 1.22,
  /** Cap high-contrast gradient expansion (specular outer ring). */
  rimRefineMaxExpandHighContrast: 1.1,
  /** Minimum per-ray luminance gradient to count as an edge (filters flat rays). */
  rimRefineMinEdgeGrad: 8,
  /** Need at least this fraction of rays to agree before trusting the refinement. */
  rimRefineMinValidRayRatio: 0.4,
  /** Low-contrast mode: search outward for the physical outer rim (capped by maxExpand). */
  rimRefineOuterRatioLow: 1.22,
  rimRefineMinEdgeGradLow: 1.5,
  rimRefineMinValidRayRatioLow: 0.28,
  rimRefineMinUnderCutLow: 0.005,
  /** When re-picking contours in low contrast, accept a slightly lower score if diameter is larger. */
  preferLargerScoreRatio: 0.82,

  /**
   * Metallic / gold lids — specular hotspots break strict Canny circles. Heavy
   * blur + soft edges + relaxed shape gates (see evaluateContour relaxedShape).
   */
  reflectiveBlurKernelSize: 9,
  reflectiveCannyLow: 12,
  reflectiveCannyHigh: 55,
  minCircularityReflective: 0.7,
  minAspectRatioReflective: 0.82,
  minSolidityReflective: 0.78,
  minApproxVerticesReflective: 6,

  /**
   * Phase 3 — large-lid (J = 100 mm) handling.
   *
   * A big lid sharing the frame with the card extends past the 70% center crop
   * and is rejected. When the center crop finds no lid we retry on a near-full
   * crop. The wider crop only runs as a fallback, so normal lids are unaffected.
   */
  roiWidthRatioFallback: 0.96,
  /**
   * Large lids pushed off-center to fit the card, or slightly distorted near the
   * frame edge, would fail the strict center/shape gates. These relaxed limits
   * blend in continuously as the lid fills more of the ROI
   * (fillRatio = diameterPx / min(roiCols,roiRows), from `start` to `full`).
   * The 8-vertex polygon gate still rejects rectangles/cards, so relaxing
   * circularity stays safe; J has no neighbor within 20 mm, so precision risk is nil.
   */
  largeLidFillRatioStart: 0.3,
  largeLidFillRatioFull: 0.7,
  maxCenterOffsetRatioLarge: 0.5,
  minCircularityLarge: 0.74,
  minAspectRatioLarge: 0.85,
} as const;
