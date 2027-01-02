import { beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryRecords } from './kpopLibrary';
import { addQuizPost, addReply, getPosts, removeOwnPost, toggleLike } from './localStore';
import {
  answerQuiz, buyUnlock, equipUnlock, getWallet, levelInfo, quizAnswerFor, unlockables,
} from './rewards';

let data: Map<string, string>;
const quizzes = libraryRecords.filter(r => r.type === 'quiz' || r.type === 'trivia');
const correct = (i: number) => quizzes[i].answerIndex!;
const wrong = (i: number) => (quizzes[i].answerIndex! + 1) % 4;
const day = (d: number) => new Date(2027, 0, d, 12);

beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  });
});

describe('quiz rewards economy', () => {
  it('starts with the welcome grant and pays base + first-try + daily once', () => {
    expect(getWallet(day(2)).balance).toBe(30);
    const first = answerQuiz(quizzes[0].id, correct(0), day(2));
    expect(first).toMatchObject({ correct: true, alreadyAnswered: false, earned: 55 });
    expect(first.breakdown).toEqual({ base: 20, firstTry: 10, combo: 0, daily: 25 });
    expect(first.newBadges.map(b => b.id)).toContain('first-correct');
    expect(getWallet(day(2)).balance).toBe(85);
    // Second correct same day: combo bonus, no second daily bonus.
    const second = answerQuiz(quizzes[1].id, correct(1), day(2));
    expect(second.breakdown).toEqual({ base: 20, firstTry: 10, combo: 2, daily: 0 });
    expect(second.earned).toBe(32);
  });

  it('rewards once per record ever, and wrong answers pay 0 and reset combo', () => {
    answerQuiz(quizzes[0].id, correct(0), day(2));
    const again = answerQuiz(quizzes[0].id, correct(0), day(3));
    expect(again).toMatchObject({ alreadyAnswered: true, earned: 0, correct: true });
    expect(getWallet(day(3)).balance).toBe(85);
    const miss = answerQuiz(quizzes[1].id, wrong(1), day(3));
    expect(miss).toMatchObject({ correct: false, earned: 0 });
    expect(getWallet(day(3)).combo).toBe(0);
    // A wrong record cannot be re-answered for coins either.
    expect(answerQuiz(quizzes[1].id, correct(1), day(3)).earned).toBe(0);
    expect(quizAnswerFor(quizzes[1].id)?.correct).toBe(false);
    expect(() => answerQuiz(quizzes[2].id, 99, day(3))).toThrow();
    expect(() => answerQuiz('no-such-record', 0, day(3))).toThrow();
  });

  it('tracks calendar-day streak and daily bonus by day, not by answer count', () => {
    answerQuiz(quizzes[0].id, correct(0), day(2));
    answerQuiz(quizzes[1].id, wrong(1), day(2));
    expect(getWallet(day(2))).toMatchObject({ dayStreak: 1, dailyBonusDays: ['2027-01-02'] });
    const nextDay = answerQuiz(quizzes[2].id, correct(2), day(3));
    expect(nextDay.breakdown.daily).toBe(25);
    expect(getWallet(day(3)).dayStreak).toBe(2);
    // Skipping a day resets the streak; daily bonus still pays that day.
    const afterGap = answerQuiz(quizzes[3].id, correct(3), day(5));
    expect(afterGap.breakdown.daily).toBe(25);
    expect(getWallet(day(5))).toMatchObject({ dayStreak: 1, bestDayStreak: 2 });
  });

  it('awards combo, count and group-master badges', () => {
    const blackpink = quizzes.filter(r => r.groupId === 'blackpink').slice(0, 10);
    let badgesSeen: string[] = [];
    blackpink.forEach((record, i) => {
      badgesSeen = [...badgesSeen, ...answerQuiz(record.id, record.answerIndex!, day(2 + i)).newBadges.map(b => b.id)];
    });
    expect(badgesSeen).toEqual(expect.arrayContaining(
      ['first-correct', 'combo-5', 'group-master', 'correct-10', 'combo-10', 'daily-3']));
    expect(getWallet(day(12)).correctCount).toBe(10);
  });

  it('levels up from lifetime earnings', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, toNext: 100 });
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(399).level).toBe(2);
    expect(levelInfo(400).level).toBe(3);
    expect(levelInfo(250).progress).toBeCloseTo(0.5);
  });
});

