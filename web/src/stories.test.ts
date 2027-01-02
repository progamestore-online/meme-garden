import { beforeEach, describe, expect, it } from 'vitest';
import {
  defaultStoryCast, makeStoryRecipe, storyBeatAt, storyScripts, validateStoryRecipe,
} from './stories';
import { addStoryPost, getPosts } from './localStore';
import { mascotPresets, snapshotCharacter } from './characters';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  } as Storage;
});

describe('story scripts', () => {
  it('ships at least 12 original anecdotes across topics', () => {
    expect(storyScripts.length).toBeGreaterThanOrEqual(12);
    expect(new Set(storyScripts.map(s => s.topic)).size).toBeGreaterThanOrEqual(7);
    for (const script of storyScripts) {
      expect(script.roles.length).toBeGreaterThanOrEqual(2);
      expect(script.roles.length).toBeLessThanOrEqual(4);
      expect(script.beats.length).toBeGreaterThanOrEqual(5);
      for (const beat of script.beats) {
        expect(script.roles.some(r => r.id === beat.role)).toBe(true);
        expect(beat.text.length).toBeGreaterThan(3);
      }
      // every role speaks, punchline is the last beat
      for (const role of script.roles)
        expect(script.beats.some(b => b.role === role.id)).toBe(true);
    }
  });
  it('beat sequencing advances and clamps', () => {
    expect(storyBeatAt(0, 6)).toBe(0);
    expect(storyBeatAt(2000, 6)).toBe(1);
    expect(storyBeatAt(999999, 6)).toBe(5);
  });
  it('default casting validates; bad casting rejected', () => {
    for (const script of storyScripts)
      expect(validateStoryRecipe(makeStoryRecipe(script, defaultStoryCast(script)))).toBeTruthy();
    const script = storyScripts[0];
    const bad = makeStoryRecipe(script, { a: { kind: 'pet', artId: 'nope' }, b: defaultStoryCast(script).b });
    expect(validateStoryRecipe(bad)).toBeNull();
  });
  it('seeded story posts appear and own story post snapshots cast', () => {
    expect(getPosts().filter(p => p.story && p.seeded).length).toBe(storyScripts.length);
    const script = storyScripts[0];
    const m = mascotPresets[1];
    const cast = {
      ...defaultStoryCast(script),
      a: { kind: 'own' as const, character: snapshotCharacter({ version: 1, kind: 'character', artifactId: m.artifactId, createdAt: 0, updatedAt: 0, recipe: m.recipe }) },
    };
    const id = addStoryPost(script.id, cast, null);
    const post = getPosts().find(p => p.postId === id)!;
    expect(post.seeded).toBe(false);
    expect(post.story?.cast.a.kind).toBe('own');
    expect(post.text).toContain(script.title);
  });
});
