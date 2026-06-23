/** Shared scan coaching copy — single source of truth for user-facing strings. */

export type ScanCoachStepItem = {
  number: number;
  title: string;
  body?: string;
};

export const SCAN_GUIDE_COPY = {
  cardLabel: 'standard card',
  cardDescription: 'credit, bank, or ID card — same size',
  cardShort: 'any card',

  setupSurface:
    'Use a clean flat surface — plain black or white works best',
  setupGap:
    "Leave a small gap between the lid and the card — don't let them touch",
  setupContrast:
    'Pick a surface that contrasts with your lid (light lid → dark surface, dark lid → light surface)',

  setupCorrectBullets: [
    'Visible gap between lid and card',
    'Clean black or white surface',
    'Card fully in frame below the lid',
  ] as const,

  setupWrongBullets: [
    'Card touching the lid',
    'Cluttered or low-contrast surface',
    'Card pushed too close or out of frame',
  ] as const,

  coachTitle: 'Set up before you scan',
  coachSubtitle: 'Two steps on the table — then you’re ready to align.',
  coachPageLabelSetup: 'Step 1 · Table setup',
  coachPageLabelAlign: 'Step 2 · Align',
  coachPageLabelDemo: 'Step 3 · Watch & scan',
  coachNextButton: 'Next — align in camera',
  coachNextButtonDemo: 'Next — watch it work',
  coachButton: 'Got it — open camera',
  coachBackButton: 'Back',

  coachAlignPageTitle: 'Align in the camera',
  coachAlignPageSubtitle: 'Center the cross on your lid and keep both in the frame.',
  coachDemoPageTitle: 'Watch a successful scan',
  coachDemoPageSubtitle: 'This is what good alignment looks like from start to finish.',

  coachSetupStepTitle: 'Place lid & card on the table',
  coachSetupStepSubtitle: 'Use a flat surface with a visible gap between lid and card.',
  coachSetupSteps: [
    {
      number: 1,
      title: 'Flat surface',
      body: 'Clean black or white works best.',
    },
    {
      number: 2,
      title: 'Leave a gap',
      body: "Don't let the lid and card touch.",
    },
  ] as const satisfies readonly ScanCoachStepItem[],

  coachAlignStepTitle: 'Align in the camera frame',
  coachAlignStepSubtitle: 'Match this view when you open the camera.',
  coachAlignSteps: [
    {
      number: 1,
      title: 'Center the cross',
      body: 'Put the cross on the middle of your lid.',
    },
    {
      number: 2,
      title: 'Card below',
      body: 'Keep your card under the lid with a small gap.',
    },
    {
      number: 3,
      title: 'Stay in the frame',
      body: 'Both lid and card fully inside the white border.',
    },
  ] as const satisfies readonly ScanCoachStepItem[],

  coachSurfaceStepTitle: 'Pick the right surface',
  coachSurfaceStepSubtitle: 'Contrast helps the camera see your lid clearly.',

  coachDemoTitle: 'Watch a successful scan',
  coachDemoSubtitle: 'This is what good alignment looks like in motion.',
  coachScanSteps: [
    {
      number: 1,
      title: 'Tap Start scan',
      body: 'Hold the phone straight above your setup.',
    },
    {
      number: 2,
      title: 'Wait for green',
      body: 'The frame turns green when lid and card are locked in.',
    },
    {
      number: 3,
      title: 'Hold still',
      body: 'Stay steady until the scan finishes.',
    },
  ] as const satisfies readonly ScanCoachStepItem[],

  cameraSubtitle: 'Put the cross on the center of your lid · card below in the frame',
  cameraAlign: 'Leave a gap between lid and card',
  cameraDistance: 'Adjust distance so lid and card stay inside the frame',
  cameraDistancePill: 'Hold phone straight above ↓',
  gapLabel: 'Leave a gap',
  crossCenterHint: 'Set cross in the center of the lid',

  liveReady: 'Ready — hold steady, capturing automatically',
  liveVerifying:
    'Hold steady — checking photo… keep lid and card in the frame',
  liveCardOnly: 'Card found — align the cross with the center of your lid',
  liveLidOnly:
    'Card not seen — slowly move your phone closer or back until Card detected turns on',
  liveAlign: 'Align the cross with the lid center · leave a gap to the card',
  liveTooFar:
    'Move closer — lid and card need to be larger in the frame',
  liveTooClose:
    'Move back — keep the full lid and card in the frame',
  liveSearching: 'Cross on lid center · card below inside the frame',
  liveProbeCardHint:
    'Card not clear in photo — slowly move closer or back, then hold steady',
  liveProbeLidHint:
    'Lid not clear in photo — center the cross on your lid and hold steady',
  cardZoneDistanceHint: 'Slowly move closer or back',

  sessionLookingForCard: 'Looking for your card...',
  sessionCardFound: 'Card found — now find the lid...',
  sessionLidFound: 'Lid found — hold steady...',

  failureCard:
    'Lay a standard card flat below the lid, fully inside the frame, with even light. Then scan again.',
  failureLid:
    'Align the cross with the center of your lid inside the frame on a flat, contrasting surface. Then tap Start scan.',
  failureBoth:
    'We need both the lid and the card in one sharp photo. Hold steady when the frame turns green.',
  failureGeneric:
    'Hold steady when the frame turns green, with the lid above and the card below. Tap Start scan to try again.',
  failureStopped:
    'No photos were saved. Tap Start scan, wait for the green frame, then hold steady.',
  failureTimeout:
    'Align the lid and card until the frame turns green, then hold still. Tap Start scan to try again.',

  homeScanStep:
    'Align the cross with your lid center and keep a standard card below — capture when ready.',
  resultAddCard: 'Add a standard card',
  resultRetryWithCard:
    'Lay a standard card below the lid, then scan again so we can find the right replacement.',
  resultRetrySurface:
    'Try scanning again on a light flat surface with the card below the lid.',
  analyzerNoCard: (distanceCm: number) =>
    `No card detected — hold the phone about ${distanceCm} cm away, or lay a standard card below the lid.`,

  onboardingScanBody:
    'Follow the steps above — any standard card sets the true size on any phone, so you get an accurate fit every time.',

  setupGuideButton: 'Setup guide',

  scanBannerActivating: 'Starting scan — hold your phone steady above the lid',
  scanBannerSearching: 'Looking for card and lid — keep phone in position',
  scanBannerAnalyzing: 'Analyzing your scan — please wait…',
  scanBannerHoldPosition: 'Hold still — keep the cross on your lid center',
  scanBannerTimedOut: 'Scan timed out — tap Start scan to try again',
  scanBannerIdle: 'Tap Start scan when your lid and card are in the frame',
} as const;

