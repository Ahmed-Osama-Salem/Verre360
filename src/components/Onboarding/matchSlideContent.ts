import { getLidEntryBySizeCode } from '../../catalog/thinLineLids';

const DEMO_LID = getLidEntryBySizeCode('D')!;

export const DEMO_MATCH_PERCENT = 94;

export const MATCH_PREVIEW_PHASES = [
  {
    id: 'scan',
    flowLabel: 'Scan',
    title: 'Lid recognized',
    body: 'Your jar lid is identified on-device — the card sets true scale on any phone.',
  },
  {
    id: 'fit',
    flowLabel: 'Fit',
    title: 'Fit confirmed',
    body: 'We find the right replacement behind the scenes — no size letters shown to you.',
    matchPercent: DEMO_MATCH_PERCENT,
  },
  {
    id: 'design',
    flowLabel: 'Design',
    title: 'Design your lid',
    body: 'Choose finish and color, then continue to order your custom replacement.',
    matchPercent: DEMO_MATCH_PERCENT,
  },
] as const;
