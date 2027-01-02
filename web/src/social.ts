// TikTok wave 2 social layer: creators, seeded fictional comments,
// following and comment likes. Local-only prototype: no accounts, no free
// typing, no network. Seeded comments/creators are fictional fan content.
import { mascotPresets } from './characters';
import type { CharacterRecipe } from './characters';
import registry from '../../content/kpop-registry.v1.json';

export type Creator = {
  id: string; handle: string; name: string; bio: string;
  kind: 'mascot' | 'group' | 'you';
  artId?: string; character?: CharacterRecipe;
  baseFollowers: number;
};
const handleOf = (s: string) => '@' + s.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '');
export const YOU: Creator = {
  id: 'you', handle: '@you', name: 'You', kind: 'you',
  bio: 'Your garden, your characters, your coins 🪙', baseFollowers: 0,
};
export const creators: Creator[] = [
  YOU,
  ...mascotPresets.map((m, i) => ({
    id: m.id, handle: handleOf(m.name), name: m.title, kind: 'mascot' as const,
    bio: 'Original Meme Garden mascot ✿ posting daily joy',
    character: m.recipe, baseFollowers: 1200 + i * 733,
  })),
  ...registry.groups.map((g, i) => ({
    id: `group-${g.id}`, handle: handleOf(g.name) + 'fans', name: `${g.name} fan garden`,
    kind: 'group' as const, bio: `Fictional fan creator for ${g.name} · fan art, not official`,
    artId: registry.artworks.find(a => a.group === g.name && a.artId.endsWith('-group'))?.artId
      ?? registry.artworks.find(a => a.group === g.name)?.artId,
    baseFollowers: 8400 + i * 2917,
  })),
  ...registry.solos.map((s, i) => ({
    id: `solo-${s.id}`, handle: handleOf(s.name) + 'fans', name: `${s.name} fan garden`,
    kind: 'group' as const, bio: `Fictional fan creator for ${s.name} · fan art, not official`,
    artId: registry.artworks.find(a => a.group === s.name)?.artId,
    baseFollowers: 5200 + i * 1873,
  })),
];
export const getCreator = (id: string) => creators.find(c => c.id === id) ?? YOU;

export interface SocialPost {
  postId: string; seeded: boolean; topicId: string; artId: string;
  quiz?: { groupId: string } | null; recipe?: unknown;
  template?: { cast: Record<string, { kind: string; artId?: string }> } | null;
}
const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); };
const groupCreator = (groupId: string) => creators.find(c => c.id === `group-${groupId}` || c.id === `solo-${groupId}`);
export function creatorForPost(post: SocialPost): Creator {
  if (!post.seeded) return YOU;
  if (post.quiz) return groupCreator(post.quiz.groupId) ?? creators[1];
  const art = registry.artworks.find(a => a.artId === post.artId)
    ?? Object.values(post.template?.cast ?? {}).map(c => registry.artworks.find(a => a.artId === c.artId)).find(Boolean);
  if (art) {
    const g = registry.groups.find(x => x.name === art.group);
    const s = registry.solos.find(x => x.name === art.group);
    const found = g ? groupCreator(g.id) : s ? groupCreator(s.id) : undefined;
    if (found) return found;
  }
  const mascots = creators.filter(c => c.kind === 'mascot');
  return mascots[hash(post.postId) % mascots.length];
}

