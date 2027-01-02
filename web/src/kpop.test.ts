import { describe, it, expect, vi } from 'vitest';
import { content, resolvePattern } from '../../src/content.mjs';
import { getPosts, addPost, toggleLike, addReply } from './localStore';
import registry from '../../content/kpop-registry.v1.json';

describe('K-pop pack', () => {
  it('includes each expanded roster and rejects cross-group choices', () => {
    const topic = content.topics.find(t => t.id === 'kpop')!;
    const pattern = topic.patterns.find(p => p.id === 'kpop-pattern-expanded')!;
    const groups = pattern.slots.find(s => s.id === 'group')!.choices;
    const members = pattern.slots.find(s => s.id === 'member')!.choices;
    const counts: Record<string, number> = { bts: 7, skz: 8, ive: 6, lsf: 5, aes: 4, kse: 6, crt: 5 };
    for (const [id, count] of Object.entries(counts)) {
      const group = registry.groups.find(g => g.id === id)!;
      expect(group.members).toHaveLength(count);
      const choices = members.filter(m => m.groupId === id);
      expect(choices).toHaveLength(count + 1);
      expect(choices.some(m => m.id === `${id}-group`)).toBe(true);
      for (const member of choices) {
        expect(topic.art).toContain(member.id);
        expect(resolvePattern('1', 'kpop', pattern.id, { group: id, member: member.id })).not.toMatch(/[{}]/);
        const other = groups.find(g => g.id !== id)!;
        expect(resolvePattern('1', 'kpop', pattern.id, { group: other.id, member: member.id })).toBeNull();
      }
    }
    for (const solo of registry.solos) {
      expect(topic.art).toContain(solo.artId);
      expect(resolvePattern('1', 'kpop', pattern.id, { group: solo.id, member: solo.artId })).toBeTruthy();
    }
  });
  it('contains the exact rosters and resolves only compatible selections', () => {
    const topic = content.topics.find(t => t.id === 'kpop')!;
    const expected: Record<string, string[]> = { blackpink: ['Jisoo','Jennie','Rosé','Lisa'], illit: ['Yunah','Minju','Moka','Wonhee','Iroha'], babymonster: ['Rora','Pharita','Asa','Rami','Chiquita','Ruka','Ahyeon'] };
    expect(topic.art).toHaveLength(69);
    for (const pattern of topic.patterns.slice(0, 8)) {
      const members = pattern.slots.find(s => s.id === 'member')!.choices;
      for (const [group, names] of Object.entries(expected)) {
        expect(members.filter(m => m.groupId === group && !m.id.endsWith('-group')).map(m => m.text)).toEqual(names);
        for (const m of members) {
          const choices: Record<string,string> = { group, member: m.id };
          if (pattern.slots.some(s => s.id === 'count')) choices.count = '3';
          const text = resolvePattern('1', 'kpop', pattern.id, choices);
          if (m.groupId === group) expect(text).not.toMatch(/[{}]/); else expect(text).toBeNull();
        }
      }
    }
  });
  it('retains legacy data and offers local filtered seeds', () => {
    const storage = new Map<string,string>();
    vi.stubGlobal('localStorage', {getItem: (k:string) => storage.get(k) ?? null, setItem: (k:string,v:string) => storage.set(k,v)});
    const id = addPost({version:'1',topicId:'pets',patternId:'pet-pattern-1',choices:{animal:'cat',mood:'napping'},artId:'cat'});
    toggleLike(id); addReply(id,'haha');
    expect(getPosts().find(p => p.postId === id)).toMatchObject({liked:true,replies:[{text:'That made me smile!'}]});
    expect(getPosts().filter(p => p.topicId === 'kpop')).toHaveLength(33);
    expect(resolvePattern('1','food','food-pattern-1',{food:'pizza',meal:'lunch'})).toBeTruthy();
    expect(resolvePattern('1','school','school-pattern-1',{tool:'book',verdict:'iconic'})).toBeTruthy();
  });
});
