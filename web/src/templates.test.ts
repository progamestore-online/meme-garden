import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  celebrityArt, defaultCast, defaultLines, getTemplate, makeTemplateRecipe,
  petArt, stepText, templates, validateTemplateRecipe,
} from './templates';
import { addTemplatePost, getPosts, toggleLike, addReply } from './localStore';
import { createCharacter, deleteCharacter, defaultCharacterRecipe, snapshotCharacter, updateCharacter } from './characters';
import { Templates, TemplateScene } from './Templates';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
});

describe('template catalogue', () => {
  it('ships at least 8 distinct animated interaction templates', () => {
    expect(templates.length).toBeGreaterThanOrEqual(8);
    expect(new Set(templates.map(t => t.id)).size).toBe(templates.length);
    for (const id of ['fan-meet', 'interview', 'group-chat', 'duet-stage', 'quiz-battle', 'photocard-pull', 'comeback-countdown', 'pet-chat'])
      expect(getTemplate(id), id).toBeTruthy();
    for (const t of templates) {
      expect(t.slots.length).toBeGreaterThanOrEqual(2);
      expect(t.steps.length).toBeGreaterThanOrEqual(4);
      expect(t.beatMs).toBeGreaterThan(0);
      for (const step of t.steps) {
        expect(step.slotId === null || t.slots.some(s => s.id === step.slotId)).toBe(true);
        expect(step.lines.length).toBeGreaterThanOrEqual(1);
        if (!step.quizChoices) expect(step.lines.length).toBeGreaterThanOrEqual(3);
      }
      // Default cast/lines always resolve to a valid recipe.
      expect(validateTemplateRecipe(makeTemplateRecipe(t, defaultCast(t), defaultLines(t)))).toBeTruthy();
    }
  });
  it('quiz battle reuses sourced library quiz records', () => {
    const t = getTemplate('quiz-battle')!;
    const quizStep = t.steps.find(s => s.quizChoices)!;
    const recipe = makeTemplateRecipe(t, defaultCast(t), defaultLines(t));
    expect(stepText(t, recipe, quizStep)).toContain('?');
  });
  it('rejects free-text lines, unknown cast and tampered recipes', () => {
    const t = getTemplate('fan-meet')!;
    const good = makeTemplateRecipe(t, defaultCast(t), defaultLines(t));
    expect(validateTemplateRecipe({ ...good, lines: { ...good.lines, s1: 'typed by user' } })).toBeNull();
    expect(validateTemplateRecipe({ ...good, cast: { ...good.cast, star: { kind: 'celebrity', artId: 'not-real' } } })).toBeNull();
    expect(validateTemplateRecipe({ ...good, cast: { ...good.cast, star: { kind: 'pet', artId: 'cat' } } })).toBeNull();
    expect(validateTemplateRecipe({ ...good, extra: 'x' })).toBeNull();
    expect(validateTemplateRecipe({ ...good, templateVersion: 99 })).toBeNull();
  });
});

