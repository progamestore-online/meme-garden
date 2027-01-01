// CapCut-style post templates: versioned animated scenes with cast slots.
// Cast is substituted from the celebrity fan-art library, pet/topic art, or
// the user's own designed characters (#5). Dialogue is curated fictional
// fan-POV lines only — no free typing and no real-person quotes.
import registry from '../../content/kpop-registry.v1.json';
import { validateCharacterSnapshot } from './characters';
import type { CharacterSnapshot } from './characters';
import { getLibraryRecord } from './kpopLibrary';

export type SlotKind = 'celebrity' | 'pet' | 'own' | 'any';
export type CastSnapshot =
  | { kind: 'celebrity' | 'pet'; artId: string }
  | { kind: 'own'; character: CharacterSnapshot };
export type TemplateSlot = { id: string; role: string; kind: SlotKind; defaultArtId: string };
export type TemplateLine = { id: string; text: string };
export type TemplateStep = {
  id: string; slotId: string | null; layout: 'left' | 'right' | 'center' | 'duo' | 'chat';
  effect: string; beats: number; lines: TemplateLine[]; quizChoices?: string[];
};
export type Template = {
  id: string; version: 1; title: string; category: string; theme: string; beatMs: number;
  slots: TemplateSlot[]; steps: TemplateStep[];
};
export type TemplateRecipe = {
  version: '1'; topicId: 'kpop'; templateId: string; templateVersion: 1;
  cast: Record<string, CastSnapshot>; lines: Record<string, string>; artId: string;
};

export const petArt = [
  { id: 'cat', name: 'Cat' }, { id: 'dog', name: 'Dog' },
  { id: 'pizza', name: 'Pizza pal' }, { id: 'pancake', name: 'Pancake pal' },
  { id: 'pencil', name: 'Pencil pal' }, { id: 'book', name: 'Book pal' },
] as const;
export const celebrityArt = registry.artworks.map(a => ({ id: a.artId, name: a.depicts, group: a.group }));
const celebrityIds = new Set(celebrityArt.map(a => a.id));
const petIds = new Set<string>(petArt.map(a => a.id));

const L = (...texts: string[]): TemplateLine[] => texts.map((text, i) => ({ id: `l${i + 1}`, text }));
const S = (id: string, slotId: string | null, layout: TemplateStep['layout'], effect: string, lines: TemplateLine[], beats = 2): TemplateStep =>
  ({ id, slotId, layout, effect, beats, lines });

