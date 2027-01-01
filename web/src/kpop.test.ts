import { describe, it, expect, vi } from 'vitest';
import { content, resolvePattern } from '../../src/content.mjs';
import { getPosts, addPost, toggleLike, addReply } from './localStore';

describe('K-pop pack', () => {
  it('contains the exact rosters and resolves only compatible selections', () => {
    const topic = content.topics.find(t => t.id === 'kpop')!;
    const expected: Record<string, string[]> = { blackpink: ['Jisoo','Jennie','Rosé','Lisa'], illit: ['Yunah','Minju','Moka','Wonhee','Iroha'], babymonster: ['Rora','Pharita','Asa','Rami','Chiquita','Ruka','Ahyeon'] };
    expect(topic.art).toHaveLength(19);
    for (const pattern of topic.patterns) {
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
    expect(getPosts().filter(p => p.topicId === 'kpop')).toHaveLength(8);
    expect(resolvePattern('1','food','food-pattern-1',{food:'pizza',meal:'lunch'})).toBeTruthy();
    expect(resolvePattern('1','school','school-pattern-1',{tool:'book',verdict:'iconic'})).toBeTruthy();
  });
});
