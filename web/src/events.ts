// Live-style events: a local simulation only. No network, no real stream,
// no other people — the schedule, chat and poll crowd are curated fiction
// generated on this device and labelled as such in the UI. Quiz rounds
// reuse the sourced library and the existing wallet, so a question can
// only ever pay out once (anti-farming is inherited from rewards.ts).
import { getLibraryRecord } from './kpopLibrary';
import type { LibraryRecord } from './kpopLibrary';

export type EventKind = 'comeback' | 'quiz' | 'story';
export type EventDef = {
  id: string; kind: EventKind; title: string; groupLabel: string;
  artId: string; mascotId: string; blurb: string;
  poll: { question: string; options: string[]; baseVotes: number[] };
  quizIds: string[];
  chat: { handle: string; text: string }[];
};
export type EventInstance = {
  instanceId: string; eventId: string; kind: EventKind; title: string;
  groupLabel: string; artId: string; mascotId: string; blurb: string;
  startsAt: number; endsAt: number; status: 'live' | 'upcoming'; demo: boolean;
};

const chat = (lines: [string, string][]) => lines.map(([handle, text]) => ({ handle, text }));

export const eventDefs: EventDef[] = [
  {
    id: 'comeback-countdown-live', kind: 'comeback', title: 'Comeback Countdown Live',
    groupLabel: 'BTS · IVE · LE SSERAFIM', artId: 'bts-group', mascotId: 'mascot-twila',
    blurb: 'Count down to a fictional comeback moment with polls, chat reactions and a sourced quiz round.',
    poll: {
      question: 'Countdown snack of choice?',
      options: ['Dumplings', 'Pancakes', 'Bubble tea', 'Jelly beans'],
      baseVotes: [128, 86, 214, 57],
    },
    quizIds: ['quiz-bts-member-count', 'quiz-lsf-perfect-night-writer', 'trivia-ive-third-single'],
    chat: chat([
      ['@gardenfan', 'Countdown crew, lightsticks up!'],
      ['@mochi_mochi', 'The fictional stage looks so sparkly'],
      ['@biaswrecker99', 'I brought snacks for the whole garden'],
      ['@photocardpete', 'Quiz round soon — I revised my facts'],
      ['@cloverclub', 'That mascot wave though'],
      ['@encoreplease', 'Encore before it even starts?'],
    ]),
  },
  {
    id: 'quiz-battle-live', kind: 'quiz', title: 'Quiz Battle Live',
    groupLabel: 'Stray Kids · aespa · KATSEYE', artId: 'skz-group', mascotId: 'mascot-nibbles',
    blurb: 'Three sourced questions, one garden champion. Correct answers earn wallet coins — once per question, ever.',
    poll: {
      question: 'Which round should open the battle?',
      options: ['Member counts', 'Lead songs', 'Album titles', 'Emoji clues'],
      baseVotes: [94, 161, 73, 119],
    },
    quizIds: ['quiz-skz-member-count', 'quiz-aes-whiplash-mini', 'trivia-kse-chaos-mean-girls'],
    chat: chat([
      ['@quizsprout', 'Brain warmed up, coins in sight'],
      ['@gardenfan', 'No pressure, just glory'],
      ['@mochi_mochi', 'I always mix up the mini albums'],
      ['@cloverclub', 'Team garden, lets go'],
      ['@biaswrecker99', 'The poll is closer than my bias ranking'],
      ['@encoreplease', 'Winner gets a fictional trophy'],
    ]),
  },
  {
    id: 'story-premiere', kind: 'story', title: 'Story Premiere',
    groupLabel: 'CORTIS · IU · CHUNG HA', artId: 'iu-iu', mascotId: 'mascot-clover',
    blurb: 'Premiere a fictional garden anecdote, vote on the ending vibe and answer the story quiz.',
    poll: {
      question: 'Best fictional premiere ending?',
      options: ['Encore', 'Plot twist', 'Group hug', 'Cat cameo'],
      baseVotes: [142, 98, 76, 231],
    },
    quizIds: ['quiz-crt-lullaby-credits', 'trivia-bts-sheeran-song', 'trivia-lsf-unforgiven-run'],
    chat: chat([
      ['@storytime_sue', 'Premiere snacks ready'],
      ['@gardenfan', 'Cat cameo or we riot (politely)'],
      ['@photocardpete', 'I read the anecdote twice already'],
      ['@mochi_mochi', 'Solo spotlight energy'],
      ['@cloverclub', 'The mascot is the real main character'],
      ['@quizsprout', 'Quiz after the story, yes please'],
    ]),
  },
];

export const getEventDef = (id: string) => eventDefs.find(d => d.id === id);
export const eventQuizRecords = (def: EventDef): LibraryRecord[] =>
  def.quizIds.map(id => getLibraryRecord(id)).filter((r): r is LibraryRecord => !!r);

const HOUR = 3_600_000;
/** Next rolling slot start at/after `from`, at least `minAheadMs` away. */
function nextSlot(now: number, periodMs: number, phaseMs: number, minAheadMs: number): number {
  let start = Math.floor((now - phaseMs) / periodMs) * periodMs + phaseMs;
  while (start < now + minAheadMs) start += periodMs;
  return start;
}
const dayStamp = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * Rolling local schedule: the comeback event is always joinable now as a
 * labelled demo (anchored to today, so its badge is once per day), and
 * the other events always have an upcoming slot with a live countdown.
 */
