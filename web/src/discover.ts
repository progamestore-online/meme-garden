// Wave 3 discovery + retention: hashtags, search helpers, favourite
// sounds/tags, recent searches, interest onboarding, notifications.
// Local-only; pure helpers unit-tested, persistence in localStorage.
import { clipForPost, postGroup, postKind } from './feed';
import type { RankablePost } from './feed';

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
const tagify = (s: string) => '#' + fold(s).replace(/[^a-z0-9]+/g, '');

/** Hashtags a post carries: topic, group (when known), kind, garden. */
export function hashtagsFor(post: RankablePost): string[] {
  const tags = [tagify(post.topicId === 'kpop' ? 'kpop' : post.topicId)];
  const group = postGroup(post);
  if (group) tags.push(tagify(group));
  const kind = postKind(post);
  if (kind !== 'meme') tags.push(tagify(kind === 'quiz' ? 'quiztime' : kind));
  tags.push('#memegarden');
  return [...new Set(tags)];
}
export const postsWithTag = <T extends RankablePost>(posts: T[], tag: string) =>
  posts.filter(p => hashtagsFor(p).includes(tag));
export const postsWithSound = <T extends RankablePost>(posts: T[], clipId: string) =>
  posts.filter(p => clipForPost(p).id === clipId);
/** Trending tags by post count, ties alphabetical. */
export function trendingTags(posts: RankablePost[], limit = 10): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of hashtagsFor(p)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, limit);
}
export const matches = (query: string, ...fields: (string | undefined)[]) => {
  const q = fold(query.trim().replace(/^#/, ''));
  return !q || fields.some(f => f && fold(f).includes(q));
};

// --- Persisted discovery state ---------------------------------------------
const KEY = 'meme-garden-discover-v1';
export type DiscoverState = {
  favSounds: string[]; followedTags: string[]; recentSearches: string[];
  interests: string[] | null; // null = onboarding not done yet
  readNotifs: string[];
};
const empty = (): DiscoverState =>
  ({ favSounds: [], followedTags: [], recentSearches: [], interests: null, readNotifs: [] });
const strList = (v: unknown, cap = 200) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(0, cap) : [];
export function getDiscover(): DiscoverState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<DiscoverState> | null;
    if (!raw || typeof raw !== 'object') return empty();
    return {
      favSounds: strList(raw.favSounds), followedTags: strList(raw.followedTags),
      recentSearches: strList(raw.recentSearches, 8),
      interests: Array.isArray(raw.interests) ? strList(raw.interests, 40) : null,
      readNotifs: strList(raw.readNotifs, 500),
    };
  } catch { return empty(); }
}
function save(state: DiscoverState): DiscoverState {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* best effort */ }
  return state;
}
const toggleIn = (list: string[], item: string) =>
  list.includes(item) ? list.filter(x => x !== item) : [...list, item];
export const toggleFavSound = (clipId: string) => { const s = getDiscover(); s.favSounds = toggleIn(s.favSounds, clipId); return save(s); };
export const toggleFollowTag = (tag: string) => { const s = getDiscover(); s.followedTags = toggleIn(s.followedTags, tag); return save(s); };
export const addRecentSearch = (q: string) => {
  const s = getDiscover(); const term = q.trim();
  if (term) s.recentSearches = [term, ...s.recentSearches.filter(x => fold(x) !== fold(term))].slice(0, 8);
  return save(s);
};
export const clearRecentSearches = () => { const s = getDiscover(); s.recentSearches = []; return save(s); };
export const saveInterests = (interests: string[]) => { const s = getDiscover(); s.interests = [...new Set(interests)]; return save(s); };
export const markNotifsRead = (ids: string[]) => {
  const s = getDiscover(); s.readNotifs = [...new Set([...s.readNotifs, ...ids])].slice(-500); return save(s);
};

// --- Notifications (derived, local only) ------------------------------------
export type GardenNotif = { id: string; icon: string; title: string; body: string; action: 'daily' | 'wallet' | 'profile' | 'discover' | 'events' };
export interface NotifInputs {
  today: string; dailyDone: boolean; streak: number;
  badges: { id: string; title: string; icon: string; day?: string }[];
  balance: number; lifetimeEarned: number; level: number;
  suggestions: { handle: string }[];
}
/** Deterministic inbox from current state; ids stable so read-state sticks. */
export function buildNotifications(i: NotifInputs): GardenNotif[] {
  const out: GardenNotif[] = [];
  out.push({ id: `event-live-${i.today}`, icon: '✦', title: 'Comeback Countdown Live is joinable now',
    body: 'In-app event demo: polls, fictional chat and a sourced quiz round. Earn the Live Garden Guest badge.',
    action: 'events' });
  if (!i.dailyDone) out.push({ id: `daily-${i.today}`, icon: '⭐', title: "Today's quiz is ready",
    body: 'Answer it to earn bonus coins and keep your streak alive.', action: 'daily' });
  if (i.streak >= 2) out.push({ id: `streak-${i.today}-${i.streak}`, icon: '🔥',
    title: `${i.streak} day streak`, body: i.dailyDone ? 'Streak safe for today. Nice work!' : 'Play today to keep it going.', action: 'daily' });
  for (const b of i.badges) if (b.day) out.push({ id: `badge-${b.id}`, icon: b.icon,
    title: `Badge unlocked: ${b.title}`, body: `Earned ${b.day}. See it in your wallet.`, action: 'wallet' });
  for (const milestone of [100, 250, 500, 1000, 2500])
    if (i.lifetimeEarned >= milestone) out.push({ id: `coins-${milestone}`, icon: '🪙',
      title: `${milestone} lifetime coins`, body: `Level ${i.level} · balance ${i.balance} 🪙. Spend some in the shop!`, action: 'wallet' });
  if (i.suggestions.length) out.push({ id: `suggest-${i.today}`, icon: '☺',
    title: 'Creators to follow', body: `Try ${i.suggestions.slice(0, 3).map(s => s.handle).join(', ')} and more.`, action: 'profile' });
  return out;
}
export const unreadCount = (notifs: GardenNotif[], read: string[]) =>
  notifs.filter(n => !read.includes(n.id)).length;
