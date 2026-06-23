/** Active client thin-line lid size letters (matching only). */
export type LidSizeCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'H' | 'I' | 'J';

export type LidMeasurementProfile = {
  /** Detector reads outer lip; catalog uses inner opening diameter. */
  lipProfile: true;
  /** Subtract from measured when scoring distance to this entry only. */
  lipOffsetMm: number;
};

export type ThinLineLidEntry = {
  sizeCode: LidSizeCode;
  /** Nominal inner diameter used for nearest-size matching (internal). */
  diameterMm: number;
  /** Internal label — not shown to customers. */
  shortLabel: string;
  /** Linked shop product id. */
  shopProductId: string;
  confirmed: boolean;
  measurementProfile?: LidMeasurementProfile;
};

/** Active thin-line range — sorted by match diameter (mm). */
export const THIN_LINE_LID_CATALOG: ThinLineLidEntry[] = [
  {
    sizeCode: 'E',
    diameterMm: 45,
    shortLabel: 'Size E',
    shopProductId: 'thin-line-lid-e',
    confirmed: true,
  },
  {
    sizeCode: 'I',
    diameterMm: 50,
    shortLabel: 'Size I',
    shopProductId: 'thin-line-lid-i',
    confirmed: true,
    measurementProfile: {
      lipProfile: true,
      lipOffsetMm: 2.74,
    },
  },
  {
    sizeCode: 'H',
    diameterMm: 55,
    shortLabel: 'Size H',
    shopProductId: 'thin-line-lid-h',
    confirmed: true,
  },
  {
    sizeCode: 'A',
    diameterMm: 65,
    shortLabel: 'Size A',
    shopProductId: 'thin-line-lid-a',
    confirmed: true,
  },
  {
    sizeCode: 'C',
    diameterMm: 70,
    shortLabel: 'Size C',
    shopProductId: 'thin-line-lid-c',
    confirmed: true,
  },
  {
    sizeCode: 'D',
    diameterMm: 75,
    shortLabel: 'Size D',
    shopProductId: 'thin-line-lid-d',
    confirmed: true,
  },
  {
    sizeCode: 'B',
    diameterMm: 80,
    shortLabel: 'Size B',
    shopProductId: 'thin-line-lid-b',
    confirmed: true,
  },
  {
    sizeCode: 'J',
    diameterMm: 100,
    shortLabel: 'Size J',
    shopProductId: 'thin-line-lid-j',
    confirmed: true,
  },
];

export const THIN_LINE_LIDS_MM = THIN_LINE_LID_CATALOG.map(
  entry => entry.diameterMm,
) as readonly number[];

export const THIN_LINE_MIN_MM = THIN_LINE_LID_CATALOG[0].diameterMm;
export const THIN_LINE_MAX_MM =
  THIN_LINE_LID_CATALOG[THIN_LINE_LID_CATALOG.length - 1].diameterMm;

export function getLidEntryBySizeCode(
  sizeCode: LidSizeCode,
): ThinLineLidEntry | undefined {
  return THIN_LINE_LID_CATALOG.find(entry => entry.sizeCode === sizeCode);
}

export function getLidEntryByShopProductId(
  shopProductId: string,
): ThinLineLidEntry | undefined {
  return THIN_LINE_LID_CATALOG.find(
    entry => entry.shopProductId === shopProductId,
  );
}
