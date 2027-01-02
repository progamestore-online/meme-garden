// TikTok wave 1: local For You ranking, affinity learning, gesture and
// music-autoplay decisions. Pure + deterministic so it is unit-testable;
// persistence is localStorage only, no accounts or network.
import { musicCatalogue } from './music';
import type { MusicClip } from './music';

export type PostKind = 'quiz' | 'template' | 'meme' | 'story';
export interface RankablePost {
  postId: string;
  topicId: string;
  createdAt: number;
  seeded: boolean;
  liked: boolean;
  quiz?: { groupId: string } | null;
  template?: unknown;
  story?: unknown;
  music?: { clipId: string } | null;
  recipe?: unknown;
}
export const postKind = (p: RankablePost): PostKind =>
  p.quiz ? 'quiz' : p.story ? 'story' : p.template ? 'template' : 'meme';
export const postGroup = (p: RankablePost): string | null =>
  p.quiz?.groupId ?? (p.recipe as { choices?: Record<string, string> } | undefined)?.choices?.group ?? null;

export interface Affinity {
  topics: Record<string, number>;
  groups: Record<string, number>;
  kinds: Record<string, number>;
  notInterested: string[];
  saved: string[];
}
export const emptyAffinity = (): Affinity =>
  ({ topics: {}, groups: {}, kinds: {}, notInterested: [], saved: [] });

const KEY = 'meme-garden-foryou-v1';
const numRecord = (v: unknown): Record<string, number> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v as Record<string, unknown>))
    if (typeof n === 'number' && Number.isFinite(n)) out[k] = Math.max(-50, Math.min(50, n));
  return out;
};
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(0, 500) : [];
export function getAffinity(): Affinity {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return emptyAffinity();
    return {
      topics: numRecord(raw.topics), groups: numRecord(raw.groups),
      kinds: numRecord(raw.kinds),
      notInterested: strList(raw.notInterested), saved: strList(raw.saved),
    };
  } catch { return emptyAffinity(); }
}
export function saveAffinity(a: Affinity): void {
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* best effort */ }
}
export function resetAffinity(): Affinity {
  const fresh = emptyAffinity();
  saveAffinity(fresh);
  return fresh;
}

export type Signal = 'like' | 'unlike' | 'quiz-correct' | 'quiz-wrong' | 'dwell' | 'skip' | 'not-interested';
const SIGNAL_WEIGHT: Record<Signal, number> = {
  like: 6, unlike: -6, 'quiz-correct': 5, 'quiz-wrong': 1.5,
  dwell: 2, skip: -1, 'not-interested': -12,
};
const bump = (rec: Record<string, number>, key: string | null, by: number) => {
  if (key) rec[key] = Math.max(-50, Math.min(50, (rec[key] ?? 0) + by));
};
/** Learn from one interaction. Returns a new Affinity (input untouched). */
export function recordSignal(a: Affinity, post: RankablePost, signal: Signal): Affinity {
  const next: Affinity = {
    topics: { ...a.topics }, groups: { ...a.groups }, kinds: { ...a.kinds },
    notInterested: [...a.notInterested], saved: [...a.saved],
  };
  const w = SIGNAL_WEIGHT[signal];
  bump(next.topics, post.topicId, w);
  bump(next.groups, postGroup(post), w);
  bump(next.kinds, postKind(post), w * 0.7);
  if (signal === 'not-interested' && !next.notInterested.includes(post.postId))
    next.notInterested.push(post.postId);
  return next;
}
export function toggleSaved(a: Affinity, postId: string): Affinity {
  const saved = a.saved.includes(postId)
    ? a.saved.filter(id => id !== postId) : [...a.saved, postId];
  return { ...a, saved };
}

/** Base score before diversity. Own posts and quizzes lead a fresh feed;
 * affinity (likes / quiz / dwell) moves topics, groups and kinds up. */
