import { describe, expect, it } from 'vitest';
import {
  clipForPost, emptyAffinity, isDoubleTap, isLongPress, rankPosts,
  recordSignal, scorePost, shouldPlayMusic, toggleSaved,
} from './feed';
import type { RankablePost } from './feed';

const post = (over: Partial<RankablePost>): RankablePost => ({
  postId: 'seed-x', topicId: 'kpop', createdAt: 0, seeded: true, liked: false, ...over,
});
const NOW = 1_800_000_000_000;

describe('For You ranking', () => {
  it('fresh feed leads with quizzes, own posts first, deterministic', () => {
    const posts = [
      post({ postId: 'seed-a', createdAt: 1 }),
      post({ postId: 'seed-quiz', createdAt: 50, quiz: { groupId: 'blackpink' } }),
      post({ postId: 'own-1', seeded: false, createdAt: NOW }),
    ];
    const ranked = rankPosts(posts, emptyAffinity(), NOW);
    expect(ranked[0].postId).toBe('own-1');
    expect(ranked[1].postId).toBe('seed-quiz');
    expect(rankPosts(posts, emptyAffinity(), NOW).map(p => p.postId))
      .toEqual(ranked.map(p => p.postId));
  });

  it('affinity from likes and quiz answers lifts topic and group', () => {
    let a = emptyAffinity();
    const gaming = post({ postId: 'seed-g', topicId: 'gaming' });
    const kpopQuiz = post({ postId: 'seed-q', quiz: { groupId: 'illit' } });
    a = recordSignal(a, gaming, 'like');
    a = recordSignal(a, gaming, 'dwell');
    a = recordSignal(a, kpopQuiz, 'quiz-correct');
    expect(scorePost(gaming, a, NOW)).toBeGreaterThan(scorePost(gaming, emptyAffinity(), NOW));
    const otherQuiz = post({ postId: 'seed-q2', quiz: { groupId: 'bts' } });
    expect(scorePost(kpopQuiz, a, NOW)).toBeGreaterThan(scorePost(otherQuiz, a, NOW));
  });

  it('never three same-topic posts in a row when alternatives exist', () => {
    const posts = [
      ...Array.from({ length: 6 }, (_, i) => post({ postId: `seed-k${i}`, createdAt: 50 - i, quiz: { groupId: `g${i}` } })),
      post({ postId: 'seed-pets', topicId: 'pets', createdAt: 1 }),
      post({ postId: 'seed-food', topicId: 'food', createdAt: 1 }),
      post({ postId: 'seed-gaming', topicId: 'gaming', createdAt: 1 }),
    ];
    const ranked = rankPosts(posts, emptyAffinity(), NOW);
    for (let i = 2; i < ranked.length; i++) {
      const three = [ranked[i - 2].topicId, ranked[i - 1].topicId, ranked[i].topicId];
      expect(new Set(three).size).toBeGreaterThan(1);
    }
    expect(ranked).toHaveLength(posts.length);
  });

  it('not-interested sinks a post and downranks its topic', () => {
    const target = post({ postId: 'seed-target', createdAt: 50, quiz: { groupId: 'bts' } });
    const others = [post({ postId: 'seed-a' }), post({ postId: 'seed-b', topicId: 'pets' })];
    const a = recordSignal(emptyAffinity(), target, 'not-interested');
    const ranked = rankPosts([target, ...others], a, NOW);
    expect(ranked[ranked.length - 1].postId).toBe('seed-target');
    expect(a.topics.kpop).toBeLessThan(0);
  });

  it('saved posts get a small lift and toggle cleanly', () => {
    const p = post({ postId: 'seed-s' });
    const a = toggleSaved(emptyAffinity(), 'seed-s');
    expect(scorePost(p, a, NOW)).toBeGreaterThan(scorePost(p, emptyAffinity(), NOW));
    expect(toggleSaved(a, 'seed-s').saved).toEqual([]);
  });
});

describe('gestures', () => {
  it('double tap needs speed and proximity', () => {
    expect(isDoubleTap({ x: 100, y: 200, at: 0 }, { x: 110, y: 205, at: 200 })).toBe(true);
    expect(isDoubleTap({ x: 100, y: 200, at: 0 }, { x: 110, y: 205, at: 900 })).toBe(false);
    expect(isDoubleTap({ x: 100, y: 200, at: 0 }, { x: 300, y: 205, at: 200 })).toBe(false);
    expect(isDoubleTap(null, { x: 0, y: 0, at: 0 })).toBe(false);
  });
  it('long press needs hold without movement', () => {
    expect(isLongPress(0, 600, 4)).toBe(true);
    expect(isLongPress(0, 300, 4)).toBe(false);
    expect(isLongPress(0, 900, 80)).toBe(false);
  });
});

describe('music autoplay', () => {
  it('attached clip wins; seeded posts get a deterministic topic sound', () => {
    expect(clipForPost(post({ music: { clipId: 'kpop-venom-heels' } })).id)
      .toBe('kpop-venom-heels');
    const a = clipForPost(post({ postId: 'seed-pets-1', topicId: 'pets' }));
    expect(a).toEqual(clipForPost(post({ postId: 'seed-pets-1', topicId: 'pets' })));
    expect(a.moods.some(m => ['cute', 'pet'].includes(m))).toBe(true);
  });
  it('muted by default; pauses for sheets, hidden tab and pause state', () => {
    const base = { soundOn: true, inFeed: true, paused: false, sheetOpen: false, documentHidden: false };
    expect(shouldPlayMusic(base)).toBe(true);
    expect(shouldPlayMusic({ ...base, soundOn: false })).toBe(false);
    expect(shouldPlayMusic({ ...base, paused: true })).toBe(false);
    expect(shouldPlayMusic({ ...base, sheetOpen: true })).toBe(false);
    expect(shouldPlayMusic({ ...base, documentHidden: true })).toBe(false);
    expect(shouldPlayMusic({ ...base, inFeed: false })).toBe(false);
  });
});