describe('template casting and posts', () => {
  it('substitutes celebrity, pet and own-character cast and snapshots immutably', () => {
    const mine = createCharacter({ ...defaultCharacterRecipe });
    const t = getTemplate('group-chat')!;
    const cast = {
      a: { kind: 'celebrity' as const, artId: celebrityArt[10].id },
      b: { kind: 'pet' as const, artId: petArt[1].id },
      c: { kind: 'own' as const, character: snapshotCharacter(mine) },
    };
    const id = addTemplatePost(makeTemplateRecipe(t, cast, defaultLines(t)));
    // Editing then deleting the artifact must not change the posted snapshot.
    updateCharacter(mine.artifactId, { ...defaultCharacterRecipe, name: 'Mango Glow', outfit: 'dress' });
    deleteCharacter(mine.artifactId);
    const post = getPosts().find(p => p.postId === id)!;
    expect(post.template?.templateId).toBe('group-chat');
    expect(post.text).toContain('Group Chat Chaos');
    const own = post.template!.cast.c;
    expect(own.kind).toBe('own');
    if (own.kind === 'own') expect(own.character.recipe.name).toBe(defaultCharacterRecipe.name);
    toggleLike(id); addReply(id, 'haha');
    const liked = getPosts().find(p => p.postId === id)!;
    expect(liked).toMatchObject({ liked: true, likeCount: 1, replies: [{ text: 'That made me smile!' }] });
  });
  it('preserves legacy seeded posts alongside template posts', () => {
    const before = getPosts();
    expect(before).toHaveLength(61);
    const t = getTemplate('pet-chat')!;
    addTemplatePost(makeTemplateRecipe(t, defaultCast(t), defaultLines(t)));
    const after = getPosts();
    expect(after).toHaveLength(62);
    expect(after.filter(p => p.seeded)).toHaveLength(61);
  });
  it('remix reopens the same scene with its cast and lines', () => {
    const t = getTemplate('fan-meet')!;
    const cast = { ...defaultCast(t), star: { kind: 'celebrity' as const, artId: 'illit-iroha' } };
    const lines = { ...defaultLines(t), s1: 'l2' };
    const recipe = makeTemplateRecipe(t, cast, lines);
    const html = renderToStaticMarkup(createElement(Templates, {
      myCharacters: [], initial: recipe,
      onPost: () => {}, onDesignNew: () => {}, onClose: () => {},
    }));
    expect(html).toContain('Fan-Meet Hello');
    expect(html).toContain('Iroha');
    expect(html).toContain('Post template meme');
    expect(html).not.toContain('<textarea');
  });
  it('gallery and scene render animated previews without typed fields', () => {
    const html = renderToStaticMarkup(createElement(Templates, {
      myCharacters: [], initial: null,
      onPost: () => {}, onDesignNew: () => {}, onClose: () => {},
    }));
    expect(html).toContain('Use template');
    expect(html).toContain('Quiz Battle');
    expect(html).not.toContain('<textarea');
    expect(html).not.toContain('type="text"');
    const t = getTemplate('comeback-countdown')!;
    const scene = renderToStaticMarkup(createElement(TemplateScene, {
      recipe: makeTemplateRecipe(t, defaultCast(t), defaultLines(t)),
    }));
    expect(scene).toContain('template-bubble');
    expect(scene).toContain('Fictional fan scene');
  });
});

import { mascotPresets } from './characters';
import { Art } from './Art';
describe('mascot casting', () => {
  it('mascots are castable in pet/any slots, post and remix-validate', () => {
    for (const m of mascotPresets) expect(petArt.some(a => a.id === m.id), m.id).toBe(true);
    const t = getTemplate('pet-chat')!;
    const cast = { ...defaultCast(t), pet: { kind: 'pet' as const, artId: 'mascot-nibbles' } };
    const recipe = makeTemplateRecipe(t, cast, defaultLines(t));
    expect(validateTemplateRecipe(recipe)).toBeTruthy();
    const id = addTemplatePost(recipe);
    const post = getPosts().find(p => p.postId === id)!;
    expect(post.template?.cast.pet).toEqual({ kind: 'pet', artId: 'mascot-nibbles' });
    expect(post.text).toContain('Nibbles');
    // Remix path: the stored recipe re-validates as-is.
    expect(validateTemplateRecipe(post.template)).toBeTruthy();
    // Mascots cannot fill a celebrity slot.
    const fan = getTemplate('fan-meet')!;
    expect(validateTemplateRecipe(makeTemplateRecipe(fan,
      { ...defaultCast(fan), star: { kind: 'pet' as const, artId: 'mascot-clover' } }, defaultLines(fan)))).toBeNull();
  });
  it('mascot cast art renders distinct original SVG', () => {
    const renders = new Set(mascotPresets.map(m => renderToStaticMarkup(createElement(Art, { id: m.id }))));
    expect(renders.size).toBe(mascotPresets.length);
    for (const html of renders) { expect(html).toContain('<svg'); expect(html).not.toContain('undefined'); }
  });
});
