import type { ThinLineLidEntry } from './thinLineLids';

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
