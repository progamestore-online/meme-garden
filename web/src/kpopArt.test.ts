import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import registry from '../../content/kpop-registry.v1.json';
import { content, resolvePattern } from '../../src/content.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Art } from './Art';

describe('fictional illustration registry', () => {
  it('routes the planned catalogue IDs to local WebP assets', () => {
    for (const id of ['bts-rm', 'skz-bang', 'ive-yujin', 'lsf-chaewon', 'aes-karina', 'kse-manon', 'crt-martin', 'iu-iu', 'ch-chungha', ...['bts','skz','ive','lsf','aes','kse','crt'].map(group => `${group}-group`)]) {
      expect(renderToStaticMarkup(createElement(Art, { id }))).toContain(`/art/kpop/${id}.webp`);
    }
  });
  it('records one original piece per listed member and group with unique files', () => {
    expect(registry.artworks).toHaveLength(69);
    const ids = registry.artworks.map(a => a.artId);
    expect(new Set(ids).size).toBe(69);
    const images = ids.map(id => readFileSync(new URL(`../public/art/kpop/${id}.webp`, import.meta.url)));
    expect(new Set(images.map(b => b.toString('base64'))).size).toBe(69);
    for (const image of images) { expect(image.subarray(0, 4).toString()).toBe('RIFF'); expect(image.subarray(8, 12).toString()).toBe('WEBP'); }
    for (const art of registry.artworks) {
      expect(art.attribution).toContain('generated/adapted semi-realistic anime fan art');
      expect(art.description).toBeTruthy(); expect(art.styleNotes).toBeTruthy();
    }
  });
  it('allows each full group only with its own group art', () => {
    const topic = content.topics.find(t => t.id === 'kpop')!;
    for (const pattern of topic.patterns) for (const group of registry.groups.filter(g => pattern.slots.find(s => s.id === 'group')?.choices.some(c => c.id === g.id))) {
      const member = pattern.slots.find(s => s.id === 'member')!.choices.find(c => c.groupId === group.id && c.id.endsWith('-group'))!;
      const choices: Record<string,string> = { group: group.id, member: member.id };
      if (pattern.slots.some(s => s.id === 'count')) choices.count = '3';
      expect(resolvePattern('1','kpop',pattern.id,choices)).toBeTruthy();
      for (const other of registry.groups.filter(g => g.id !== group.id)) expect(resolvePattern('1','kpop',pattern.id,{...choices,group:other.id})).toBeNull();
    }
  });
});
