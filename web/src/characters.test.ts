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
    expect(getPosts()).toHaveLength(23);
    const a = createCharacter(recipeA);
    expect(() => addPost({ version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat', character: { artifactId: a.artifactId, recipe: { ...recipeA, name: 'Nope' } } })).toThrow();
    expect(getPosts()).toHaveLength(23);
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
