import { ImageSourcePropType } from 'react-native';

export type OnboardingSlideVariant = 'welcome' | 'scan' | 'impact';

export type OnboardingSlide = {
  id: string;
  variant: OnboardingSlideVariant;
  stepLabel: string;
  eyebrow?: string;
  title: string;
  titleHighlight?: string;
  body: string;
  image: ImageSourcePropType;
  footerNote?: string;
};

/** Replace placeholder art in src/Assets/images when final onboarding visuals are ready. */
export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'welcome',
    variant: 'welcome',
    stepLabel: 'Step 1 of 2',
    eyebrow: 'Welcome',
    title: 'The right lid every time',
    titleHighlight: 'right lid',
    body: 'Verre 360 scans your thin-line metal lid and finds the right replacement fit — no measuring tape required.',
    image: require('../../Assets/images/verre_logo.png'),
  },
  {
    id: 'match',
    variant: 'impact',
    stepLabel: 'Step 2 of 2',
    eyebrow: 'Design & order',
    title: 'Design your replacement lid',
    titleHighlight: 'Design',
    body: 'After your scan, choose finish your custom thin-line replacement lid.',
    image: require('../../Assets/images/verre_logo.png'),
    footerNote: 'Scan → fit → design',
  },
];

export const ONBOARDING_SLIDE_COUNT = ONBOARDING_SLIDES.length;
