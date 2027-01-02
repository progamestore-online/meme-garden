// Excitement layer: synth sound stingers (mute-gated), daily challenge and
// streaks. All local-only; audio only after the user enables sound.
import { templates } from './templates';
import { libraryRecords } from './kpopLibrary';

const SOUND_KEY = 'meme-garden-sound-v1';
export const soundEnabled = () => {
  try { return localStorage.getItem(SOUND_KEY) === 'on'; } catch { return false; }
};
export function setSoundEnabled(on: boolean) {
  try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* best effort */ }
}

export type Stinger = 'pop' | 'sparkle' | 'correct' | 'drumroll';
const STINGERS: Record<Stinger, number[]> = {
  pop: [72, 79],
  sparkle: [84, 88, 91, 96],
  correct: [72, 76, 79, 84],
  drumroll: [57, 57, 57, 57, 57, 57, 69, 76],
};
let ctx: AudioContext | null = null;
export function playStinger(kind: Stinger): boolean {
  if (!soundEnabled()) return false;
  const AudioCtor = typeof AudioContext !== 'undefined' ? AudioContext
    : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return false;
  try {
    ctx ??= new AudioCtor();
    if (ctx.state === 'suspended') void ctx.resume();
    const notes = STINGERS[kind];
    const step = kind === 'drumroll' ? 0.07 : 0.09;
    notes.forEach((midi, i) => {
      const osc = ctx!.createOscillator(); const gain = ctx!.createGain();
      const start = ctx!.currentTime + i * step;
      osc.type = kind === 'drumroll' && i < 6 ? 'sine' : 'triangle';
      osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start); osc.stop(start + 0.26);
    });
    return true;
  } catch { return false; }
}

// --- Daily challenge: deterministic by local date, streak kept locally. ---
const DAILY_KEY = 'meme-garden-daily-v1';
export const dayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function seedFrom(text: string): number {
  let hash = 2166136261;
  for (const ch of text) { hash ^= ch.codePointAt(0)!; hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}
export function dailyChallenge(date = new Date()) {
  const seed = seedFrom(dayKey(date));
  const quizzes = libraryRecords.filter(r => r.type === 'quiz' || r.type === 'trivia');
  return {
    date: dayKey(date),
    template: templates[seed % templates.length],
    quiz: quizzes[seed % quizzes.length],
  };
}
type DailyState = { lastDate: string; streak: number; doneDates: string[] };
export function getDailyState(): DailyState {
  try {
    const parsed = JSON.parse(localStorage.getItem(DAILY_KEY) ?? 'null') as Partial<DailyState> | null;
    return {
      lastDate: typeof parsed?.lastDate === 'string' ? parsed.lastDate : '',
      streak: typeof parsed?.streak === 'number' ? parsed.streak : 0,
      doneDates: Array.isArray(parsed?.doneDates) ? parsed.doneDates.filter(d => typeof d === 'string') : [],
    };
  } catch { return { lastDate: '', streak: 0, doneDates: [] }; }
}
export function markDailyDone(date = new Date()): DailyState {
  const state = getDailyState();
  const today = dayKey(date);
  if (state.doneDates.includes(today)) return state;
  const yesterday = dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  const streak = state.lastDate === yesterday ? state.streak + 1 : 1;
  const next = { lastDate: today, streak, doneDates: [...state.doneDates, today].slice(-60) };
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(next)); } catch { /* best effort */ }
  return next;
}
export const dailyDoneToday = (date = new Date()) => getDailyState().doneDates.includes(dayKey(date));
