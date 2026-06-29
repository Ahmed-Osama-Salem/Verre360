/**
 * Fast luminance heuristics for live scan feedback. Runs entirely in the frame
 * worklet on the subsampled Y-plane — no OpenCV, no large buffer shipped to JS.
 *
 * Capture still uses the full OpenCV pipeline on the high-res JPEG; these are
 * presence hints only to drive the overlay and capture gate.
 */

export type LiveHeuristicResult = {
  cardFound: boolean;
  cardLongEdgePx: number;
  /** 0 = left band, 1 = right band, -1 = unknown */
  cardSide: number;
  lidFound: boolean;
  lidCentered: boolean;
  lidDiameterPx: number;
  frameMin: number;
};

const CARD_ASPECT = 1.585;
const CARD_ASPECT_TOLERANCE = 0.12;
const ROI_RATIO = 0.7;
const NUM_RAYS = 32;
const RAY_STEP = 2;
const MIN_RAY_EDGES_LOW_CONTRAST = 5;

function sampleY(
  bytes: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
): number {
  'worklet';

  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= width || iy >= height) {
    return 0;
  }
  return bytes[iy * width + ix];
}

function edgeAt(
  bytes: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
): number {
  'worklet';

  const l = sampleY(bytes, width, height, x - 1, y);
  const r = sampleY(bytes, width, height, x + 1, y);
  const u = sampleY(bytes, width, height, x, y - 1);
  const d = sampleY(bytes, width, height, x, y + 1);
  return Math.abs(r - l) + Math.abs(d - u);
}

