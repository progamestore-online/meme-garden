import { describe, expect, it, beforeEach } from 'vitest';
import { addRecentSearch, buildNotifications, getDiscover, hashtagsFor, matches,
  markNotifsRead, postsWithSound, postsWithTag, saveInterests, toggleFavSound,
  toggleFollowTag, trendingTags, unreadCount } from './discover';
import { clipForPost } from './feed';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
});
const post = (over: Record<string, unknown> = {}) => ({
  postId: 'p1', topicId: 'kpop', createdAt: 1, seeded: true, liked: false, ...over,
});

describe('hashtags', () => {
  it('derives topic, group, kind and garden tags', () => {
    expect(hashtagsFor(post({ quiz: { groupId: 'blackpink' } })))
      .toEqual(['#kpop', '#blackpink', '#quiztime', '#memegarden']);
    expect(hashtagsFor(post({ topicId: 'gaming', story: {} })))
      .toEqual(['#gaming', '#story', '#memegarden']);
  });
  it('filters posts by tag and sound; trending counts', () => {
    const posts = [post(), post({ postId: 'p2', topicId: 'pets' }), post({ postId: 'p3', quiz: { groupId: 'illit' } })];
    expect(postsWithTag(posts, '#kpop')).toHaveLength(2);
    expect(postsWithSound(posts, clipForPost(posts[0]).id).length).toBeGreaterThan(0);
    expect(trendingTags(posts)[0]).toEqual({ tag: '#memegarden', count: 3 });
  });
  it('search matching folds accents and strips #', () => {
    expect(matches('rose', 'Rosé')).toBe(true);
    expect(matches('#kpop', '#kpop #memegarden')).toBe(true);
    expect(matches('zzz', 'kpop')).toBe(false);
  });
});

describe('discovery state', () => {
  it('toggles favourite sounds and followed tags, persists', () => {
    toggleFavSound('kpop-sparkle-beat'); toggleFollowTag('#kpop');
    expect(getDiscover().favSounds).toEqual(['kpop-sparkle-beat']);
    expect(getDiscover().followedTags).toEqual(['#kpop']);
    toggleFavSound('kpop-sparkle-beat');
    expect(getDiscover().favSounds).toEqual([]);
  });
  it('recent searches dedupe, cap and interests start null', () => {
    expect(getDiscover().interests).toBeNull();
    addRecentSearch('BLACKPINK'); addRecentSearch('blackpink'); addRecentSearch('quiz');
    expect(getDiscover().recentSearches).toEqual(['quiz', 'blackpink']);
    saveInterests(['kpop', 'group:BLACKPINK']);
    expect(getDiscover().interests).toEqual(['kpop', 'group:BLACKPINK']);
  });
});

describe('notifications', () => {
  const base = { today: '2027-01-02', dailyDone: false, streak: 3,
    badges: [{ id: 'first', title: 'First Bloom', icon: '✿', day: '2027-01-01' },
      { id: 'locked', title: 'Locked', icon: '🔒' }],
    balance: 120, lifetimeEarned: 260, level: 2, suggestions: [{ handle: '@nibbles' }] };
  it('builds event, daily, streak, badge, milestone and suggestion notices', () => {
    const notifs = buildNotifications(base);
    expect(notifs.map(n => n.id)).toEqual(
      ['event-live-2027-01-02', 'daily-2027-01-02', 'streak-2027-01-02-3', 'badge-first', 'coins-100', 'coins-250', 'suggest-2027-01-02']);
    expect(buildNotifications({ ...base, dailyDone: true }).some(n => n.id.startsWith('daily'))).toBe(false);
  });
  it('unread count respects read state', () => {
    const notifs = buildNotifications(base);
    expect(unreadCount(notifs, [])).toBe(notifs.length);
    const state = markNotifsRead(notifs.map(n => n.id));
    expect(unreadCount(notifs, state.readNotifs)).toBe(0);
  });
});
