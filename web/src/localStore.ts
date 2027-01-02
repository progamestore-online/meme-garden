import { content, resolvePattern, resolveRecipe } from '../../src/content.mjs';
import { getLibraryRecord, libraryCardText } from './kpopLibrary';
import type { LibraryRecord } from './kpopLibrary';
import { characterTextStyles, validateCharacterSnapshot } from './characters';
import type { CharacterSnapshot } from './characters';
import { validateTemplateRecipe } from './templates';
import type { TemplateRecipe } from './templates';
import { getMusicClip } from './music';
import { defaultStoryCast, getStory, makeStoryRecipe, storyScripts, validateStoryRecipe } from './stories';
import type { StoryRecipe } from './stories';
import type { CastSnapshot } from './templates';

type PatternRecipe = { version: string; topicId: string; patternId: string; choices: Record<string, string>; artId: string };
type BranchRecipe = { version: string; topicId: string; branchId: string; artId: string };
type LibraryRecipe = { version: string; topicId: string; libraryId: string; artId: string };
type QuizRecipe = { version: string; topicId: string; quizId: string; artId: string };
type CharacterPostRecipe = PatternRecipe & { character: CharacterSnapshot };
type Recipe = PatternRecipe | BranchRecipe | LibraryRecipe | QuizRecipe | CharacterPostRecipe | TemplateRecipe | StoryRecipe;
export const presets = ['zoom', 'slide', 'pop', 'type-on', 'party', 'spotlight', 'bounce', 'spin', 'wave', 'dance', 'float', 'wiggle', 'jump', 'sway', 'heartbeat', 'sparkle'] as const;
export type Preset = typeof presets[number];
export type Attribution = { version: 1; sourcePostId: string; creatorId: string; creatorHandle: string };
export type Duet = Attribution & { reaction: string; character: CharacterSnapshot };
type StoredPost = { postId: string; recipe: Recipe; createdAt: number; seeded: boolean; animation?: { version: 1; preset: Preset; textStyle?: string }; music?: { version: 1; clipId: string }; duet?: Duet; remixOf?: Attribution };
type State = { posts: StoredPost[]; likes: string[]; replies: Record<string, string[]> };
export type Post = StoredPost & { duet?: Duet; remixOf?: Attribution; topicId: string; artId: string; patternId?: string; branchId?: string; libraryId?: string; quizId?: string; quiz?: LibraryRecord; character?: CharacterSnapshot; template?: TemplateRecipe; story?: StoryRecipe; musicTitle?: string; text: string; liked: boolean; likeCount: number; replies: { reactionId: string; text: string }[] };
const KEY = 'meme-garden-prototype-v1';
const replyText = new Map(content.replies.map(reply => [reply.id, reply.text]));

