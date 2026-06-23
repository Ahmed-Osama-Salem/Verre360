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
} as const;
