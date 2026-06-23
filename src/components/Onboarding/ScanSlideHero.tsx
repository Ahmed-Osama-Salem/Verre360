import React from 'react';
import ScanGuideAnimation from '../ScanGuideAnimation';

type ScanSlideHeroProps = {
  active: boolean;
};

const ScanSlideHero = ({ active }: ScanSlideHeroProps) => (
  <ScanGuideAnimation active={active} />
);

export default ScanSlideHero;
