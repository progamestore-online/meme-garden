import { describe, it, expect, vi } from 'vitest';
import { filterLibrary, isCorrect, libraryCounts, libraryRecords, recordLibraryAnswer } from './kpopLibrary';
import { addLibraryPost, getPosts } from './localStore';
import registry from '../../content/kpop-registry.v1.json';

const INITIAL_MEMBERS = ['Jisoo','Jennie','Rosé','Lisa','Yunah','Minju','Moka','Wonhee','Iroha','Ruka','Pharita','Asa','Ahyeon','Rami','Rora','Chiquita'];

describe('K-pop knowledge library', () => {
  it('has 100+ verified fact/quiz/trivia records and 30+ distinct fan jokes', () => {
    expect(libraryCounts.fact + libraryCounts.quiz + libraryCounts.trivia).toBeGreaterThanOrEqual(100);
    expect(libraryCounts.joke).toBeGreaterThanOrEqual(30);
    const jokes = libraryRecords.filter(r => r.type === 'joke');
    expect(new Set(jokes.map(r => r.text)).size).toBe(jokes.length);
    for (const joke of jokes) expect(joke.note).toMatch(/fictional fan/i);
  });
  it('uses stable unique IDs and covers every initial member', () => {
    const ids = libraryRecords.map(r => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const covered = new Set(libraryRecords.filter(r => r.type !== 'joke').flatMap(r => r.memberIds));
    for (const member of INITIAL_MEMBERS) expect(covered.has(member)).toBe(true);
  });
  it('sources every fact, quiz and trivia record from an official page', () => {
    for (const record of libraryRecords.filter(r => r.type !== 'joke')) {
      expect(record.sourceUrl).toMatch(/^https:\/\//);
      expect(record.reviewedAt).toBe('2027-01-02');
      expect(record.groupId).toBeTruthy();
      expect(registry.artworks.some(art => art.artId === record.artId)).toBe(true);
    }
  });
  it('gives every quiz/trivia exactly one correct answer with an explanation', () => {
    for (const record of libraryRecords.filter(r => r.type === 'quiz' || r.type === 'trivia')) {
      expect(record.choices).toHaveLength(4);
      expect(new Set(record.choices).size).toBe(4);
      expect(record.answerIndex).toBeGreaterThanOrEqual(0);
      expect(record.answerIndex).toBeLessThan(4);
      expect(record.choices!.filter((_, i) => isCorrect(record, i))).toHaveLength(1);
      expect(record.explanation).toBeTruthy();
      expect(record.question).not.toMatch(/[{}]/);
    }
  });
  it('contains no fabricated-text markers or popularity rankings', () => {
    const text = JSON.stringify(libraryRecords).toLowerCase();
    for (const marker of ['lorem', 'todo:', ' tbd ', 'most popular', 'best-selling', 'number one song']) {
      expect(text).not.toContain(marker);
    }
  });
  it('filters by type and group and scores answers locally once per card', () => {
    expect(filterLibrary('fact', 'blackpink').every(r => r.type === 'fact' && r.groupId === 'blackpink')).toBe(true);
    expect(filterLibrary('all', 'illit').length).toBeGreaterThan(20);
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) });
    const quiz = libraryRecords.find(r => r.type === 'quiz')!;
    expect(recordLibraryAnswer(quiz, quiz.answerIndex!)).toMatchObject({ answered: 1, correct: 1 });
    expect(recordLibraryAnswer(quiz, 0)).toMatchObject({ answered: 1, correct: 1 });
  });
  it('posts a library card as a local meme and keeps legacy recipes working', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) });
    const fact = libraryRecords.find(r => r.type === 'fact')!;
    const id = addLibraryPost(fact.id);
    const post = getPosts().find(p => p.postId === id)!;
    expect(post).toMatchObject({ topicId: 'kpop', libraryId: fact.id, artId: fact.artId, seeded: false });
    expect(post.text).toBe(fact.text);
    expect(getPosts().filter(p => p.seeded)).toHaveLength(79);
    expect(() => addLibraryPost('no-such-card')).toThrow();
  });
});
