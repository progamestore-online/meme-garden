import { describe, expect, it } from 'vitest';
import { contrastRatio, luminanceOfHex, relativeLuminance, textOnLuminance } from './contrast';
import { characterAnimations, characterSpeeds, characterTextStyles, defaultCharacterRecipe, validateCharacterRecipe } from './characters';
import { presets } from './localStore';

describe('adaptive text contrast', () => {
  it('dark backgrounds get light text, light backgrounds get dark text', () => {
    expect(textOnLuminance(relativeLuminance(10, 14, 24)).mode).toBe('light-text');
    expect(textOnLuminance(relativeLuminance(250, 248, 240)).mode).toBe('dark-text');
    expect(textOnLuminance(luminanceOfHex('#10141c')).color).toBe('#ffffff');
    expect(textOnLuminance(luminanceOfHex('#ffffff')).color).toBe('#17232e');
  });
  it('chosen text meets WCAG-ish contrast against its scrim colour', () => {
    // White text on the dark scrim over a black photo; dark text on light scrim over white.
    expect(contrastRatio(1, relativeLuminance(10, 16, 26))).toBeGreaterThan(4.5);
    expect(contrastRatio(luminanceOfHex('#17232e'), 1)).toBeGreaterThan(4.5);
    expect(contrastRatio(1, 0)).toBeCloseTo(21, 0);
  });
});
describe('animations and text styles', () => {
  it('ships 16 animation presets in designer and composer, with speeds and text styles', () => {
    expect(characterAnimations.length).toBe(16);
    expect([...presets]).toEqual([...characterAnimations]);
    for (const a of ['bounce', 'spin', 'wave', 'dance', 'float', 'wiggle', 'jump', 'sway', 'heartbeat', 'sparkle'])
      expect(characterAnimations).toContain(a);
    expect(characterSpeeds).toEqual(['slow', 'normal', 'fast']);
    expect(characterTextStyles.length).toBe(8);
    for (const speed of characterSpeeds) for (const textStyle of characterTextStyles)
      expect(validateCharacterRecipe({ ...defaultCharacterRecipe, speed, textStyle })).not.toBeNull();
    expect(validateCharacterRecipe({ ...defaultCharacterRecipe, speed: 'turbo' })).toBeNull();
    expect(validateCharacterRecipe({ ...defaultCharacterRecipe, textStyle: 'neon' })).toBeNull();
  });
  it('old v2 recipes without speed/textStyle migrate to defaults', () => {
    const { speed: _s, textStyle: _t, ...old } = defaultCharacterRecipe;
    expect(validateCharacterRecipe(old)).toEqual(defaultCharacterRecipe);
  });
});