function resolve(value: unknown): { recipe: Recipe; text: string } | null {
  const branch = resolveRecipe(value);
  if (branch) {
    const text = content.topics.find(t => t.id === branch.topicId)?.branches.find(b => b.id === branch.branchId)?.text;
    return text ? { recipe: branch, text } : null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') === 'artId,quizId,topicId,version' && v.version === content.version && v.topicId === 'kpop' && typeof v.quizId === 'string' && typeof v.artId === 'string') {
    const record = getLibraryRecord(v.quizId);
    const topic = content.topics.find(t => t.id === 'kpop');
    if (!record || (record.type !== 'quiz' && record.type !== 'trivia') || !topic?.art.includes(v.artId)) return null;
    return { recipe: { version: content.version, topicId: 'kpop', quizId: record.id, artId: v.artId }, text: libraryCardText(record) };
  }
  if (Object.keys(v).sort().join(',') === 'artId,libraryId,topicId,version' && v.version === content.version && v.topicId === 'kpop' && typeof v.libraryId === 'string' && typeof v.artId === 'string') {
    const record = getLibraryRecord(v.libraryId);
    const topic = content.topics.find(t => t.id === 'kpop');
    if (!record || !topic?.art.includes(v.artId)) return null;
    return { recipe: { version: content.version, topicId: 'kpop', libraryId: record.id, artId: v.artId }, text: libraryCardText(record) };
  }
  const template = validateTemplateRecipe(value);
  if (template) return { recipe: template.recipe, text: template.text };
  const story = validateStoryRecipe(value);
  if (story) return { recipe: story.recipe, text: story.text };
  const keys = Object.keys(v).sort().join(',');
  if ((keys !== 'artId,choices,patternId,topicId,version' && keys !== 'artId,character,choices,patternId,topicId,version') || typeof v.version !== 'string' || typeof v.topicId !== 'string' || typeof v.patternId !== 'string' || typeof v.artId !== 'string') return null;
  if (!content.topics.find(t => t.id === v.topicId)?.art.includes(v.artId)) return null;
  if (v.topicId === 'kpop' && (v.choices as Record<string, string>)?.member !== v.artId) return null;
  const character = 'character' in v ? validateCharacterSnapshot(v.character) : undefined;
  if ('character' in v && !character) return null;
  const text = resolvePattern(v.version, v.topicId, v.patternId, v.choices);
  if (!text) return null;
  // The post stores an immutable snapshot of the character recipe, so later
  // edits or deletion of the library artifact never change this post.
  return { recipe: { version: v.version, topicId: v.topicId, patternId: v.patternId, choices: { ...(v.choices as Record<string, string>) }, artId: v.artId, ...(character ? { character } : {}) }, text };
}
// Seeded interactive quiz posts: one sourced question per group, shown
// first in the feed (createdAt above branch seeds, below any own post).
// Existing gardens gain them on load via the missing-seed merge in read();
// old posts, likes and replies are untouched.
export const quizSeedIds = [
  'quiz-group-square-one', 'quiz-group-super-real-me', 'quiz-group-babymons7er',
  'quiz-collab-ptd', 'quiz-group-oddinary', 'quiz-group-ive-ive',
  'quiz-group-armageddon', 'quiz-group-sis',
];
function seeds(): State {
  const posts: StoredPost[] = content.topics.flatMap(topic => topic.branches.map((branch, i) => ({ postId: `seed-${branch.id}`, recipe: { version: content.version, topicId: topic.id, branchId: branch.id, artId: branch.artId ?? topic.art[i % topic.art.length] }, createdAt: i, seeded: true })));
  for (const id of quizSeedIds) {
    const record = getLibraryRecord(id);
    if (record) posts.push({ postId: `seed-quiz-${id}`, recipe: { version: content.version, topicId: 'kpop', quizId: record.id, artId: record.artId }, createdAt: 50, seeded: true });
  }
  for (const script of storyScripts) {
    posts.push({ postId: `seed-story-${script.id}`, recipe: makeStoryRecipe(script, defaultStoryCast(script)), createdAt: 40, seeded: true });
  }
  return { posts, likes: [], replies: {} };
}
function read(): State {
  let raw: string | null;
  try { raw = localStorage.getItem(KEY); } catch { throw new Error('Local storage is unavailable. Your garden could not be loaded.'); }
  if (raw === null) { const initial = seeds(); write(initial); return initial; }
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    const state = data as Record<string, unknown>;
    if (!Array.isArray(state.posts) || !Array.isArray(state.likes) || !state.replies || typeof state.replies !== 'object' || Array.isArray(state.replies)) throw new Error();
    const ids = new Set<string>();
    const posts: StoredPost[] = [];
    for (const item of state.posts) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const p = item as Record<string, unknown>;
      const resolved = resolve(p.recipe);
      if (typeof p.postId !== 'string' || !/^(seed-[a-z0-9-]+|[0-9a-f-]{36})$/.test(p.postId) || ids.has(p.postId) || typeof p.createdAt !== 'number' || !Number.isFinite(p.createdAt) || typeof p.seeded !== 'boolean' || !resolved) continue;
      if (p.seeded && !seeds().posts.some(seed => seed.postId === p.postId && JSON.stringify(seed.recipe) === JSON.stringify(resolved.recipe))) continue;
      const animation = p.animation && typeof p.animation === 'object' && !Array.isArray(p.animation) ? p.animation as Record<string, unknown> : null;
      const validAnimation = animation?.version === 1 && typeof animation.preset === 'string' && presets.includes(animation.preset as Preset) ? { version: 1 as const, preset: animation.preset as Preset, ...(typeof animation.textStyle === 'string' && (characterTextStyles as readonly string[]).includes(animation.textStyle) ? { textStyle: animation.textStyle } : {}) } : undefined;
      const music = p.music && typeof p.music === 'object' && !Array.isArray(p.music) ? p.music as Record<string, unknown> : null;
      const validMusic = music?.version === 1 && getMusicClip(music.clipId) ? { version: 1 as const, clipId: music.clipId as string } : undefined;
      const attr = (v: unknown): Attribution | undefined => {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
        const a = v as Record<string, unknown>;
        return a.version === 1 && typeof a.sourcePostId === 'string' && typeof a.creatorId === 'string'
          && typeof a.creatorHandle === 'string' && /^@[a-z0-9]+$/.test(a.creatorHandle)
          ? { version: 1, sourcePostId: a.sourcePostId, creatorId: a.creatorId, creatorHandle: a.creatorHandle } : undefined;
      };
      const duetAttr = attr(p.duet);
      const duetChar = p.duet && typeof p.duet === 'object' ? validateCharacterSnapshot((p.duet as Record<string, unknown>).character) : undefined;
      const duetReaction = p.duet && typeof p.duet === 'object' ? (p.duet as Record<string, unknown>).reaction : undefined;
      const validDuet = duetAttr && duetChar && typeof duetReaction === 'string' && duetReaction.length <= 80
        ? { ...duetAttr, reaction: duetReaction, character: duetChar } : undefined;
      const validRemix = attr(p.remixOf);
      ids.add(p.postId); posts.push({ postId: p.postId, recipe: resolved.recipe, createdAt: p.createdAt, seeded: p.seeded, ...(validAnimation ? { animation: validAnimation } : {}), ...(validMusic ? { music: validMusic } : {}), ...(validDuet && !p.seeded ? { duet: validDuet } : {}), ...(validRemix && !p.seeded ? { remixOf: validRemix } : {}) });
    }
    const likes = [...new Set(state.likes.filter((id): id is string => typeof id === 'string' && ids.has(id)))];
    const replies: Record<string, string[]> = {};
    for (const [id, list] of Object.entries(state.replies)) if (ids.has(id) && Array.isArray(list)) replies[id] = list.filter((r): r is string => typeof r === 'string' && replyText.has(r)).slice(0, 100);
    // Add new fictional seeds without changing existing saved records.
    for (const seed of seeds().posts) if (!ids.has(seed.postId)) posts.push(seed);
    return { posts, likes, replies };
  } catch { throw new Error('Saved garden data is invalid. Clear this site’s storage to start a new garden.'); }
}
function write(state: State) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { throw new Error('Could not save to this device. Check your browser storage settings.'); }
}
export function getPosts(): Post[] {
  const state = read();
  return state.posts.map(p => ({ ...p, ...p.recipe, ...('templateId' in p.recipe ? { template: p.recipe as TemplateRecipe } : {}), ...('storyId' in p.recipe ? { story: p.recipe as StoryRecipe } : {}), ...('quizId' in p.recipe ? { quiz: getLibraryRecord((p.recipe as QuizRecipe).quizId) } : {}), text: resolve(p.recipe)!.text, ...(p.music ? { musicTitle: getMusicClip(p.music.clipId)?.title } : {}), liked: state.likes.includes(p.postId), likeCount: Number(state.likes.includes(p.postId)), replies: (state.replies[p.postId] ?? []).map(id => ({ reactionId: id, text: replyText.get(id)! })) }));
}
const musicField = (clipId?: string | null) => clipId && getMusicClip(clipId) ? { music: { version: 1 as const, clipId } } : {};
export function addPost(recipe: PatternRecipe & { character?: CharacterSnapshot }, preset: Preset = 'zoom', musicClipId?: string | null, textStyle?: string | null): string {
  if (!presets.includes(preset)) throw new Error('Choose an approved animation.');
  const resolved = resolve(recipe);
  if (!resolved || !('patternId' in resolved.recipe)) throw new Error('Choose an approved sentence and illustration.');
  const state = read();
  const postId = crypto.randomUUID();
  state.posts.push({ postId, recipe: resolved.recipe, createdAt: Date.now(), seeded: false, animation: { version: 1, preset, ...(textStyle && (characterTextStyles as readonly string[]).includes(textStyle) ? { textStyle } : {}) }, ...musicField(musicClipId) });
  write(state);
  return postId;
}
export function addLibraryPost(libraryId: string, preset: Preset = 'pop', musicClipId?: string | null, textStyle?: string | null): string {
  if (!presets.includes(preset)) throw new Error('Choose an approved animation.');
  const record = getLibraryRecord(libraryId);
  if (!record) throw new Error('Choose an approved library card.');
  const recipe: LibraryRecipe = { version: content.version, topicId: 'kpop', libraryId: record.id, artId: record.artId };
  if (!resolve(recipe)) throw new Error('Choose an approved library card.');
  const state = read();
  const postId = crypto.randomUUID();
  state.posts.push({ postId, recipe, createdAt: Date.now(), seeded: false, animation: { version: 1, preset, ...(textStyle && (characterTextStyles as readonly string[]).includes(textStyle) ? { textStyle } : {}) }, ...musicField(musicClipId) });
  write(state);
  return postId;
}
export function addQuizPost(libraryId: string, preset: Preset = 'pop', musicClipId?: string | null, textStyle?: string | null): string {
  if (!presets.includes(preset)) throw new Error('Choose an approved animation.');
  const record = getLibraryRecord(libraryId);
  if (!record || (record.type !== 'quiz' && record.type !== 'trivia')) throw new Error('Choose an approved quiz question.');
  const recipe: QuizRecipe = { version: content.version, topicId: 'kpop', quizId: record.id, artId: record.artId };
  if (!resolve(recipe)) throw new Error('Choose an approved quiz question.');
  const state = read();
  const postId = crypto.randomUUID();
  state.posts.push({ postId, recipe, createdAt: Date.now(), seeded: false, animation: { version: 1, preset, ...(textStyle && (characterTextStyles as readonly string[]).includes(textStyle) ? { textStyle } : {}) }, ...musicField(musicClipId) });
  write(state);
  return postId;
}
export function addTemplatePost(recipe: TemplateRecipe, preset: Preset = 'pop', musicClipId?: string | null, textStyle?: string | null, remixOf?: Attribution | null): string {
  if (!presets.includes(preset)) throw new Error('Choose an approved animation.');
  const resolved = validateTemplateRecipe(recipe);
  if (!resolved) throw new Error('Choose an approved template, cast and lines.');
  const state = read();
  const postId = crypto.randomUUID();
  // Immutable snapshot: cast (incl. own-character recipes) and lines are
  // deep-copied by validation, so later edits/deletes never change the post.
  state.posts.push({ postId, recipe: resolved.recipe, createdAt: Date.now(), seeded: false, animation: { version: 1, preset, ...(textStyle && (characterTextStyles as readonly string[]).includes(textStyle) ? { textStyle } : {}) }, ...musicField(musicClipId), ...(remixOf ? { remixOf } : {}) });
  write(state);
  return postId;
}
export function toggleLike(postId: string): void {
  const state = read();
  if (!state.posts.some(p => p.postId === postId)) throw new Error('This meme is unavailable.');
  state.likes = state.likes.includes(postId) ? state.likes.filter(id => id !== postId) : [...state.likes, postId];
  write(state);
}
export function addReply(postId: string, reactionId: string): void {
  const state = read();
  if (!state.posts.some(p => p.postId === postId) || !replyText.has(reactionId)) throw new Error('Choose an approved reply.');
  const replies = state.replies[postId] ?? [];
  if (replies.length >= 100) throw new Error('This meme has reached its reply limit.');
  state.replies[postId] = [...replies, reactionId]; write(state);
}
export function removeOwnPost(postId: string): void {
  const state = read();
  if (!state.posts.some(p => p.postId === postId && !p.seeded)) throw new Error('This meme cannot be removed.');
  state.posts = state.posts.filter(p => p.postId !== postId); state.likes = state.likes.filter(id => id !== postId); delete state.replies[postId]; write(state);
}