export function scheduleEvents(now = Date.now()): EventInstance[] {
  const [comeback, quiz, story] = eventDefs;
  const live: EventInstance = {
    instanceId: `${comeback.id}-demo-${dayStamp(now)}`, eventId: comeback.id, kind: comeback.kind,
    title: comeback.title, groupLabel: comeback.groupLabel, artId: comeback.artId,
    mascotId: comeback.mascotId, blurb: comeback.blurb,
    startsAt: now - 10 * 60_000, endsAt: now + 50 * 60_000, status: 'live', demo: true,
  };
  const mk = (def: EventDef, startsAt: number, demo = false): EventInstance => ({
    instanceId: `${def.id}-${startsAt}`, eventId: def.id, kind: def.kind, title: def.title,
    groupLabel: def.groupLabel, artId: def.artId, mascotId: def.mascotId, blurb: def.blurb,
    startsAt, endsAt: startsAt + HOUR, status: 'upcoming', demo,
  });
  return [
    live,
    mk(quiz, nextSlot(now, 3 * HOUR, 0, 15 * 60_000)),
    mk(story, nextSlot(now, 6 * HOUR, 90 * 60_000, 30 * 60_000)),
    mk(comeback, nextSlot(now, 24 * HOUR, 19 * HOUR, 2 * HOUR)),
  ].sort((a, b) => (a.status === b.status ? a.startsAt - b.startsAt : a.status === 'live' ? -1 : 1));
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'starting now';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600),
    m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}
export const eventWhenLabel = (e: EventInstance, now = Date.now()): string =>
  e.status === 'live'
    ? `Joinable now${e.demo ? ' (demo)' : ''} · ends in ${formatCountdown(e.endsAt - now)}`
    : `Starts in ${formatCountdown(e.startsAt - now)} · ${new Date(e.startsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;

/** Curated fictional chat window that rotates as the room ticks. */
export function chatWindow(def: EventDef, tick: number, size = 4) {
  return Array.from({ length: Math.min(size, def.chat.length) },
    (_, i) => def.chat[(tick + i) % def.chat.length]);
}
export const reactionChoices = ['Love this!', 'Encore!', 'Quiz time!', 'Sparkle!', 'Garden party!'];

/** Poll percentages including the fictional crowd and your one vote. */
export function pollResults(def: EventDef, yourVote: number | null): { votes: number; pct: number }[] {
  const votes = def.poll.baseVotes.map((n, i) => n + (yourVote === i ? 1 : 0));
  const total = votes.reduce((a, b) => a + b, 0) || 1;
  return votes.map(n => ({ votes: n, pct: Math.round((n / total) * 100) }));
}

// --- Local participation state ---------------------------------------------
const KEY = 'meme-garden-events-v1';
export type EventState = {
  joined: string[]; badges: string[]; reminders: string[];
  votes: Record<string, number>; reactions: Record<string, string[]>;
};
const empty = (): EventState => ({ joined: [], badges: [], reminders: [], votes: {}, reactions: {} });
const strList = (v: unknown) => Array.isArray(v)
  ? [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(-200) : [];
export function getEventState(): EventState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<EventState> | null;
    if (!raw || typeof raw !== 'object') return empty();
    const votes: Record<string, number> = {};
    if (raw.votes && typeof raw.votes === 'object')
      for (const [k, v] of Object.entries(raw.votes))
        if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 8) votes[k] = v as number;
    const reactions: Record<string, string[]> = {};
    if (raw.reactions && typeof raw.reactions === 'object')
      for (const [k, v] of Object.entries(raw.reactions))
        reactions[k] = strList(v).filter(r => reactionChoices.includes(r)).slice(-12);
    return {
      joined: strList(raw.joined), badges: strList(raw.badges),
      reminders: strList(raw.reminders), votes, reactions,
    };
  } catch { return empty(); }
}
function save(state: EventState): EventState {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* best effort */ }
  return state;
}
/** Joining a live event earns its participation badge, once per instance. */
export function joinEvent(instance: EventInstance): { state: EventState; badgeEarned: boolean } {
  const state = getEventState();
  if (instance.status !== 'live') return { state, badgeEarned: false };
  const badgeEarned = !state.badges.includes(instance.instanceId);
  if (!state.joined.includes(instance.instanceId)) state.joined = [...state.joined, instance.instanceId].slice(-200);
  if (badgeEarned) state.badges = [...state.badges, instance.instanceId].slice(-200);
  return { state: save(state), badgeEarned };
}
/** One vote per event instance; voting again does not move the crowd. */
export function votePoll(instanceId: string, option: number, optionCount: number): EventState {
  const state = getEventState();
  if (!Number.isInteger(option) || option < 0 || option >= optionCount) return state;
  if (state.votes[instanceId] === undefined) state.votes = { ...state.votes, [instanceId]: option };
  return save(state);
}
export function addReaction(instanceId: string, reaction: string): EventState {
  const state = getEventState();
  if (!reactionChoices.includes(reaction)) return state;
  const list = [...(state.reactions[instanceId] ?? []), reaction].slice(-12);
  state.reactions = { ...state.reactions, [instanceId]: list };
  return save(state);
}
export function toggleReminder(instanceId: string): EventState {
  const state = getEventState();
  state.reminders = state.reminders.includes(instanceId)
    ? state.reminders.filter(id => id !== instanceId)
    : [...state.reminders, instanceId].slice(-200);
  return save(state);
}
export const EVENT_BADGE = {
  id: 'event-guest', title: 'Live Garden Guest',
  criteria: 'Join a live-style garden event',
};
