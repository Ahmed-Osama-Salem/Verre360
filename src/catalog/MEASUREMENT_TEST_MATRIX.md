# Thin-line measurement validation matrix

Client nominal diameters (mm): **45, 55, 60, 65, 70, 75 (TBD), 80, 85, 105**

Spacing between adjacent sizes is ~5 mm — target measurement accuracy **±2 mm** (warn **±3 mm**).

## Before testing

1. Rebuild app; use **Test lid size** on Home (pick nominal before scan).
2. Hold phone **~25 cm** above lid; wait for **green ring** when possible.
3. Record **Measured**, **Expected**, **Delta** on ScanResult.

## Dual-end calibration (P0)

| Step | Lid | Expected | Measured | Delta | Pass? |
|------|-----|----------|----------|-------|-------|
| 1 | Smallest | 45 mm | | | |
| 2 | Largest | 105 mm | | | |
| 3 | Mid | 70 or 80 mm | | | |

If 45 and 105 deltas share the same sign → adjust `mmPerPixel` in `captureCalibration.ts` once.

## Full matrix (3 scans each @ ~25 cm)

| Priority | Nominal mm | Scan 1 | Scan 2 | Scan 3 | Avg | Max spread |
|----------|------------|--------|--------|--------|-----|------------|
| P0 | 45 | | | | | |
| P0 | 105 | | | | | |
| P0 | 70 | | | | | |
| P1 | 55 | | | | | |
| P1 | 60 | | | | | |
| P1 | 65 | | | | | |
| P1 | 85 | | | | | |
| P2 | 75 | | | | | (after client confirms) |
| P1 | 80 | | | | | |

## Acceptance

- **Pass:** |delta| ≤ 2 mm
- **Warn:** |delta| ≤ 3 mm (rounded edges)
- **Fail:** |delta| > 3 mm or not circular

Repeatability: max spread across 3 scans ≤ 2 mm per lid.

## If detection fails (tune only then)

- **45 mm missed:** lower `minContourAreaRatio` in `circleThresholds.ts`
- **105 mm rejected:** check distance; may need higher `maxContourAreaRatio`