function medianOf(values: number[]): number {
  'worklet';

  if (values.length === 0) {
    return 0;
  }
  const sorted = values.slice();
  sorted.sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Radial scan from ROI center. Samples the green/yellow rim band for surface
 * color (ignores busy center labels), then finds the outer circular edge in the
 * rim zone only — not label edges at the middle of the lid.
 */
function detectLid(
  bytes: Uint8Array,
  width: number,
  height: number,
): {
  found: boolean;
  centered: boolean;
  diameterPx: number;
  centerOffsetRatio: number;
} {
  'worklet';

  const roiSide = Math.round(Math.min(width, height) * ROI_RATIO);
  if (roiSide < 40) {
    return { found: false, centered: false, diameterPx: 0, centerOffsetRatio: 0 };
  }
  const startX = Math.round((width - roiSide) / 2);
  const startY = Math.round((height - roiSide) / 2);
  const centerX = roiSide / 2;
  const centerY = roiSide / 2;
  const rimSearchMin = Math.max(8, Math.round(roiSide * 0.28));
  // Reach farther out so a large lid (J = 100 mm) whose rim sits past the old
  // 0.46 ceiling is still detected live instead of silently dropping out (which
  // left the user with no guidance). Stays within the frame: ROI center + this
  // radius ≈ 0.92×frame width. Normal lids find their rim well before here, so
  // detection of smaller lids is unchanged.
  const rimSearchMax = Math.round(roiSide * 0.6);
  const bandRadius = roiSide * 0.32;

  const centerSamples: number[] = [];
  for (let dy = -4; dy <= 4; dy += RAY_STEP) {
    for (let dx = -4; dx <= 4; dx += RAY_STEP) {
      centerSamples.push(
        sampleY(
          bytes,
          width,
          height,
          startX + centerX + dx,
          startY + centerY + dy,
        ),
      );
    }
  }
  const centerLuma =
    centerSamples.length > 0
      ? centerSamples.reduce((sum, value) => sum + value, 0) /
        centerSamples.length
      : 0;
  let centerVar = 0;
  for (let i = 0; i < centerSamples.length; i++) {
    const delta = centerSamples[i] - centerLuma;
    centerVar += delta * delta;
  }
  centerVar =
    centerSamples.length > 0 ? centerVar / centerSamples.length : 0;
  const labeledCenter = centerVar > 70;

  const bandLumas: number[] = [];
  for (let i = 0; i < NUM_RAYS; i++) {
    const angle = (i / NUM_RAYS) * Math.PI * 2;
    bandLumas.push(
      sampleY(
        bytes,
        width,
        height,
        startX + centerX + Math.cos(angle) * bandRadius,
        startY + centerY + Math.sin(angle) * bandRadius,
      ),
    );
  }
  const lidSurfaceLuma = medianOf(bandLumas);
  const bandSpread = medianOf(
    bandLumas.map((value) => Math.abs(value - lidSurfaceLuma)),
  );
  const flatScene = bandSpread < 8 || centerVar < 30;
  const escapeThreshold = flatScene
    ? Math.max(1.5, bandSpread * 0.75 + 0.5)
    : Math.max(3, bandSpread * 1.2 + 2);
  const minGrad = flatScene ? 1.5 : 2;
  const edgeRadii: number[] = [];
  let hitSumX = 0;
  let hitSumY = 0;
  let hitCount = 0;

  for (let i = 0; i < NUM_RAYS; i++) {
    const angle = (i / NUM_RAYS) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let bestR = 0;
    let prevLuma = lidSurfaceLuma;
    let escapeStreak = 0;

    for (let r = rimSearchMin; r <= rimSearchMax; r += RAY_STEP) {
      const luma = sampleY(
        bytes,
        width,
        height,
        startX + centerX + cos * r,
        startY + centerY + sin * r,
      );
      const dev = Math.abs(luma - lidSurfaceLuma);
      const stepGrad = Math.abs(luma - prevLuma);
      if (dev >= escapeThreshold && stepGrad >= minGrad) {
        escapeStreak += 1;
        if (escapeStreak >= 2) {
          bestR = r;
          break;
        }
      } else {
        escapeStreak = 0;
      }
      prevLuma = luma;
    }

    if (bestR === 0) {
      let bestGrad = 0;
      prevLuma = lidSurfaceLuma;
      for (let r = rimSearchMin; r <= rimSearchMax; r += RAY_STEP) {
        const luma = sampleY(
          bytes,
          width,
          height,
          startX + centerX + cos * r,
          startY + centerY + sin * r,
        );
        const stepGrad = Math.abs(luma - prevLuma);
        if (stepGrad >= minGrad && stepGrad > bestGrad) {
          bestGrad = stepGrad;
          bestR = r;
        }
        prevLuma = luma;
      }
    }

    if (bestR > 0) {
      edgeRadii.push(bestR);
      hitSumX += centerX + cos * bestR;
      hitSumY += centerY + sin * bestR;
      hitCount += 1;
    }
  }

  const minEdges = labeledCenter
    ? 4
    : flatScene
      ? 4
      : MIN_RAY_EDGES_LOW_CONTRAST;
  if (edgeRadii.length < minEdges) {
    return { found: false, centered: false, diameterPx: 0, centerOffsetRatio: 0 };
  }

  const medianRadius = medianOf(edgeRadii);
  const minRadius = roiSide * 0.14;
  if (medianRadius < minRadius) {
    return { found: false, centered: false, diameterPx: 0, centerOffsetRatio: 0 };
  }

  const tolerance = Math.max(4, medianRadius * (labeledCenter ? 0.28 : 0.24));
  let agreeing = 0;
  for (let i = 0; i < edgeRadii.length; i++) {
    if (Math.abs(edgeRadii[i] - medianRadius) <= tolerance) {
      agreeing += 1;
    }
  }
  const agreeRatio = agreeing / edgeRadii.length;

  const foundThreshold = labeledCenter ? 0.32 : flatScene ? 0.3 : 0.34;
  const centeredThreshold = labeledCenter ? 0.4 : flatScene ? 0.38 : 0.42;
  const found = agreeRatio >= foundThreshold;
  const centered =
    found &&
    agreeRatio >= centeredThreshold &&
    medianRadius >= roiSide * 0.18;

  const halfRoi = roiSide / 2;
  const centerOffsetRatio =
    found && hitCount > 0 && halfRoi > 0
      ? Math.hypot(
          hitSumX / hitCount - centerX,
          hitSumY / hitCount - centerY,
        ) / halfRoi
      : 0;

  return {
    found,
    centered,
    diameterPx: medianRadius * 2,
    centerOffsetRatio,
  };
}

/** Score edge strength along a rectangle perimeter (card-shaped window). */
function rectPerimeterScore(
  bytes: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  rw: number,
  rh: number,
): number {
  'worklet';

  if (
    rw < 8 ||
    rh < 8 ||
    x < 0 ||
    y < 0 ||
    x + rw >= width ||
    y + rh >= height
  ) {
    return 0;
  }
  let score = 0;
  let count = 0;
  for (let i = 0; i < rw; i += 2) {
    score += edgeAt(bytes, width, height, x + i, y);
    score += edgeAt(bytes, width, height, x + i, y + rh);
    count += 2;
  }
  for (let j = 0; j < rh; j += 2) {
    score += edgeAt(bytes, width, height, x, y + j);
    score += edgeAt(bytes, width, height, x + rw, y + j);
    count += 2;
  }
  return count > 0 ? score / count : 0;
}

/**
 * A real card has a strong rectangular border but a flat, low-texture interior
 * that contrasts with the table around it. Table texture fails this check.
 */
function validateCardRect(
  bytes: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  rw: number,
  rh: number,
  perimeterScore: number,
): boolean {
  'worklet';

  const inset = 5;
  if (
    rw < 20 ||
    rh < 12 ||
    x + rw >= width - 2 ||
    y + rh >= height - 2 ||
    perimeterScore < 14
  ) {
    return false;
  }

  const aspect = rw / rh;
  if (Math.abs(aspect - CARD_ASPECT) > CARD_ASPECT_TOLERANCE) {
    return false;
  }

  let interiorSum = 0;
  let interiorEdge = 0;
  let interiorCount = 0;
  for (let iy = y + inset; iy < y + rh - inset; iy += 3) {
    for (let ix = x + inset; ix < x + rw - inset; ix += 3) {
      interiorSum += sampleY(bytes, width, height, ix, iy);
      interiorEdge += edgeAt(bytes, width, height, ix, iy);
      interiorCount += 1;
    }
  }
  if (interiorCount === 0) {
    return false;
  }
  const interiorMean = interiorSum / interiorCount;
  const interiorEdgeAvg = interiorEdge / interiorCount;

  // Card face is smooth; reject busy table texture inside the box.
  if (interiorEdgeAvg > perimeterScore * 0.42) {
    return false;
  }

  let exteriorSum = 0;
  let exteriorCount = 0;
  const pad = 6;
  for (let iy = y - pad; iy < y + rh + pad; iy += 4) {
    for (let ix = x - pad; ix < x + rw + pad; ix += 4) {
      const inside =
        ix >= x + inset &&
        ix <= x + rw - inset &&
        iy >= y + inset &&
        iy <= y + rh - inset;
      if (inside) {
        continue;
      }
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) {
        continue;
      }
      exteriorSum += sampleY(bytes, width, height, ix, iy);
      exteriorCount += 1;
    }
  }
  if (exteriorCount === 0) {
    return false;
  }
  const exteriorMean = exteriorSum / exteriorCount;

  // Card must read differently from the surrounding table.
  if (Math.abs(interiorMean - exteriorMean) < 12) {
    return false;
  }

  return true;
}

