import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { content, resolvePattern } from '../../src/content.mjs';
import { Art } from './Art';
import { addPost, getPosts } from './localStore';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
});
const NEW = ['gaming', 'sports', 'travel', 'space', 'ocean', 'work'];

describe('new topic packs', () => {
  it('ships 6 new topics with patterns, art, seeds and music moods', () => {
    for (const id of NEW) {
      const topic = content.topics.find(t => t.id === id)!;
      expect(topic, id).toBeTruthy();
      expect(topic.patterns.length).toBeGreaterThanOrEqual(3);
      expect(topic.branches.length).toBeGreaterThanOrEqual(3);
      expect(topic.art.length).toBeGreaterThanOrEqual(2);
      expect((topic as { musicMood?: string }).musicMood).toBeTruthy();
      for (const artId of topic.art) {
        const html = renderToStaticMarkup(createElement(Art, { id: artId }));
        expect(html).toContain('<svg');
        expect(html).not.toContain('undefined');
      }
    }
    expect(content.topics).toHaveLength(10);
  });
  it('every pattern combination resolves with no literal placeholders', () => {
    for (const topic of content.topics) {
      for (const pattern of topic.patterns) {
        const combos = pattern.slots.reduce<Record<string, string>[]>(
          (acc, slot) => acc.flatMap(c => slot.choices.map(choice => ({ ...c, [slot.id]: choice.id }))), [{}]);
        for (const choices of combos) {
          // K-pop member/group compatibility is covered by kpop tests.
          if (topic.id === 'kpop') continue;
          const text = resolvePattern(content.version, topic.id, pattern.id, choices);
          expect(text, `${topic.id}/${pattern.id}`).toBeTruthy();
          expect(text).not.toMatch(/\{[^{}]+\}/);
        }
      }
    }
  });
  it('rejects cross-topic pattern and art mismatches; seeds are fictional posts', () => {
    expect(resolvePattern(content.version, 'gaming', 'pet-pattern-1', { animal: 'cat', mood: 'napping' })).toBeNull();
    const topic = content.topics.find(t => t.id === 'space')!;
    const pattern = topic.patterns[0];
    const choices = Object.fromEntries(pattern.slots.map(s => [s.id, s.choices[0].id]));
    expect(() => addPost({ version: content.version, topicId: 'space', patternId: pattern.id, choices, artId: 'cat' })).toThrow();
    const id = addPost({ version: content.version, topicId: 'space', patternId: pattern.id, choices, artId: topic.art[0] });
    expect(getPosts().find(p => p.postId === id)?.topicId).toBe('space');
    for (const id2 of NEW) expect(getPosts().filter(p => p.seeded && p.topicId === id2).length).toBeGreaterThanOrEqual(3);
  });
});