// --- Comments ---------------------------------------------------------------
export const commentChoices = [
  { id: 'love', text: 'Love this! 💖' }, { id: 'fire', text: 'This is fire 🔥' },
  { id: 'haha', text: 'Made me smile 😄' }, { id: 'wow', text: 'Wow, so good ✨' },
  { id: 'same', text: 'So relatable 🙌' }, { id: 'quiz', text: 'Quiz me again ❓' },
  { id: 'encore', text: 'Encore please 🎤' }, { id: 'garden', text: 'Garden approved ✿' },
] as const;
export type CommentChoiceId = typeof commentChoices[number]['id'];
export const commentText = (id: string) => commentChoices.find(c => c.id === id)?.text;
export type GardenComment = {
  id: string; author: Creator; text: string; likes: number; fictional: boolean; mine?: boolean;
};
const seededTexts = [
  'The energy here is unmatched ✨', 'Watched this three times already',
  'This deserves a comeback stage 🎤', 'Instant save, thank you!',
  'The garden never misses ✿', 'Okay but the timing?? perfect',
  'Sending this to my whole group chat', 'New favourite post unlocked 🔓',
  'That beat drop lives in my head now', 'Quiz streak still alive, let’s go!',
];
export function seededComments(post: SocialPost): GardenComment[] {
  const h = hash(post.postId);
  const mascots = creators.filter(c => c.kind === 'mascot');
  return Array.from({ length: 4 }, (_, i) => ({
    id: `seed-comment-${post.postId}-${i}`,
    author: mascots[(h + i * 3) % mascots.length],
    text: seededTexts[(h + i * 7) % seededTexts.length],
    likes: 3 + ((h >> (i * 4)) % 180), fictional: true,
  }));
}

// --- Persisted social state -------------------------------------------------
const KEY = 'meme-garden-social-v1';
export type SocialState = {
  following: string[];
  myComments: Record<string, string[]>; // postId -> choice ids
  likedComments: string[];
};
const empty = (): SocialState => ({ following: [], myComments: {}, likedComments: [] });
export function getSocial(): SocialState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SocialState> | null;
    if (!raw || typeof raw !== 'object') return empty();
    const myComments: Record<string, string[]> = {};
    if (raw.myComments && typeof raw.myComments === 'object')
      for (const [k, v] of Object.entries(raw.myComments))
        if (Array.isArray(v)) myComments[k] = v.filter(id => !!commentText(id)).slice(0, 50);
    return {
      following: Array.isArray(raw.following) ? [...new Set(raw.following.filter(id => creators.some(c => c.id === id && id !== 'you')))] : [],
      myComments,
      likedComments: Array.isArray(raw.likedComments) ? [...new Set(raw.likedComments.filter(x => typeof x === 'string'))].slice(0, 1000) : [],
    };
  } catch { return empty(); }
}
function save(state: SocialState) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* best effort */ } }
export function toggleFollow(creatorId: string): SocialState {
  const state = getSocial();
  if (creatorId === 'you' || !creators.some(c => c.id === creatorId)) return state;
  state.following = state.following.includes(creatorId)
    ? state.following.filter(id => id !== creatorId) : [...state.following, creatorId];
  save(state); return state;
}
export const isFollowing = (state: SocialState, creatorId: string) => state.following.includes(creatorId);
export function addMyComment(postId: string, choiceId: string): { state: SocialState; firstOnPost: boolean } {
  if (!commentText(choiceId)) throw new Error('Choose an approved comment.');
  const state = getSocial();
  const list = state.myComments[postId] ?? [];
  const firstOnPost = list.length === 0;
  state.myComments[postId] = [...list, choiceId].slice(0, 50);
  save(state); return { state, firstOnPost };
}
export function toggleCommentLike(commentId: string): SocialState {
  const state = getSocial();
  state.likedComments = state.likedComments.includes(commentId)
    ? state.likedComments.filter(id => id !== commentId) : [...state.likedComments, commentId];
  save(state); return state;
}
export function commentsFor(post: SocialPost, state: SocialState): GardenComment[] {
  const mine = (state.myComments[post.postId] ?? []).map((choiceId, i) => ({
    id: `mine-${post.postId}-${i}`, author: YOU, text: commentText(choiceId)!,
    likes: 0, fictional: false, mine: true,
  }));
  return [...seededComments(post), ...mine];
}
export const commentCount = (post: SocialPost, state: SocialState) =>
  seededComments(post).length + (state.myComments[post.postId]?.length ?? 0);
export const followerCount = (creator: Creator, state: SocialState) =>
  creator.baseFollowers + (isFollowing(state, creator.id) ? 1 : 0);
export const followSuggestions = (state: SocialState, limit = 6) =>
  creators.filter(c => c.kind !== 'you' && !isFollowing(state, c.id)).slice(0, limit);
export const formatCount = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n);