/** Duet: your character reacts side-by-side to a source post. The source
 * recipe/music are snapshotted, attribution is immutable. */
export function addDuetPost(sourcePostId: string, character: CharacterSnapshot, reaction: string, attribution: Attribution): string {
  const state = read();
  const source = state.posts.find(p => p.postId === sourcePostId);
  const validChar = validateCharacterSnapshot(character);
  if (!source || !validChar || !reaction || reaction.length > 80) throw new Error('Choose a post, character and reaction to duet.');
  const postId = crypto.randomUUID();
  state.posts.push({
    postId, recipe: source.recipe, createdAt: Date.now(), seeded: false,
    ...(source.animation ? { animation: source.animation } : {}),
    ...(source.music ? { music: source.music } : {}),
    duet: { ...attribution, sourcePostId, reaction, character: validChar },
  });
  write(state);
  return postId;
}

export function addStoryPost(storyId: string, cast: Record<string, CastSnapshot>, musicClipId?: string | null): string {
  const script = getStory(storyId);
  if (!script) throw new Error('Choose an approved story.');
  const recipe = makeStoryRecipe(script, cast);
  if (!validateStoryRecipe(recipe)) throw new Error('Choose approved casting for every role.');
  const state = read();
  const postId = crypto.randomUUID();
  state.posts.push({ postId, recipe, createdAt: Date.now(), seeded: false, animation: { version: 1, preset: 'pop' }, ...musicField(musicClipId) });
  write(state);
  return postId;
}
