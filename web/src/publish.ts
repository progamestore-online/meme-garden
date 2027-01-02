// Publish-ready export for the future shared Community feed (issue #6).
// Game-side only: build and validate the curated recipe a platform
// publish call would send, show an honest eligibility checklist, and let
// the player copy/download the recipe JSON. Shared publishing itself is
// NOT enabled — platform auth and moderation are still pending — so this
// module performs no network write and never fakes a live shared feed.
import { content, resolvePattern } from '../../src/content.mjs';
import { presets } from './localStore';
import type { Post } from './localStore';

/** The exact curated recipe Community publishing will accept. */
export type PublishRecipe = {
  version: 1;
  topicId: string;
  patternId: string;
  slots: Record<string, string>;
  artId: string;
  animationId: string;
  characterId: string | null;
};

export type ChecklistItem = { id: string; label: string; ok: boolean; detail: string };
export type PublishCheck = {
  recipe: PublishRecipe | null;
  checklist: ChecklistItem[];
  /** Recipe itself is valid and portable (platform gate aside). */
  eligible: boolean;
  /** Always false until platform auth/moderation ship. */
  sharedPublishingEnabled: false;
};

const RECIPE_KEYS = 'animationId,artId,characterId,patternId,slots,topicId,version';
const topicOf = (id: unknown) =>
  typeof id === 'string' ? content.topics.find(t => t.id === id) : undefined;

/** Validate an untrusted recipe object against the curated catalogue. */
export function validatePublishRecipe(value: unknown): { ok: boolean; errors: string[]; recipe: PublishRecipe | null } {
  const errors: string[] = [];
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return { ok: false, errors: ['Recipe must be an object.'], recipe: null };
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== RECIPE_KEYS)
    errors.push('Recipe must contain exactly version, topicId, patternId, slots, artId, animationId and characterId.');
  if (v.version !== 1) errors.push('Recipe version must be 1.');
  const topic = topicOf(v.topicId);
  if (!topic) errors.push('Unknown topicId.');
  const slots = v.slots && typeof v.slots === 'object' && !Array.isArray(v.slots)
    && Object.values(v.slots).every(s => typeof s === 'string')
    ? v.slots as Record<string, string> : null;
  if (!slots) errors.push('Slots must be curated choice ids.');
  if (topic && slots && typeof v.patternId === 'string'
    && !resolvePattern(content.version, topic.id, v.patternId, slots))
    errors.push('Pattern and slots do not resolve to a curated sentence.');
  if (topic && (typeof v.artId !== 'string' || !topic.art.includes(v.artId)))
    errors.push('Art is not approved for this topic.');
  if (topic?.id === 'kpop' && slots && slots.member !== v.artId)
    errors.push('K-pop art must match the chosen member.');
  if (typeof v.animationId !== 'string' || !(presets as readonly string[]).includes(v.animationId))
    errors.push('Unknown animationId.');
  if (v.characterId !== null
    && (typeof v.characterId !== 'string' || !/^[a-z0-9][a-z0-9-]{2,80}$/i.test(v.characterId)))
    errors.push('CharacterId must be null or a character artifact id.');
  if (errors.length) return { ok: false, errors, recipe: null };
  return {
    ok: true, errors,
    recipe: {
      version: 1, topicId: v.topicId as string, patternId: v.patternId as string,
      slots: { ...slots! }, artId: v.artId as string,
      animationId: v.animationId as string, characterId: v.characterId as string | null,
    },
  };
}

/** Build the Community recipe for one of your own posts, if it has one. */
export function buildPublishRecipe(post: Post): PublishRecipe | null {
  if (post.seeded || !post.patternId) return null;
  const recipe = (post as { recipe?: { choices?: Record<string, string> } }).recipe;
  if (!recipe?.choices) return null;
  return {
    version: 1, topicId: post.topicId, patternId: post.patternId,
    slots: { ...recipe.choices }, artId: post.artId,
    animationId: post.animation?.preset ?? 'zoom',
    characterId: post.character?.artifactId ?? null,
  };
}

const kindOf = (post: Post) => post.template ? 'Template scene'
  : post.story ? 'Story' : post.quiz ? 'Quiz post' : post.libraryId ? 'Library card'
  : post.duet ? 'Duet' : 'Curated meme';

/** Honest eligibility checklist shown before any (future) publish. */
export function publishCheck(post: Post): PublishCheck {
  const recipe = buildPublishRecipe(post);
  const validation = recipe ? validatePublishRecipe(recipe) : null;
  const ownCharacter = !!post.character && !post.character.artifactId.startsWith('mascot-');
  const checklist: ChecklistItem[] = [
    {
      id: 'own', label: 'Your own post', ok: !post.seeded,
      detail: post.seeded ? 'Seeded garden posts cannot be published as yours.' : 'Made on this device by you.',
    },
    {
      id: 'pattern', label: 'Curated recipe (Community v1)', ok: !!recipe,
      detail: recipe
        ? 'Topic, pattern and slots are all curated choices — no free text.'
        : `${kindOf(post)} posts are not in the Community recipe v1 yet; curated meme posts are.`,
    },
    {
      id: 'valid', label: 'Recipe validates', ok: !!validation?.ok,
      detail: validation?.ok
        ? 'Sentence, art and animation all resolve against the catalogue.'
        : validation?.errors[0] ?? 'No recipe to validate yet.',
    },
    {
      id: 'character', label: 'Character is portable', ok: !ownCharacter,
      detail: ownCharacter
        ? 'Your designed character lives only on this device; Community cannot render it yet.'
        : post.character ? 'Garden mascot — known to the platform catalogue.' : 'No character attached.',
    },
    {
      id: 'platform', label: 'Shared publishing enabled', ok: false,
      detail: 'Not yet — platform auth and moderation are pending. Nothing is uploaded.',
    },
  ];
  return {
    recipe: validation?.ok ? validation.recipe : recipe,
    checklist,
    eligible: checklist.filter(i => i.id !== 'platform').every(i => i.ok),
    sharedPublishingEnabled: false,
  };
}

export const publishRecipeJson = (recipe: PublishRecipe): string =>
  JSON.stringify(recipe, null, 2);