type CardSearchRegion = {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
};

function scanCardRegion(
  bytes: Uint8Array,
  width: number,
  height: number,
  region: CardSearchRegion,
  minW: number,
  maxW: number,
  step: number,
  bestScore: number,
  secondScore: number,
  bestW: number,
): { bestScore: number; secondScore: number; bestW: number } {
  'worklet';

  if (region.x1 - region.x0 < minW || region.y1 - region.y0 < 14) {
    return { bestScore, secondScore, bestW };
  }

  for (let rw = minW; rw <= maxW; rw += step) {
    const rh = Math.round(rw / CARD_ASPECT);
    if (rh < 14 || rh > height * 0.5) {
      continue;
    }
    const yEnd = Math.min(region.y1, height) - rh;
    for (let y = region.y0; y <= yEnd; y += step) {
      for (let x = region.x0; x <= region.x1 - rw; x += step) {
        const perimeter = rectPerimeterScore(
          bytes,
          width,
          height,
          x,
          y,
          rw,
          rh,
        );
        if (
          !validateCardRect(bytes, width, height, x, y, rw, rh, perimeter)
        ) {
          continue;
        }
        if (perimeter > bestScore) {
          secondScore = bestScore;
          bestScore = perimeter;
          bestW = rw;
        } else if (perimeter > secondScore) {
          secondScore = perimeter;
        }
      }
    }
  }

  return { bestScore, secondScore, bestW };
}

/**
 * Card below lid (portrait) plus side fallbacks so detection stays reliable.
 */
function detectCard(
  bytes: Uint8Array,
  width: number,
  height: number,
): { found: boolean; longEdgePx: number; side: number } {
  'worklet';

  const minW = Math.round(width * 0.16);
  const maxW = Math.round(width * 0.4);
  const step = 8;
  let bestScore = 0;
  let secondScore = 0;
  let bestW = 0;

  const margin = Math.round(width * 0.08);
  const centerCol = Math.round(width / 2);
  const sideInset = Math.round(width * 0.12);

  const regions: CardSearchRegion[] = [
    {
      x0: margin,
      x1: width - margin,
      y0: Math.round(height * 0.5),
      y1: Math.round(height * 0.92),
    },
    {
      x0: margin,
      x1: centerCol - sideInset,
      y0: Math.round(height * 0.28),
      y1: Math.round(height * 0.88),
    },
    {
      x0: centerCol + sideInset,
      x1: width - margin,
      y0: Math.round(height * 0.28),
      y1: Math.round(height * 0.88),
    },
  ];

  for (let i = 0; i < regions.length; i++) {
    const result = scanCardRegion(
      bytes,
      width,
      height,
      regions[i],
      minW,
      maxW,
      step,
      bestScore,
      secondScore,
      bestW,
    );
    bestScore = result.bestScore;
    secondScore = result.secondScore;
    bestW = result.bestW;
  }

  const scoreMargin = bestScore - secondScore;
  const found = bestScore >= 14 && bestW > 0 && scoreMargin >= 2.5;
  return {
    found,
    longEdgePx: found ? bestW : 0,
    side: -1,
  };
}

export function runLiveHeuristics(
  bytes: Uint8Array,
  width: number,
  height: number,
): LiveHeuristicResult {
  'worklet';

  const frameMin = Math.min(width, height);
  const lid = detectLid(bytes, width, height);
  const card = detectCard(bytes, width, height);

  return {
    cardFound: card.found,
    cardLongEdgePx: card.longEdgePx,
    cardSide: card.side,
    lidFound: lid.found,
    lidCentered: lid.centered,
    lidDiameterPx: lid.diameterPx,
    frameMin,
  };
}