export const SCAN_GUIDE_STEPS = [
  {
    step: 1,
    title: 'Set up on a flat surface',
    body: `${SCAN_GUIDE_COPY.setupSurface} ${SCAN_GUIDE_COPY.setupContrast}`,
  },
  {
    step: 2,
    title: 'Align with the frame',
    body: `Align the cross with the center of your lid and keep a ${SCAN_GUIDE_COPY.cardShort} below it inside the frame. ${SCAN_GUIDE_COPY.setupGap}`,
  },
  {
    step: 3,
    title: 'Start scan & hold steady',
    body: 'Tap Start scan. When the frame glows green, stay still until analysis finishes.',
  },
] as const;

export type ScanSurfaceTip = {
  id: string;
  lidLabel: string;
  lidColor: string;
  surfaceLabel: string;
  surfaceColor: string;
  body: string;
};

export const SCAN_SURFACE_TIPS: ScanSurfaceTip[] = [
  {
    id: 'dark-lid',
    lidLabel: 'Dark or wood lid',
    lidColor: '#4A4A48',
    surfaceLabel: 'Light surface',
    surfaceColor: '#F4F2EC',
    body: 'Dark lids need contrast — use a clean white or light counter for the cleanest edge.',
  },
  {
    id: 'light-lid',
    lidLabel: 'Light or white lid',
    lidColor: '#E6E6E4',
    surfaceLabel: 'Dark surface',
    surfaceColor: '#2C322E',
    body: 'Light lids stand out on a clean black or dark table — avoid matching the lid to the background.',
  },
];