describe('cosmetic unlocks', () => {
  it('spends, equips, persists and refuses insufficient balance', () => {
    const pricey = buyUnlock('frame-holographic', day(2));
    expect(pricey).toMatchObject({ ok: false, reason: 'insufficient', needed: 230 });
    expect(getWallet(day(2)).balance).toBe(30); // nothing deducted
    answerQuiz(quizzes[0].id, correct(0), day(2)); // 85
    const bought = buyUnlock('accessory-star-clip', day(2));
    expect(bought.ok).toBe(true);
    if (bought.ok) expect(bought.newBadges.map(b => b.id)).toContain('collector');
    expect(getWallet(day(2))).toMatchObject({ balance: 25, spent: 60 });
    expect(getWallet(day(2)).equipped.accessory).toBe('accessory-star-clip');
    // Re-buying is a no-op, never a second charge.
    expect(buyUnlock('accessory-star-clip', day(2))).toMatchObject({ ok: true, alreadyOwned: true });
    expect(getWallet(day(2)).balance).toBe(25);
    // Reload persistence + equip/unequip.
    expect(equipUnlock('accessory', null).equipped.accessory).toBeUndefined();
    expect(equipUnlock('accessory', 'accessory-star-clip').equipped.accessory).toBe('accessory-star-clip');
    expect(() => equipUnlock('frame', 'frame-gold')).toThrow();
    expect(buyUnlock('no-such-item', day(2))).toMatchObject({ ok: false, reason: 'unknown' });
    expect(unlockables.length).toBeGreaterThanOrEqual(10);
  });
});

describe('migration from existing library score', () => {
  it('credits legacy correct answers once, keeps anti-farming, loses no data', () => {
    const [a, b] = quizzes;
    data.set('meme-garden-library-score-v1', JSON.stringify({
      answered: 2, correct: 1, seen: [a.id, b.id],
      choices: { [a.id]: a.answerIndex, [b.id]: wrong(1) },
    }));
    data.set('meme-garden-daily-v1', JSON.stringify({
      lastDate: '2027-01-01', streak: 2, doneDates: ['2026-12-31', '2027-01-01'],
    }));
    const wallet = getWallet(day(2));
    expect(wallet).toMatchObject({ balance: 50, migratedLegacyCorrect: 1, correctCount: 1, dayStreak: 2 });
    expect(wallet.badgeDays['first-correct']).toBeTruthy();
    // Legacy records cannot be farmed again; new answers continue the streak.
    expect(answerQuiz(a.id, a.answerIndex!, day(2)).earned).toBe(0);
    const fresh = answerQuiz(quizzes[2].id, correct(2), day(2));
    expect(fresh.breakdown.daily).toBe(25);
    expect(getWallet(day(2)).dayStreak).toBe(3);
    // Library score itself untouched by migration (still readable).
    expect(JSON.parse(data.get('meme-garden-library-score-v1')!).answered).toBe(3);
    // Second load does not re-credit.
    expect(getWallet(day(2)).balance).toBe(50 + fresh.earned);
  });

  it('recovers from a corrupt wallet by re-migrating', () => {
    data.set('meme-garden-rewards-v1', '{nope');
    expect(getWallet(day(2)).balance).toBe(30);
  });
});

describe('quiz posts in the local store', () => {
  it('seeds 8 interactive quiz posts first, with sourced records', () => {
    const posts = getPosts();
    const quizPosts = posts.filter(p => p.quizId);
    expect(quizPosts).toHaveLength(8);
    expect(quizPosts.every(p => p.seeded && p.quiz?.sourceUrl && p.quiz.choices?.length === 4)).toBe(true);
    const feedOrder = [...posts].sort((x, y) => y.createdAt - x.createdAt);
    expect(feedOrder.slice(0, 8).every(p => p.quizId)).toBe(true);
    expect(feedOrder[0].quiz?.question).toMatch(/SQUARE ONE/);
  });

  it('creates, likes, replies to and removes own quiz posts; rejects non-quiz', () => {
    const id = addQuizPost(quizzes[5].id, 'pop', 'quiz-show-buzz');
    const post = getPosts().find(p => p.postId === id)!;
    expect(post).toMatchObject({ seeded: false, quizId: quizzes[5].id, musicTitle: 'Quiz Buzz' });
    expect(post.quiz?.question).toBe(quizzes[5].question);
    toggleLike(id); addReply(id, 'haha');
    expect(getPosts().find(p => p.postId === id)).toMatchObject({ liked: true, replies: [{ text: 'That made me smile!' }] });
    removeOwnPost(id);
    expect(getPosts().find(p => p.postId === id)).toBeUndefined();
    const fact = libraryRecords.find(r => r.type === 'fact')!;
    expect(() => addQuizPost(fact.id)).toThrow();
    expect(() => addQuizPost('no-such-card')).toThrow();
  });

  it('existing gardens gain quiz seeds without losing posts, likes or replies', () => {
    // Simulate a pre-quiz garden: only branch seeds + an own post, liked.
    getPosts();
    const state = JSON.parse(data.get('meme-garden-prototype-v1')!);
    state.posts = state.posts.filter((p: { recipe: object }) => !('quizId' in p.recipe));
    data.set('meme-garden-prototype-v1', JSON.stringify(state));
    toggleLike(state.posts[0].postId);
    addReply(state.posts[0].postId, 'haha');
    const posts = getPosts();
    expect(posts.filter(p => p.quizId)).toHaveLength(8);
    expect(posts.find(p => p.postId === state.posts[0].postId))
      .toMatchObject({ liked: true, replies: [{ text: 'That made me smile!' }] });
    expect(posts).toHaveLength(67);
  });
});