export function scorePost(p: RankablePost, a: Affinity, now = Date.now()): number {
  let score = 0;
  if (!p.seeded) score += 60;
  if (p.quiz) score += 30;
  if (p.liked) score += 4;
  if (a.saved.includes(p.postId)) score += 3;
  // Gentle recency: seeded posts keep their authored order band, own posts
  // decay slowly so yesterday's meme does not pin the feed forever.
  const ageDays = Math.max(0, (now - p.createdAt) / 86_400_000);
  score += p.seeded ? Math.min(10, p.createdAt / 10) : Math.max(0, 14 - ageDays * 2);
  score += (a.topics[p.topicId] ?? 0) * 2;
  const group = postGroup(p);
  if (group) score += (a.groups[group] ?? 0) * 2.5;
  score += (a.kinds[postKind(p)] ?? 0) * 1.5;
  if (a.notInterested.includes(p.postId)) score -= 500;
  return score;
}

/** For You order: greedy by score with a diversity penalty so the feed
 * never shows three same-topic (or same-kind) posts in a row when an
 * alternative exists. Deterministic: ties break by createdAt, then authored order. */
export function rankPosts<T extends RankablePost>(posts: T[], a: Affinity, now = Date.now()): T[] {
  const pool = posts.map((p, order) => ({ p, order, score: scorePost(p, a, now) }));
  const out: T[] = [];
  while (pool.length) {
    let best = 0;
    let bestAdjusted = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const { p, score } = pool[i];
      let adjusted = score;
      const prev = out[out.length - 1];
      const prev2 = out[out.length - 2];
      if (prev && prev.topicId === p.topicId) adjusted -= 18;
      if (prev && prev2 && prev.topicId === p.topicId && prev2.topicId === p.topicId) adjusted -= 60;
      if (prev && postKind(prev) === postKind(p)) adjusted -= 6;
      const group = postGroup(p);
      if (prev && group && postGroup(prev) === group) adjusted -= 14;
      const incumbent = pool[best];
      const better = adjusted > bestAdjusted
        || (adjusted === bestAdjusted && (p.createdAt > incumbent.p.createdAt
          || (p.createdAt === incumbent.p.createdAt && pool[i].order < incumbent.order)));
      if (better) { best = i; bestAdjusted = adjusted; }
    }
    out.push(pool.splice(best, 1)[0].p);
  }
  return out;
}

// --- Gestures -------------------------------------------------------------
export interface TapPoint { x: number; y: number; at: number }
export const DOUBLE_TAP_MS = 320;
export const DOUBLE_TAP_PX = 48;
export const LONG_PRESS_MS = 550;
export const isDoubleTap = (prev: TapPoint | null, next: TapPoint): boolean =>
  !!prev && next.at - prev.at <= DOUBLE_TAP_MS
  && Math.hypot(next.x - prev.x, next.y - prev.y) <= DOUBLE_TAP_PX;
export const isLongPress = (downAt: number, upAt: number, movedPx: number): boolean =>
  upAt - downAt >= LONG_PRESS_MS && movedPx <= 12;

// --- Music autoplay -------------------------------------------------------
/** Every post has a sound: its attached clip, or a deterministic PGS
 * catalogue pick by topic so seeded posts autoplay like TikTok posts. */
const TOPIC_MOODS: Record<string, string[]> = {
  kpop: ['k-pop', 'dance'], pets: ['cute', 'pet'], food: ['cute', 'happy'],
  school: ['upbeat'], gaming: ['edm', 'aggressive'], sports: ['epic', 'festival'],
  travel: ['chill', 'city-pop'], space: ['dreamy', 'synthwave'],
  ocean: ['chill', 'lofi'], work: ['lofi', 'funky'],
};
function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function clipForPost(p: RankablePost): MusicClip {
  const attached = p.music ? musicCatalogue.find(c => c.id === p.music!.clipId) : undefined;
  if (attached) return attached;
  const moods = TOPIC_MOODS[p.topicId] ?? ['k-pop'];
  const pool = musicCatalogue.filter(c => c.moods.some(m => moods.includes(m)));
  const list = pool.length ? pool : musicCatalogue;
  return list[hash(p.postId) % list.length];
}
export interface MusicState {
  soundOn: boolean; inFeed: boolean; paused: boolean;
  sheetOpen: boolean; documentHidden: boolean;
}
/** Mute-by-default: nothing plays until the user enables sound once. */
export const shouldPlayMusic = (s: MusicState): boolean =>
  s.soundOn && s.inFeed && !s.paused && !s.sheetOpen && !s.documentHidden;
