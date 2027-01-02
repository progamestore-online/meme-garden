import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addPost, addTemplatePost, getPosts } from './localStore';
import { buildPublishRecipe, publishCheck, publishRecipeJson, validatePublishRecipe } from './publish';
import { defaultCast, defaultLines, getTemplate, makeTemplateRecipe } from './templates';
import { content } from '../../src/content.mjs';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
  });
});

function ownMeme() {
  const topic = content.topics.find(t => t.id === 'pets')!;
  const pattern = topic.patterns[0];
  const choices = Object.fromEntries(pattern.slots.map(s => [s.id, s.choices[0].id]));
  const id = addPost(
    { version: content.version, topicId: 'pets', patternId: pattern.id, choices, artId: topic.art[0] },
    'pop',
  );
  return getPosts().find(p => p.postId === id)!;
}

describe('publish-ready Community export (#6)', () => {
  it('builds and validates the exact curated recipe for an own meme', () => {
    const post = ownMeme();
    const recipe = buildPublishRecipe(post)!;
    expect(Object.keys(recipe).sort()).toEqual(
      ['animationId', 'artId', 'characterId', 'patternId', 'slots', 'topicId', 'version']);
    expect(recipe).toMatchObject({ version: 1, topicId: 'pets', animationId: 'pop', characterId: null });
    expect(validatePublishRecipe(recipe).ok).toBe(true);
    expect(JSON.parse(publishRecipeJson(recipe))).toEqual(recipe);
    const check = publishCheck(post);
    expect(check.eligible).toBe(true);
    // Honest gate: shared publishing is not enabled, whatever the recipe.
    expect(check.sharedPublishingEnabled).toBe(false);
    expect(check.checklist.find(i => i.id === 'platform')).toMatchObject({ ok: false });
    expect(check.checklist.find(i => i.id === 'platform')!.detail).toMatch(/not yet|pending/i);
  });

  it('rejects tampered, free-text and unknown recipes', () => {
    const recipe = buildPublishRecipe(ownMeme())!;
    expect(validatePublishRecipe({ ...recipe, version: 2 }).ok).toBe(false);
    expect(validatePublishRecipe({ ...recipe, caption: 'typed by user' }).ok).toBe(false);
    expect(validatePublishRecipe({ ...recipe, slots: { animal: 'typed', mood: 'x' } }).ok).toBe(false);
    expect(validatePublishRecipe({ ...recipe, artId: 'not-real' }).ok).toBe(false);
    expect(validatePublishRecipe({ ...recipe, animationId: 'explode' }).ok).toBe(false);
    expect(validatePublishRecipe({ ...recipe, characterId: 'has spaces!' }).ok).toBe(false);
    expect(validatePublishRecipe(null).ok).toBe(false);
    expect(validatePublishRecipe('recipe').ok).toBe(false);
  });

  it('seeded and template posts are honestly not eligible in recipe v1', () => {
    const seeded = getPosts().find(p => p.seeded)!;
    expect(buildPublishRecipe(seeded)).toBeNull();
    expect(publishCheck(seeded).eligible).toBe(false);
    const t = getTemplate('fan-meet')!;
    const id = addTemplatePost(makeTemplateRecipe(t, defaultCast(t), defaultLines(t)));
    const templatePost = getPosts().find(p => p.postId === id)!;
    const check = publishCheck(templatePost);
    expect(check.recipe).toBeNull();
    expect(check.eligible).toBe(false);
    expect(check.checklist.find(i => i.id === 'pattern')!.detail).toMatch(/not in the Community recipe v1/);
  });
});