export const templates: Template[] = [
  {
    id: 'fan-meet', version: 1, title: 'Fan-Meet Hello', category: 'Conversation', theme: 'rose', beatMs: 650,
    slots: [
      { id: 'star', role: 'The star', kind: 'celebrity', defaultArtId: 'bp-jisoo' },
      { id: 'fan', role: 'The fan', kind: 'any', defaultArtId: 'cat' },
    ],
    steps: [
      S('s1', 'fan', 'left', '✿', L('I practised this hello all week…', 'Deep breath. Fan-meet mode: on!', 'Today I finally say hello!')),
      S('s2', 'star', 'right', '♥', L('A fictional hello, just for this fan scene!', 'Welcome to our tiny fan-meet!', 'Sparkle hello, garden style!')),
      S('s3', 'fan', 'left', '✦', L('My fan heart just did a cartwheel!', 'Best day in the garden, ever!', 'I am smiling in every timeline!')),
      S('s4', null, 'duo', '✺ ♥ ✦', L('Fan-meet complete. Core memory saved!', 'Two smiles, one tiny stage!', 'And the garden applauds!'), 3),
    ],
  },
  {
    id: 'interview', version: 1, title: 'Tiny Interview', category: 'Conversation', theme: 'sky', beatMs: 700,
    slots: [
      { id: 'guest', role: 'The guest', kind: 'celebrity', defaultArtId: 'illit-wonhee' },
      { id: 'host', role: 'The host', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'host', 'left', '🎤', L('Welcome to the tiniest interview in the garden!', 'One question, maximum sparkle. Ready?', 'Live from the flower studio!')),
      S('s2', 'host', 'left', '✿', L('What is your garden superpower?', 'Describe your perfect fan day!', 'What makes a comeback day special?')),
      S('s3', 'guest', 'right', '✦', L('In this fictional scene: turning nerves into confetti!', 'A playlist, good friends and a tiny dance!', 'The moment the first beat drops!')),
      S('s4', 'host', 'left', '♥', L('Iconic answer. The flowers agree!', 'And that is our headline!', 'Interview complete, applause please!')),
      S('s5', null, 'duo', '✺', L('Tiny interview, big fan energy!', 'Thanks for watching, garden!', 'See you at the next comeback!'), 3),
    ],
  },
  {
    id: 'group-chat', version: 1, title: 'Group Chat Chaos', category: 'Chat', theme: 'mint', beatMs: 600,
    slots: [
      { id: 'a', role: 'Chat friend 1', kind: 'any', defaultArtId: 'bm-ahyeon' },
      { id: 'b', role: 'Chat friend 2', kind: 'any', defaultArtId: 'cat' },
      { id: 'c', role: 'Chat friend 3', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'a', 'chat', '💬', L('comeback day. nobody panic', 'new teaser just dropped!!', 'who else is awake for this')),
      S('s2', 'b', 'chat', '✿', L('I am already in my fan outfit', 'playlist is READY', 'screaming in lowercase')),
      S('s3', 'c', 'chat', '♥', L('bringing snacks and lightsticks', 'I made a countdown chart', 'garden watch party at mine')),
      S('s4', 'a', 'chat', '✦', L('this fandom is so organised lol', 'see everyone at the drop!', 'best group chat ever')),
      S('s5', null, 'duo', '✺ ♥ ✦', L('Group chat: undefeated.', 'Fan friends make it better.', 'See you in the next era!'), 3),
    ],
  },
  {
    id: 'duet-stage', version: 1, title: 'Duet Stage Moment', category: 'Stage', theme: 'violet', beatMs: 550,
    slots: [
      { id: 'left', role: 'Stage left', kind: 'celebrity', defaultArtId: 'bp-lisa' },
      { id: 'right', role: 'Stage right', kind: 'any', defaultArtId: 'iu-iu' },
    ],
    steps: [
      S('s1', 'left', 'left', '✦', L('Spotlight on. Beat one…', 'Garden stage, here we go!', 'Counting in the sparkle…')),
      S('s2', 'right', 'right', '✿', L('Beat two — your turn to shine!', 'Harmony mode: imaginary but mighty!', 'The flowers are waving along!')),
      S('s3', null, 'duo', '✺', L('Together on the tiny stage!', 'Duet energy: maximum!', 'Two stars, one garden!')),
      S('s4', null, 'center', '♥ ✦ ♥', L('Encore! Encore! (fictional, of course)', 'Take a bow, garden stars!', 'That ending pose though!'), 3),
    ],
  },
  {
    id: 'quiz-battle', version: 1, title: 'Quiz Battle', category: 'Game', theme: 'lemon', beatMs: 750,
    slots: [
      { id: 'quizmaster', role: 'Quiz master', kind: 'any', defaultArtId: 'book' },
      { id: 'player', role: 'The player', kind: 'any', defaultArtId: 'illit-yunah' },
    ],
    steps: [
      S('s1', 'quizmaster', 'left', '🎤', L('Welcome to Quiz Battle, garden edition!', 'One question. Bragging rights on the line!', 'Brains ready? Lightsticks down!')),
      { ...S('s2', 'quizmaster', 'left', '?', L('Here comes the question…'), 3), quizChoices: ['quiz-group-square-one', 'quiz-group-super-real-me', 'quiz-group-babymons7er', 'quiz-lead-the-album'] },
      S('s3', 'player', 'right', '✿', L('I know this one! Fan brain activated!', 'Thinking… thinking… got it!', 'My playlist knowledge pays off!')),
      S('s4', null, 'duo', '✺ ♥', L('Quiz battle complete — check the Library for the answer!', 'Champion energy either way!', 'Rematch in the K-pop library!'), 3),
    ],
  },
  {
    id: 'photocard-pull', version: 1, title: 'Photocard Pull', category: 'Reveal', theme: 'peach', beatMs: 600,
    slots: [
      { id: 'collector', role: 'The collector', kind: 'any', defaultArtId: 'cat' },
      { id: 'pull', role: 'The dream pull', kind: 'celebrity', defaultArtId: 'bp-rose' },
    ],
    steps: [
      S('s1', 'collector', 'left', '✿', L('One pack. One dream. No pressure…', 'Manifesting my bias today!', 'The album is open, heart is racing…')),
      S('s2', 'collector', 'center', '✦', L('Wait. Is that…?', 'Slowly turning the card…', 'The sparkle is suspicious…')),
      S('s3', 'pull', 'center', '✺', L('Dream pull revealed — fictional fan art edition!', 'The garden gasps!', 'Collector luck: activated!')),
      S('s4', null, 'duo', '♥ ✦ ♥', L('Straight into the binder, front page!', 'Best pull in garden history!', 'Trading? Never. This one is mine!'), 3),
    ],
  },
  {
    id: 'comeback-countdown', version: 1, title: 'Comeback Countdown', category: 'Reveal', theme: 'berry', beatMs: 500,
    slots: [
      { id: 'star', role: 'The comeback star', kind: 'celebrity', defaultArtId: 'bm-ruka' },
      { id: 'fan', role: 'The counting fan', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'fan', 'left', '3', L('Three…', 'Countdown started!', 'Teasers everywhere…')),
      S('s2', 'fan', 'left', '2', L('Two…', 'Playlist on standby!', 'Fan outfit: ready!')),
      S('s3', 'fan', 'left', '1', L('One…!', 'Here it comes!', 'Deep breath, garden!')),
      S('s4', 'star', 'center', '✺', L('Comeback day in our fictional garden!', 'New era, same tiny stage!', 'The beat drops — fan mode on!')),
      S('s5', null, 'duo', '♥ ✦ ♥', L('Streaming party starts now!', 'Comeback complete. Replay!', 'Garden charts: number one in our hearts!'), 3),
    ],
  },
  {
    id: 'pet-chat', version: 1, title: 'Pet Reaction Chat', category: 'Chat', theme: 'mint', beatMs: 620,
    slots: [
      { id: 'pet', role: 'The pet', kind: 'pet', defaultArtId: 'cat' },
      { id: 'human', role: 'The human', kind: 'any', defaultArtId: 'illit-moka' },
    ],
    steps: [
      S('s1', 'human', 'right', '💬', L('Guess what today is… comeback day!', 'I made you a tiny fan scarf!', 'Ready for our watch party?')),
      S('s2', 'pet', 'chat', '🐾', L('mrrp. (translation: obviously yes)', 'purr mode: maximum volume', 'I sat on the playlist. It is mine now.')),
      S('s3', 'human', 'right', '♥', L('Best co-fan in the whole garden!', 'You get the front-row cushion!', 'Officially a bias-wrecker now!')),
      S('s4', null, 'duo', '✿ ♥ ✿', L('Pet-approved fandom.', 'Two fans, one sofa, zero skips.', 'Garden watch party: success!'), 3),
    ],
  },
];

