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

  setupSurface: 'Use a clean flat surface — plain black or white works best',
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
  coachSubtitle:
    'Place the lid and card on a black surface — then you’re ready.',
  coachFinalStepButton: 'Start scan',
  coachNextButtonShort: 'Next',
  coachStep1Badge: 'Step 1 of 2',
  coachStep1Title: 'Use a clean black surface',
  coachStep1Body: '',
  coachStep2Badge: 'Setup',
  coachStep2Title: 'Place lid and card on a black surface',
  coachStep2Body:
    'Use a clean black surface. Lay the lid flipped (inside up) next to the reference card.',
  coachPageLabelSetup: 'Step 1 · Table setup',
  coachPageLabelAlign: 'Step 2 · Align',
  coachPageLabelDemo: 'Step 3 · Watch & scan',
  coachNextButton: 'Next — align in camera',
  coachNextButtonDemo: 'Next — watch it work',
  coachButton: 'Got it — open camera',
  coachBackButton: 'Back',
  coachSceneModeLabel: 'Lid surface (helps accuracy)',
  coachSceneModeAuto: 'Auto',
  coachSceneModeDark: 'Dark lid',
  coachSceneModeLight: 'Light lid',
  coachSceneModeMetallic: 'Metallic',

  coachAlignPageTitle: 'Align in the camera',
  coachAlignPageSubtitle:
    'Center the cross on your lid and keep both in the frame.',
  coachDemoPageTitle: 'Watch a successful scan',
  coachDemoPageSubtitle:
    'This is what good alignment looks like from start to finish.',

  coachSetupStepTitle: 'Place lid & card on the table',
  coachSetupStepSubtitle:
    'Use a flat surface with a visible gap between lid and card.',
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
      body: 'The frame turns green when lid and card are locked in. Leave a small gap between them.',
    },
    {
      number: 3,
      title: 'Hold still',
      body: 'Stay steady until you see Analyzing. The circle may disappear, but keep holding still until you see Analyzing.',
    },
  ] as const satisfies readonly ScanCoachStepItem[],

  cameraSubtitle:
    'Put the cross on the center of your lid · card below in the frame',
  cameraAlign: 'Leave a gap between lid and card',
  cameraDistance: 'Adjust distance so lid and card stay inside the frame',
  cameraDistancePill: 'Hold phone straight above ↓',
  gapLabel: 'Leave a gap',
  gapZoneLabel: 'gap',
  crossCenterHint: 'Set cross in the center of the lid',
  assistantStep1Hint: 'Set the lid and card in place',
  assistantStep2Hint: 'Hold phone flat, then tap Scan',
  assistantSpeechGreeting: 'Hello, I am your Verre assistant.',
  assistantSpeechStep1: 'Place the lid and card in their places.',
  assistantSpeechStep2:
    'Hold your phone flat to make it green, then press scan.',
  holdStillDontMove: "Don't move your phone",

  distanceGoodChip: 'Distance',
  scanProgressTitle: 'Scan progress',
  scanProgressStep: (done: number, total: number) => `${done}/${total}`,
  scanProgressHintCard: 'Find your card in the frame',
  scanProgressHintLid: 'Center the cross on your lid',
  scanProgressHintIdle: 'Frame lid and card · tap Start when ready',
  scanProgressHintDistance: 'Raise or lower phone until Distance is green',
  scanProgressHintSnap: 'Hold still — don’t move',
  scanProgressHintReady: 'All green — hold steady, don’t move',
  scanChipCard: 'Card',
  scanChipLid: 'Lid',
  scanChipDistance: 'Distance',
  scanChipDistanceReady: 'Ready',
  scanChipCapturing: 'Snap',
  scanChipDone: '✓',
  scanChipIconCard: '▭',
  scanChipIconLid: '◎',
  scanChipIconDistance: '↕',
  scanChipIconSnap: '●',
  distanceMoveCloser: 'Lower phone slowly until the frame turns green',
  distanceMoveBack: 'Lift phone slowly until the frame turns green',
  distanceMeterTitle: 'Distance',
  /** Left of bar — card looks small (phone too high / far). */
  distanceMeterFarEdge: 'Too far',
  distanceMeterFarHint: '↓ lower phone',
  /** Right of bar — card looks large (phone too low / close). */
  distanceMeterCloseEdge: 'Too close',
  distanceMeterCloseHint: '↑ lift phone',
  distanceMeterSweetSpot: 'Green zone',
  distanceMeterGood: 'Ready — hold steady',
  distanceMeterAdjusting: 'Adjust until green',
  distanceMeterWaiting: 'Show card and lid in the frame',
  distanceMeterMessage: (
    zone: 'unknown' | 'far' | 'good' | 'close',
    _cm: number | null,
  ): string => {
    switch (zone) {
      case 'good':
        return 'Ready — hold steady, don’t move';
      case 'far':
        return 'Lower phone slowly until the bar turns green';
      case 'close':
        return 'Lift phone slowly until the bar turns green';
      default:
        return 'Raise or lower phone until green';
    }
  },
  /** @deprecated use distanceMeterFarEdge */
  distanceMeterFar: '↑ Far',
  /** @deprecated use distanceMeterCloseEdge */
  distanceMeterClose: 'Close ↓',
  /** @deprecated use distanceMeterSweetSpot */
  distanceMeterTarget: '25 cm',
  distanceMeterCm: (cm: number) => `~${cm} cm`,

  /** Shown on the capturing chip only — no in-frame banner. */
  liveLockedCapturing: 'Hold still — capturing…',
  liveHoldStillForCapture: 'Hold steady — don’t move',
  capturingChip: 'Hold still…',

  liveReady: 'All green — hold steady, don’t move',
  liveVerifying: 'Hold steady — don’t move your phone',
  liveCardOnly: 'Card found — align the cross with the center of your lid',
  liveLidOnly:
    'Frame the card below the lid — adjust until both show in the frame',
  liveAlign: 'Align the cross with the lid center · leave a gap to the card',
  liveTooFar: 'Lower phone slowly until lid and card fill the frame',
  liveTooClose: 'Lift phone slowly — keep the full lid and card in the frame',
  liveHoldStill: 'Hold the phone still — almost there',
  livePhoneTiltHint: 'Hold phone flat above the lid — don’t tilt toward you',
  phoneLevelTitle: 'Current tilt',
  phoneLevelParallel: 'Level OK',
  phoneLevelTilted: 'Tilted toward you — level the phone',
  phoneLevelTiltBack: 'Tilt phone back',
  phoneLevelSensorOff: 'Level unavailable',
  liveAlignToCircle: 'Adjust until the circle hugs your lid (88%+ alignment)',
  liveAligningHold: 'Hold steady — locking alignment…',
  liveSearching: 'Cross on lid center · card below inside the frame',
  liveProbeCardHint:
    'Card not clear — keep lid and card in frame, then hold steady',
  liveProbeLidHint:
    'Lid not clear — center the cross on your lid and hold steady',
  liveProbeContrastHint:
    'Hard to see the lid edge — use a contrasting surface (dark lid → light surface)',
  liveProbeMismatchHint: 'Adjust to match lid edge',
  liveProbeGapHint:
    'Leave a small gap between the lid and card — they should not touch',
  cardZoneDistanceHint: 'Frame the card below the lid',

  sessionLookingForCard: 'Looking for your card...',
  sessionCardFound: 'Card found — now find the lid...',
  sessionLidFound: 'Lid found — hold steady, don’t move',

  analyzingMeasuring: 'Measuring your lid…',
  analyzingCapturing: 'Hold steady — capturing…',
  analyzingMatching: 'Matching catalog sizes…',
  analyzingConfirming: 'Double-checking the size…',
  analyzingFinding: 'Finding your best fit…',
  analyzingVerifying: 'Checking scan consistency…',

  verificationRescanTitle: 'Try scanning again',
  verificationRescanBody:
    'Wait for the green frame, then hold steady — don’t move your phone until you see Analyzing.',

  verificationRescanPrimaryButton: 'Scan again',
  verificationRescanSetupGuideLink: 'View setup guide',
  verificationRescanStepsHeading: 'Before you scan again',

  verificationRescanLowContrast: {
    title: 'Hard to see the lid edge',
    subtitle:
      'The lid blended with the surface, so we couldn’t lock a reliable size.',
    steps: [
      'Use a contrasting surface — dark lid on white, or light lid on dark',
      'Tap Start scan and wait for the green frame',
      'Hold still — don’t move until you see Analyzing',
    ],
  },
  verificationRescanLargeSpread: {
    title: 'Readings didn’t stay consistent',
    subtitle:
      'Measurements jumped between captures — usually from moving during the scan.',
    steps: [
      'Keep the cross centered on your lid',
      'Wait for the green frame before holding still',
      'Don’t move your phone until Analyzing appears',
    ],
  },
  verificationRescanProbeMismatch: {
    title: 'Size was too close to call',
    subtitle:
      'We got mixed readings between nearby sizes. A steadier scan should fix this.',
    steps: [
      'Center the cross on the lid',
      'Use a plain, contrasting surface',
      'Wait for green, then hold still through Analyzing',
    ],
  },
  verificationRescanMixedVotes: {
    title: 'Mixed size readings',
    subtitle: 'The scan couldn’t agree on one size.',
    steps: [
      'Check the cross is on the lid center',
      'Wait for the green frame',
      'Hold still — don’t move until Analyzing',
    ],
  },
  verificationRescanTilt: {
    title: 'Phone angle affected the read',
    subtitle: 'Hold the phone flat above the lid for a cleaner measurement.',
    steps: [
      'Point the camera straight down at the lid',
      'Wait for green, then hold still',
      'Don’t move until Analyzing',
    ],
  },
  verificationRescanPhoneTilt: {
    title: 'Phone tilted toward you',
    subtitle:
      'Tilting the phone inflates the size reading. Hold it parallel to the table — not angled toward your face.',
    steps: [
      'Hold the phone flat above the lid, camera pointing straight down',
      'Don’t tilt the top of the phone toward you',
      'Wait for green, then hold still through Analyzing',
    ],
  },
  verificationRescanDefault: {
    title: 'Try scanning again',
    subtitle: 'We couldn’t confirm a consistent size from this scan.',
    steps: [
      'Align the cross with the center of your lid',
      'Wait for the green frame',
      'Hold still — don’t move until Analyzing',
    ],
  },

  scanDebugTitle: 'Scan debug log',
  scanDebugSubtitle:
    'After each scan, copy this log and paste it in Upwork so we can compare devices.',
  scanDebugCopyButton: 'Copy debug log',
  scanDebugCopiedButton: 'Copied!',

  failureCard:
    'Lay a standard card flat below the lid, fully inside the frame, with even light. Then scan again.',
  failureLid:
    'Align the cross with the center of your lid inside the frame on a flat, contrasting surface. Then tap Start scan.',
  failureLowContrast:
    'The lid edge is hard to see against this surface. Place a dark lid on a white or light surface (or a light lid on a dark one), then scan again.',
  failureBoth:
    'We need both the lid and the card in one sharp photo. Hold steady when the frame turns green.',
  failureGeneric:
    'Hold steady when the frame turns green, with the lid above and the card below. Tap Start scan to try again.',
  failureStopped:
    'No photos were saved. Tap Start scan, wait for the green frame, then hold steady.',
  failureTimeout:
    'Align the lid and card until the frame turns green, then hold still. Tap Start scan to try again.',

  failureRetryHint: 'Tap Start scan below to try again',

  // Progressive coaching — shown when the same problem repeats, with a more
  // specific fix and a pointer to the setup guide (top-right).
  failureCardRepeat:
    'Still no card. Lay a flat bank/ID card fully below the lid with even light — no edges cut off. Tap the guide (top-right) to see how.',
  failureLidRepeat:
    'Still can’t read the lid. Put it on a flat, plain, contrasting surface and set the cross dead-center. Tap the guide (top-right) for an example.',
  failureContrastRepeat:
    'The surface is still too close in color to the lid. Dark lid → white surface, light lid → dark surface. Tap the guide (top-right) for examples.',
  failureGenericRepeat:
    'Let’s reset the setup. Tap the guide (top-right) to review placement, then scan again.',

  homeScanStep:
    'Optional: scan the jar barcode if you have one, then align the cross with your lid center and keep a standard card below.',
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

  barcodeHubScreenTitle: 'Your jar’s barcode',
  barcodeHubStepBadge: 'Step 1',
  barcodeHubStepHeadline: 'Scan or enter your barcode',
  barcodeHubHeadline: 'Your jar’s barcode',
  barcodeHubTitle: 'Your jar’s barcode',
  barcodeHubSubtitle:
    'Every order starts here. Scan the label, or type the numbers.',
  barcodeHubScanCard: 'Scan barcode',
  barcodeHubScanCardBody: 'Use your camera on the jar label',
  barcodeHubEnterCard: 'Enter barcode',
  barcodeHubEnterCardBody: 'Type the numbers manually',
  barcodeHubOr: 'or',
  barcodeHubScanLid: 'Scan your lid',
  barcodeHubScanLidBody:
    'No barcode handy? Measure your lid with the camera instead.',
  barcodeHubNoBarcodeLink: 'No barcode? Scan your lid instead',
  barcodeHubDebugDivider: 'debug',
  barcodeHubDebugScanLidBody: 'Skip barcode and test the lid scan directly.',
  barcodeHubProgress: ['Barcode', 'Identify', 'Lid', 'Design'] as const,

  barcodeCameraTitle: 'Scan barcode',
  barcodeCameraSubtitle: 'Point your camera at the barcode on the jar or label',
  barcodeCameraLooking: 'Looking for barcode…',
  barcodeCameraLoading: 'Fetching product info…',
  barcodeCameraError: 'Could not look up this barcode — try again',

  barcodeManualTitle: 'Enter barcode',
  barcodeManualSubtitle:
    'Type the numbers printed under the barcode on your jar.',
  barcodeManualPlaceholder: 'e.g. 688267125201',
  barcodeManualInvalid: 'Enter a valid barcode (8–13 digits)',
  barcodeManualLookup: 'Look up product',
  barcodeManualScanInstead: 'Scan with camera',

  productConfirmTitle: 'Your jar',
  productConfirmMatchedEyebrow: 'Matched',
  productConfirmNewEyebrow: 'Step 2',
  productConfirmMatchedSubtitle:
    'We know this jar. You’re ready to design your lid.',
  productConfirmMatchedBadge: 'We’ve matched this jar before.',
  productConfirmNewBadge: 'One more step',
  productConfirmNewBody:
    'We don’t have this jar yet. Scan your lid so we can find the right size.',
  productConfirmSizeLabel: (sizeCode: string) => `Size ${sizeCode}`,
  productConfirmDesignLid: 'Design your lid',
  productConfirmVerifyLid: 'Verify by Scanning My Lid',
  productConfirmNotMyJar: 'Not my jar',
  productConfirmScanLid: 'Scan my lid',
  productConfirmOffUnavailable:
    'Product details unavailable from Open Food Facts',

  designEyebrow: 'Design',
  designSubtitle: 'Pick a finish and color. We’ll confirm details before production.',
  designFitBadge: (percent: number) => `${percent}% fit`,
  designPreviewCaption: 'Live preview — final options confirmed with you.',
  designFinishTitle: 'Finish',
  designFinishMatte: 'Matte',
  designFinishGloss: 'Gloss',
  designColorTitle: 'Color',
  designCustomTitle: 'Custom text',
  designCustomBody: 'Logo and engraving options coming soon.',
  designPriceLabel: 'Starting at',
  designContinue: 'Continue to order',
  designFooterNote:
    'Your fit is saved. We’ll finalize design details before production.',
  designErrorTitle: 'Couldn’t load this lid',
  designErrorBody: 'Please go back and try again.',
  designGoBack: 'Go back',

  cameraCopyValidation: 'This scan is optional and will verify your lid.',
  cameraCopyDiscovery:
    'Scan your lid on a flat surface with a card below for scale.',

  cameraTitle: 'Scan your lid',
  cameraTitleDiscovery: 'Find your size',
  cameraTitleValidation: 'Verify your lid',

  resultSavedForFuture: '',
  resultEyebrowSuccess: 'Matched',
  resultEyebrowRetry: 'Try again',
  resultSizeMatch: (sizeCode: string) =>
    `Verified — your lid matches Size ${sizeCode}.`,
  resultSizeMismatch: (expected: string, measured: string) =>
    `Expected Size ${expected} · Scanned Size ${measured}`,

  homeHeroSubtitle:
    'Scan your Metal lid and we’ll find the right replacement lid for you .',
  homeStep1Title: 'Scan or enter barcode',
  homeStep1Body: 'Use your camera or type the numbers from the label.',
  homeStep2Title: 'We identify your jar',
  homeStep2Body: 'We look up your jar and find the right lid size.',
  homeStep3Title: 'Scan your lid if needed',
  homeStep3Body: 'If we need a lid scan, we’ll guide you through it.',
  homeStep4Title: 'Design your replacement',
  homeStep4Body: 'Choose finish and color, then order your custom lid.',

  /** @deprecated use barcodeHub* — kept for type compat during migration */
  barcodeEntryTitle: 'Does your jar have a barcode?',
  barcodeEntrySubtitle:
    'Scan the product barcode first if you have one — it helps us identify your jar.',
  barcodeEntryYes: 'Yes — scan barcode',
  barcodeEntryNo: 'No barcode — scan my lid',
  barcodeCameraSkip: 'Skip to lid scan',
  productConfirmInventoryKnown: (
    sizeCode: string,
    brand: string,
    name: string,
  ) => `Size ${sizeCode} · ${brand} · ${name}`,
  productConfirmInventorySize: (sizeCode: string) =>
    `Known in inventory: Size ${sizeCode}`,
  productConfirmNotInInventory:
    'Scan your lid to find the correct replacement size.',
  productConfirmContinue: 'Continue to lid scan',

  cameraProductSubtitle: (name: string) => `Product: ${name}`,
  cameraProductChipHint: 'Scan the lid on this jar',
  cameraExpectedSizeSubtitle: (sizeCode: string) =>
    `Expected Size ${sizeCode} — scan your lid`,

  resultProductEyebrow: 'Product',
  resultInventoryLine: (sizeCode: string, brand: string, name: string) =>
    `Inventory: Size ${sizeCode} · ${brand} · ${name}`,
  resultSizeComparison: (inventorySize: string, measuredSize: string) =>
    `Inventory: Size ${inventorySize} · Measured: Size ${measuredSize}`,
  resultSavedToInventory: (sizeCode: string) =>
    `Saved this barcode to Size ${sizeCode} inventory.`,
  resultSaveInventoryFailed: 'Couldn’t save barcode to inventory — try again later.',

  homeBarcodeStep:
    'Scan or enter your jar’s barcode — we’ll identify your jar and find the right lid.',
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
    body: 'Tap Start scan. When the frame glows green, stay still until you see Analyzing. The circle may disappear, but keep holding still until you see Analyzing.',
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
