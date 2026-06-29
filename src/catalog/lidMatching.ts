import type { ThinLineLidEntry } from './thinLineLids';
import { THIN_LINE_LID_CATALOG } from './thinLineLids';

/** Outer lip diameter the detector should read before lip-aware matching. */
export function expectedRawDiameterForEntry(entry: ThinLineLidEntry): number {
  const profile = entry.measurementProfile;
  if (profile?.lipProfile === true) {
    return entry.diameterMm + profile.lipOffsetMm;
  }
  return entry.diameterMm;
}

export type CatalogRawMatch = {
  entry: ThinLineLidEntry;
  expectedRaw: number;
  rawDelta: number;
};

/** Nearest catalog entry by expected outer (raw) diameter. */
export function nearestCatalogEntryByRawMm(
  rawMm: number,
  pool: readonly ThinLineLidEntry[] = THIN_LINE_LID_CATALOG,
): CatalogRawMatch {
  let best = pool[0];
  let bestDelta = Math.abs(rawMm - expectedRawDiameterForEntry(best));
  for (let i = 1; i < pool.length; i += 1) {
    const entry = pool[i];
    const delta = Math.abs(rawMm - expectedRawDiameterForEntry(entry));
    if (delta < bestDelta) {
      best = entry;
      bestDelta = delta;
    }
  }
  return {
    entry: best,
    expectedRaw: expectedRawDiameterForEntry(best),
    rawDelta: bestDelta,
  };
}

/** Lip-aware nearest match for corrected mm (I/H disambiguation). */
export function nearestCatalogEntryByLipMm(
  measuredMm: number,
  pool: readonly ThinLineLidEntry[] = THIN_LINE_LID_CATALOG,
): CatalogRawMatch {
  let best = pool[0];
  let bestDist = distanceForCandidate(measuredMm, best);
  for (let i = 1; i < pool.length; i += 1) {
    const entry = pool[i];
    const dist = distanceForCandidate(measuredMm, entry);
    if (dist < bestDist) {
      best = entry;
      bestDist = dist;
    }
  }
  return {
    entry: best,
    expectedRaw: expectedRawDiameterForEntry(best),
    rawDelta: bestDist,
  };
}

/** Effective mm used only when scoring distance to a catalog entry. */
export function effectiveMeasuredForEntry(
  measuredMm: number,
  entry: ThinLineLidEntry,
): number {
  const profile = entry.measurementProfile;
  if (profile?.lipProfile === true) {
    return measuredMm - profile.lipOffsetMm;
  }
  return measuredMm;
}

/** Per-candidate match distance — does not mutate the scan measurement. */
export function distanceForCandidate(
  measuredMm: number,
  entry: ThinLineLidEntry,
): number {
  return Math.abs(
    effectiveMeasuredForEntry(measuredMm, entry) - entry.diameterMm,
  );
}