export const templateCategories = [...new Set(templates.map(t => t.category))];
export function getTemplate(id: string): Template | undefined { return templates.find(t => t.id === id); }

export function castName(cast: CastSnapshot): string {
  if (cast.kind === 'own') return cast.character.recipe.name;
  return celebrityArt.find(a => a.id === cast.artId)?.name ?? petArt.find(a => a.id === cast.artId)?.name ?? cast.artId;
}
export function castArtId(cast: CastSnapshot): string {
  return cast.kind === 'own' ? 'cat' : cast.artId;
}
function slotAccepts(slot: TemplateSlot, cast: CastSnapshot): boolean {
  if (slot.kind === 'any') return true;
  if (slot.kind === 'celebrity') return cast.kind === 'celebrity' || cast.kind === 'own';
  if (slot.kind === 'pet') return cast.kind === 'pet' || cast.kind === 'own';
  return cast.kind === 'own' || cast.kind === 'celebrity' || cast.kind === 'pet';
}
function validCast(value: unknown): CastSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v).sort().join(',');
  if (keys === 'artId,kind' && v.kind === 'celebrity' && typeof v.artId === 'string' && celebrityIds.has(v.artId))
    return { kind: 'celebrity', artId: v.artId };
  if (keys === 'artId,kind' && v.kind === 'pet' && typeof v.artId === 'string' && petIds.has(v.artId))
    return { kind: 'pet', artId: v.artId };
  if (keys === 'character,kind' && v.kind === 'own') {
    const character = validateCharacterSnapshot(v.character);
    return character ? { kind: 'own', character } : null;
  }
  return null;
}
export function defaultCast(template: Template): Record<string, CastSnapshot> {
  return Object.fromEntries(template.slots.map(slot => [slot.id,
    celebrityIds.has(slot.defaultArtId)
      ? { kind: 'celebrity' as const, artId: slot.defaultArtId }
      : { kind: 'pet' as const, artId: slot.defaultArtId }]));
}
export function defaultLines(template: Template): Record<string, string> {
  return Object.fromEntries(template.steps.map(step => [step.id, step.quizChoices?.[0] ?? step.lines[0].id]));
}
export function makeTemplateRecipe(template: Template, cast: Record<string, CastSnapshot>, lines: Record<string, string>): TemplateRecipe {
  const first = template.slots.map(s => cast[s.id]).find(c => c && c.kind !== 'own');
  return {
    version: '1', topicId: 'kpop', templateId: template.id, templateVersion: 1,
    cast, lines, artId: first ? first.artId : 'cat',
  };
}
export function validateTemplateRecipe(value: unknown): { recipe: TemplateRecipe; template: Template; text: string } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== 'artId,cast,lines,templateId,templateVersion,topicId,version') return null;
  if (v.version !== '1' || v.topicId !== 'kpop' || v.templateVersion !== 1 || typeof v.templateId !== 'string') return null;
  const template = getTemplate(v.templateId);
  if (!template || !v.cast || typeof v.cast !== 'object' || Array.isArray(v.cast)
    || !v.lines || typeof v.lines !== 'object' || Array.isArray(v.lines)) return null;
  const castIn = v.cast as Record<string, unknown>;
  const linesIn = v.lines as Record<string, unknown>;
  if (Object.keys(castIn).sort().join(',') !== template.slots.map(s => s.id).sort().join(',')) return null;
  if (Object.keys(linesIn).sort().join(',') !== template.steps.map(s => s.id).sort().join(',')) return null;
  const cast: Record<string, CastSnapshot> = {};
  for (const slot of template.slots) {
    const member = validCast(castIn[slot.id]);
    if (!member || !slotAccepts(slot, member)) return null;
    cast[slot.id] = member;
  }
  const lines: Record<string, string> = {};
  for (const step of template.steps) {
    const chosen = linesIn[step.id];
    if (typeof chosen !== 'string') return null;
    if (step.quizChoices) {
      if (!step.quizChoices.includes(chosen)) return null;
      const record = getLibraryRecord(chosen);
      if (!record || (record.type !== 'quiz' && record.type !== 'trivia')) return null;
    } else if (!step.lines.some(l => l.id === chosen)) return null;
    lines[step.id] = chosen;
  }
  const recipe = makeTemplateRecipe(template, cast, lines);
  if (v.artId !== recipe.artId) return null;
  const names = template.slots.map(s => castName(cast[s.id])).join(' & ');
  return { recipe, template, text: `${template.title} — starring ${names} (fictional fan scene)` };
}
export function stepText(_template: Template, recipe: TemplateRecipe, step: TemplateStep): string {
  const chosen = recipe.lines[step.id];
  if (step.quizChoices) {
    const record = getLibraryRecord(chosen);
    return record?.question ?? step.lines[0].text;
  }
  const line = step.lines.find(l => l.id === chosen) ?? step.lines[0];
  const speaker = step.slotId ? castName(recipe.cast[step.slotId]) : '';
  return line.text.replaceAll('{name}', speaker);
}
