import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  characterNames, createCharacter, defaultCharacterRecipe, deleteCharacter, duplicateCharacter,
  listCharacters, snapshotCharacter, updateCharacter, validateCharacterRecipe,
} from './characters';
import { CharacterArt } from './CharacterArt';
import { Characters } from './Characters';
import { addPost, getPosts } from './localStore';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) });
});
const recipeA = { ...defaultCharacterRecipe, name: characterNames[0] };
const recipeB = { ...defaultCharacterRecipe, name: characterNames[13], type: 'bunny', expression: 'wink', hair: 'long', palette: 'berry', outfit: 'dress', accessory: 'flower', pose: 'dance', animation: 'party' };

describe('character artifact library', () => {
  it('creates, saves and reloads two distinct characters', () => {
    const a = createCharacter(recipeA);
    const b = createCharacter(recipeB);
    expect(a.artifactId).not.toBe(b.artifactId);
    expect(a).toMatchObject({ version: 1, kind: 'character', recipe: recipeA });
    const reloaded = listCharacters();
    expect(reloaded.map(c => c.recipe.name)).toEqual([recipeA.name, recipeB.name]);
    expect(reloaded[1].recipe).toEqual(recipeB);
    expect(JSON.parse(data.get('meme-garden-artifacts-v1')!)).toMatchObject({ version: 1 });
  });
  it('edits, duplicates and deletes artifacts', () => {
    const a = createCharacter(recipeA);
    const edited = updateCharacter(a.artifactId, { ...recipeA, expression: 'starry' });
    expect(edited.recipe.expression).toBe('starry');
    expect(edited.createdAt).toBe(a.createdAt);
    const copy = duplicateCharacter(a.artifactId);
    expect(copy.artifactId).not.toBe(a.artifactId);
    expect(copy.recipe).toEqual(edited.recipe);
    deleteCharacter(a.artifactId);
    expect(listCharacters().map(c => c.artifactId)).toEqual([copy.artifactId]);
    expect(() => deleteCharacter(a.artifactId)).toThrow();
    expect(() => updateCharacter(a.artifactId, recipeA)).toThrow();
  });
  it('rejects unapproved preset values and typed names', () => {
    expect(validateCharacterRecipe({ ...recipeA, name: 'Typed By Hand' })).toBeNull();
    expect(validateCharacterRecipe({ ...recipeA, type: 'idol-lookalike' })).toBeNull();
    expect(validateCharacterRecipe({ ...recipeA, extra: 'x' })).toBeNull();
    expect(() => createCharacter({ ...recipeA, palette: 'neon' })).toThrow();
    expect(listCharacters()).toEqual([]);
  });
  it('migrates a bare-array store and refuses corrupt data without overwriting it', () => {
    const a = createCharacter(recipeA);
    data.set('meme-garden-artifacts-v1', JSON.stringify([a, { junk: true }, a]));
    expect(listCharacters()).toEqual([a]);
    data.set('meme-garden-artifacts-v1', '{');
    expect(() => listCharacters()).toThrow(/could not be read/i);
    expect(data.get('meme-garden-artifacts-v1')).toBe('{');
    data.set('meme-garden-artifacts-v1', JSON.stringify({ version: 99, artifacts: [] }));
    expect(() => listCharacters()).toThrow(/could not be read/i);
  });
  it('posts store immutable snapshots across topics, surviving edit and delete', () => {
    const a = createCharacter(recipeA);
    const snapshot = snapshotCharacter(a);
    const petPost = addPost({ version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat', character: snapshot }, 'pop');
    const foodPost = addPost({ version: '1', topicId: 'food', patternId: 'food-pattern-1', choices: { food: 'pizza', meal: 'lunch' }, artId: 'pizza', character: snapshot }, 'party');
    updateCharacter(a.artifactId, { ...recipeA, name: characterNames[5], expression: 'sleepy' });
    deleteCharacter(a.artifactId);
    const posts = getPosts().filter(p => p.character?.artifactId === a.artifactId);
    expect(posts.map(p => p.postId).sort()).toEqual([petPost, foodPost].sort());
    expect(posts.every(p => p.character?.recipe.name === recipeA.name && p.character?.recipe.expression === 'happy')).toBe(true);
    expect(posts.map(p => p.topicId).sort()).toEqual(['food', 'pets']);
    expect(listCharacters()).toEqual([]);
  });
  it('preserves existing posts and rejects invalid character snapshots in posts', () => {
    expect(getPosts()).toHaveLength(41);
    const a = createCharacter(recipeA);
    expect(() => addPost({ version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat', character: { artifactId: a.artifactId, recipe: { ...recipeA, name: 'Nope' } } })).toThrow();
    expect(getPosts()).toHaveLength(41);
  });
  it('renders distinct character art and the empty library without typed fields', () => {
    const htmlA = renderToStaticMarkup(createElement(CharacterArt, { recipe: recipeA }));
    const htmlB = renderToStaticMarkup(createElement(CharacterArt, { recipe: recipeB }));
    expect(htmlA).toContain(recipeA.name);
    expect(htmlA).not.toBe(htmlB);
    const library = renderToStaticMarkup(createElement(Characters, { posts: [], onUse: () => {}, onShowPosts: () => {} }));
    expect(library).toContain('My characters');
    expect(library).toContain('SAVED LOCALLY');
    expect(library).not.toContain('<input');
    expect(library).not.toContain('<textarea');
  });
});

import {
  characterAuras, characterBlush, characterCombinationCount, characterEars, characterEyes,
  characterFrames, characterHairColors, characterMouths, characterProps, characterRarity,
  characterScenes, characterShoes, characterSkinTones, characterStyleTags, characterTails,
  characterTypes, randomCharacterRecipe, toggleFavouriteCharacter,
} from './characters';

describe('character designer v2', () => {
  const v1 = {
    version: 1, name: 'Mochi Paws', type: 'cat', expression: 'happy', hair: 'tuft',
    palette: 'peach', outfit: 'hoodie', accessory: 'bow', pose: 'wave', animation: 'pop',
  };
  it('migrates v1 recipes and snapshots to v2 defaults that render identically', () => {
    const migrated = validateCharacterRecipe(v1)!;
    expect(migrated.version).toBe(2);
    expect(migrated).toMatchObject({ skin: 'palette', hairColor: 'palette', eyes: 'classic', mouth: 'classic', blush: 'pink', ears: 'auto', tail: 'none', shoes: 'none', prop: 'none', scene: 'palette', frame: 'none', aura: 'none' });
    const html = renderToStaticMarkup(createElement(CharacterArt, { recipe: migrated }));
    expect(html).toContain('frame-none');
    expect(html).toContain('#ffe9d6'); // palette background circle preserved
    // Old artifact in storage loads and re-saves as v2 without data loss.
    const id = '123e4567-e89b-42d3-a456-426614174000';
    data.set('meme-garden-artifacts-v1', JSON.stringify({ version: 1, artifacts: [{ version: 1, kind: 'character', artifactId: id, createdAt: 1, updatedAt: 2, recipe: v1 }] }));
    expect(listCharacters()[0].recipe).toEqual(migrated);
    const post = addPost({ version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat', character: { artifactId: id, recipe: v1 as never } }, 'pop');
    expect(getPosts().find(p => p.postId === post)?.character?.recipe).toEqual(migrated);
  });
  it('rejects invalid v2 values and unknown fields', () => {
    const good = { ...defaultCharacterRecipe };
    expect(validateCharacterRecipe(good)).toEqual(good);
    expect(validateCharacterRecipe({ ...good, prop: 'rocket' })).toBeNull();
    expect(validateCharacterRecipe({ ...good, scene: 'moon' })).toBeNull();
    expect(validateCharacterRecipe({ ...good, skin: '#fff' })).toBeNull();
    expect(validateCharacterRecipe({ ...good, extra: 1 })).toBeNull();
    const { aura: _aura, ...missing } = good;
    expect(validateCharacterRecipe(missing)).toBeNull();
  });
  it('randomise always produces valid, varied recipes', () => {
    let seed = 42;
    const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const r = randomCharacterRecipe(rng);
      expect(validateCharacterRecipe(r)).toEqual(r);
      seen.add(JSON.stringify(r));
    }
    expect(seen.size).toBeGreaterThan(190);
    expect(randomCharacterRecipe(rng, 'Mochi Paws').name).toBe('Mochi Paws');
    expect(characterCombinationCount).toBeGreaterThan(1e12);
  });
  it('every new option renders distinct valid SVG art', () => {
    const base = { ...defaultCharacterRecipe };
    const dims: [string, readonly string[]][] = [
      ['type', characterTypes], ['eyes', characterEyes], ['mouth', characterMouths],
      ['blush', characterBlush], ['ears', characterEars], ['tail', characterTails],
      ['shoes', characterShoes], ['prop', characterProps], ['scene', characterScenes],
      ['frame', characterFrames], ['aura', characterAuras],
      ['skin', characterSkinTones.map(s => s.id)], ['hairColor', characterHairColors.map(c => c.id)],
    ];
    for (const [key, options] of dims) {
      const renders = new Set<string>();
      for (const option of options) {
        const recipe = { ...base, [key]: option };
        expect(validateCharacterRecipe(recipe), `${key}=${option}`).not.toBeNull();
        const html = renderToStaticMarkup(createElement(CharacterArt, { recipe }));
        expect(html).toContain('<svg');
        expect(html).not.toContain('NaN');
        expect(html).not.toContain('undefined');
        renders.add(html);
      }
      // 'palette'/'auto'/'classic' defaults may coincide with one explicit
      // option, but options must overwhelmingly change the artwork.
      expect(renders.size, key).toBeGreaterThanOrEqual(options.length - 1);
    }
  });
  it('rarity and style tags are deterministic; favourites persist', () => {
    const r = { ...defaultCharacterRecipe, prop: 'lightstick', scene: 'stage', aura: 'sparkles' };
    expect(characterRarity(r)).toEqual(characterRarity({ ...r }));
    expect(['Common', 'Rare', 'Epic', 'Legendary']).toContain(characterRarity(r).tier);
    expect(characterStyleTags(r)).toContain('lightstick');
    const a = createCharacter(r);
    expect(toggleFavouriteCharacter(a.artifactId).favourite).toBe(true);
    expect(listCharacters()[0].favourite).toBe(true);
    expect(toggleFavouriteCharacter(a.artifactId).favourite).toBeUndefined();
    expect(listCharacters()[0].favourite).toBeUndefined();
  });
});

import { mascotPresets, mascotTypes } from './characters';
describe('original Meme Garden mascots', () => {
  it('ships at least 6 original mascot types with valid distinct presets', () => {
    expect(mascotPresets.length).toBeGreaterThanOrEqual(6);
    expect(new Set(mascotTypes).size).toBe(mascotPresets.length);
    expect(new Set(mascotPresets.map(m => m.id)).size).toBe(mascotPresets.length);
    const renders = new Set<string>();
    for (const m of mascotPresets) {
      expect(characterTypes).toContain(m.recipe.type);
      expect(validateCharacterRecipe(m.recipe), m.id).toEqual(m.recipe);
      const html = renderToStaticMarkup(createElement(CharacterArt, { recipe: m.recipe }));
      expect(html).toContain('<svg');
      expect(html).not.toContain('NaN');
      expect(html).not.toContain('undefined');
      renders.add(html);
      // Full dimension compatibility: options still validate and render.
      for (const patch of [{ expression: 'love' }, { hair: 'curly' }, { accessory: 'crown' },
        { outfit: 'stage' }, { prop: 'mic' }, { scene: 'arcade' }, { frame: 'gold' }, { aura: 'confetti' }]) {
        const recipe = { ...m.recipe, ...patch };
        expect(validateCharacterRecipe(recipe), `${m.id} ${JSON.stringify(patch)}`).not.toBeNull();
        expect(renderToStaticMarkup(createElement(CharacterArt, { recipe }))).toContain('<svg');
      }
    }
    expect(renders.size).toBe(mascotPresets.length);
  });
  it('rejects unknown mascot-like type ids', () => {
    expect(validateCharacterRecipe({ ...defaultCharacterRecipe, type: 'mascot-nibbles' })).toBeNull();
    expect(validateCharacterRecipe({ ...defaultCharacterRecipe, type: 'plush-bunny-2' })).toBeNull();
  });
});
