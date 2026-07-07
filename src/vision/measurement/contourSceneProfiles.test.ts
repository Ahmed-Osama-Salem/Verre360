import { resolveContourSceneProfile } from './contourSceneProfiles';

describe('resolveContourSceneProfile', () => {
  it('uses outward rim refine on light_lid for inner-lip → outer-rim consistency', () => {
    expect(resolveContourSceneProfile('light_lid').refineMode).toBe(
      'lowContrastOutward',
    );
  });

  it('keeps inward bounded refine on dark_lid', () => {
    expect(resolveContourSceneProfile('dark_lid').refineMode).toBe(
      'inwardBounded',
    );
  });
});
