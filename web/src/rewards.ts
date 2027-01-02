// Local-only quiz rewards: coins, levels, badges and cosmetic unlocks.
// No real money, accounts or network. Everything lives in localStorage on
// this device, keyed separately from posts/library score so existing data
// is never rewritten by the rewards layer (migration only reads it).
//
// Economy (documented in the wallet UI too):
//   welcome grant            30 coins, once, on first wallet creation
//   legacy library correct   20 coins each, once, at migration (base only)
//   correct answer           20 base + 10 first-try bonus
//   combo bonus              +2 per consecutive correct beyond the first,
//                            capped at +10 (combo = answer streak)
//   daily bonus              +25 for the first correct answer each
//                            calendar day, once per day
//   wrong answer             0, resets the combo
// Anti-farming: a library record can be answered (and rewarded) once ever,
// across the feed, Library and composer; the daily bonus is once per
// calendar day; the calendar streak advances once per calendar day.
import { getLibraryRecord, getLibraryScore, isCorrect, recordLibraryAnswer } from './kpopLibrary';

export const REWARDS_KEY = 'meme-garden-rewards-v1';
export const WELCOME_COINS = 30;
export const BASE_REWARD = 20;
export const FIRST_TRY_BONUS = 10;
export const DAILY_BONUS = 25;
export const COMMENT_REWARD = 5;
export const COMMENT_REWARDS_PER_DAY = 3;
export const comboBonus = (combo: number) => Math.min(10, Math.max(0, (combo - 1) * 2));

export const dayKeyOf = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const yesterdayOf = (date: Date) => dayKeyOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));

export type UnlockKind = 'frame' | 'aura' | 'accessory' | 'mascot' | 'template-badge';
export type Unlockable = {
  id: string; kind: UnlockKind; title: string; cost: number; blurb: string;
  /** Designer dimension value this unlocks, when it maps to one. */
  dimension?: 'frame' | 'aura' | 'accessory'; value?: string;
};
export const unlockables: Unlockable[] = [
  { id: 'accessory-star-clip', kind: 'accessory', title: 'Star Clip accessory', cost: 60, blurb: 'Designer accessory', dimension: 'accessory', value: 'star-clip' },
  { id: 'frame-polaroid', kind: 'frame', title: 'Polaroid frame', cost: 90, blurb: 'Designer card frame', dimension: 'frame', value: 'polaroid' },
  { id: 'template-badge-star', kind: 'template-badge', title: 'Star template badge', cost: 90, blurb: 'Badge on template cards & posts' },
  { id: 'accessory-crown', kind: 'accessory', title: 'Crown accessory', cost: 110, blurb: 'Designer accessory', dimension: 'accessory', value: 'crown' },
  { id: 'frame-gold', kind: 'frame', title: 'Gold frame', cost: 120, blurb: 'Designer card frame', dimension: 'frame', value: 'gold' },
  { id: 'mascot-pastel', kind: 'mascot', title: 'Pastel mascots', cost: 140, blurb: 'Mascot colour variant' },
  { id: 'aura-hearts', kind: 'aura', title: 'Hearts aura', cost: 150, blurb: 'Designer aura', dimension: 'aura', value: 'hearts' },
  { id: 'mascot-rainbow', kind: 'mascot', title: 'Rainbow mascots', cost: 180, blurb: 'Mascot colour variant' },
  { id: 'aura-confetti', kind: 'aura', title: 'Confetti aura', cost: 210, blurb: 'Designer aura', dimension: 'aura', value: 'confetti' },
  { id: 'aura-stars', kind: 'aura', title: 'Stars aura', cost: 230, blurb: 'Designer aura', dimension: 'aura', value: 'stars' },
  { id: 'template-badge-crown', kind: 'template-badge', title: 'Crown template badge', cost: 240, blurb: 'Badge on template cards & posts' },
  { id: 'frame-holographic', kind: 'frame', title: 'Holographic frame', cost: 260, blurb: 'Designer card frame', dimension: 'frame', value: 'holographic' },
];
export const getUnlockable = (id: string) => unlockables.find(u => u.id === id);
/** The unlockable gating a designer dimension value, if any. */
export const unlockForOption = (dimension: string, value: string) =>
  unlockables.find(u => u.dimension === dimension && u.value === value);

export type Badge = { id: string; title: string; icon: string; criteria: string };
export const badges: Badge[] = [
  { id: 'first-correct', title: 'First Bloom', icon: '🌱', criteria: 'Answer 1 quiz correctly' },
  { id: 'correct-10', title: 'Quiz Sprout', icon: '✿', criteria: 'Answer 10 quizzes correctly' },
  { id: 'correct-25', title: 'Quiz Gardener', icon: '🌷', criteria: 'Answer 25 quizzes correctly' },
  { id: 'correct-50', title: 'Quiz Royalty', icon: '👑', criteria: 'Answer 50 quizzes correctly' },
  { id: 'combo-5', title: 'On Fire', icon: '🔥', criteria: '5 correct answers in a row' },
  { id: 'combo-10', title: 'Unstoppable', icon: '⚡', criteria: '10 correct answers in a row' },
  { id: 'group-master', title: 'Group Master', icon: '💎', criteria: '5 correct answers for one group' },
  { id: 'daily-3', title: 'Daily Devotee', icon: '⭐', criteria: 'Play quizzes 3 calendar days in a row' },
  { id: 'collector', title: 'Collector', icon: '🛍️', criteria: 'Unlock your first cosmetic' },
  { id: 'collector-3', title: 'Style Icon', icon: '✨', criteria: 'Unlock 3 cosmetics' },
  { id: 'event-guest', title: 'Live Garden Guest', icon: '✦', criteria: 'Join a live-style garden event' },
];

export type AnsweredRecord = { choice: number; correct: boolean; day: string; earned: number };
export type Wallet = {
  version: 1;
  balance: number; lifetimeEarned: number; spent: number;
  answered: Record<string, AnsweredRecord>;
  correctCount: number; groupCorrect: Record<string, number>;
  combo: number; bestCombo: number;
  dayStreak: number; bestDayStreak: number; lastPlayDay: string;
  dailyBonusDays: string[];
  badgeDays: Record<string, string>;
  unlocks: string[]; equipped: Partial<Record<UnlockKind, string>>;
  migratedLegacyCorrect: number;
  commentRewardPosts: string[]; commentRewardDays: string[];
};

export function levelInfo(lifetimeEarned: number) {
  // Level thresholds grow quadratically: L2 at 100, L3 at 400, L4 at 900…
  const level = Math.floor(Math.sqrt(Math.max(0, lifetimeEarned) / 100)) + 1;
  const floor = (level - 1) ** 2 * 100;
  const next = level ** 2 * 100;
  return { level, floor, next, progress: Math.min(1, (lifetimeEarned - floor) / (next - floor)), toNext: next - lifetimeEarned };
}

function earnedBadgeIds(w: Wallet): string[] {
  const ids: string[] = [];
  if (w.correctCount >= 1) ids.push('first-correct');
  if (w.correctCount >= 10) ids.push('correct-10');
  if (w.correctCount >= 25) ids.push('correct-25');
  if (w.correctCount >= 50) ids.push('correct-50');
  if (w.bestCombo >= 5) ids.push('combo-5');
  if (w.bestCombo >= 10) ids.push('combo-10');
  if (Object.values(w.groupCorrect).some(n => n >= 5)) ids.push('group-master');
  if (w.bestDayStreak >= 3) ids.push('daily-3');
  if (w.unlocks.length >= 1) ids.push('collector');
  if (w.unlocks.length >= 3) ids.push('collector-3');
  return ids;
}
function awardBadges(w: Wallet, day: string): Badge[] {
  const fresh: Badge[] = [];
  for (const id of earnedBadgeIds(w)) {
    if (!w.badgeDays[id]) { w.badgeDays[id] = day; fresh.push(badges.find(b => b.id === id)!); }
  }
  return fresh;
}

function readDailyStreak(): { streak: number; lastDate: string } {
  try {
    const parsed = JSON.parse(localStorage.getItem('meme-garden-daily-v1') ?? 'null') as
      { streak?: unknown; lastDate?: unknown } | null;
    return {
      streak: typeof parsed?.streak === 'number' ? parsed.streak : 0,
      lastDate: typeof parsed?.lastDate === 'string' ? parsed.lastDate : '',
    };
  } catch { return { streak: 0, lastDate: '' }; }
}

/** First-run migration: welcome grant + legacy library answers credited at
 * base rate, answered map carried over so nothing can be re-farmed, and the
 * existing daily-challenge streak carried into the calendar streak. The
 * library score and posts themselves are left untouched. */
function migrate(now: Date): Wallet {
  const score = getLibraryScore();
  const answered: Record<string, AnsweredRecord> = {};
  const groupCorrect: Record<string, number> = {};
  let correctCount = 0;
  for (const [id, choice] of Object.entries(score.choices)) {
    const record = getLibraryRecord(id);
    if (!record || (record.type !== 'quiz' && record.type !== 'trivia')) continue;
    const correct = isCorrect(record, choice);
    answered[id] = { choice, correct, day: '', earned: correct ? BASE_REWARD : 0 };
    if (correct) { correctCount += 1; groupCorrect[record.groupId] = (groupCorrect[record.groupId] ?? 0) + 1; }
  }
  // seen-but-no-choice legacy rows (older shape) still count as answered.
  for (const id of score.seen) {
    if (answered[id]) continue;
    const record = getLibraryRecord(id);
    if (record && (record.type === 'quiz' || record.type === 'trivia')) {
      answered[id] = { choice: -1, correct: false, day: '', earned: 0 };
    }
  }
  const legacyCoins = correctCount * BASE_REWARD;
  const daily = readDailyStreak();
  const wallet: Wallet = {
    version: 1,
    balance: WELCOME_COINS + legacyCoins,
    lifetimeEarned: WELCOME_COINS + legacyCoins,
    spent: 0,
    answered, correctCount, groupCorrect,
    combo: 0, bestCombo: 0,
    dayStreak: daily.streak, bestDayStreak: daily.streak, lastPlayDay: daily.lastDate,
    dailyBonusDays: [], badgeDays: {}, unlocks: [], equipped: {},
    migratedLegacyCorrect: correctCount, commentRewardPosts: [], commentRewardDays: [],
  };
  awardBadges(wallet, dayKeyOf(now));
  return wallet;
}

function sanitise(raw: unknown): Wallet | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const w = raw as Partial<Wallet>;
  if (w.version !== 1 || typeof w.balance !== 'number' || typeof w.lifetimeEarned !== 'number') return null;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const answered: Record<string, AnsweredRecord> = {};
  if (w.answered && typeof w.answered === 'object') {
    for (const [id, a] of Object.entries(w.answered)) {
      if (a && typeof a === 'object' && typeof a.choice === 'number') {
        answered[id] = { choice: a.choice, correct: !!a.correct, day: typeof a.day === 'string' ? a.day : '', earned: num(a.earned) };
      }
    }
  }
  const unlocks = Array.isArray(w.unlocks) ? w.unlocks.filter(id => !!getUnlockable(id)) : [];
  const equipped: Wallet['equipped'] = {};
  if (w.equipped && typeof w.equipped === 'object') {
    for (const [kind, id] of Object.entries(w.equipped)) {
      if (typeof id === 'string' && unlocks.includes(id)) equipped[kind as UnlockKind] = id;
    }
  }
  return {
    version: 1,
    balance: Math.max(0, Math.floor(w.balance)),
    lifetimeEarned: Math.max(0, Math.floor(w.lifetimeEarned)),
    spent: num(w.spent), answered,
    correctCount: num(w.correctCount),
    groupCorrect: w.groupCorrect && typeof w.groupCorrect === 'object'
      ? Object.fromEntries(Object.entries(w.groupCorrect).filter(([, v]) => typeof v === 'number')) : {},
    combo: num(w.combo), bestCombo: num(w.bestCombo),
    dayStreak: num(w.dayStreak), bestDayStreak: num(w.bestDayStreak),
    lastPlayDay: typeof w.lastPlayDay === 'string' ? w.lastPlayDay : '',
    dailyBonusDays: Array.isArray(w.dailyBonusDays) ? w.dailyBonusDays.filter(d => typeof d === 'string').slice(-60) : [],
    badgeDays: w.badgeDays && typeof w.badgeDays === 'object'
      ? Object.fromEntries(Object.entries(w.badgeDays).filter(([, v]) => typeof v === 'string')) : {},
    unlocks, equipped,
    migratedLegacyCorrect: num(w.migratedLegacyCorrect),
    commentRewardPosts: Array.isArray(w.commentRewardPosts) ? w.commentRewardPosts.filter(x => typeof x === 'string').slice(-500) : [],
    commentRewardDays: Array.isArray(w.commentRewardDays) ? w.commentRewardDays.filter(x => typeof x === 'string').slice(-90) : [],
  };
}

function persist(wallet: Wallet) {
  try { localStorage.setItem(REWARDS_KEY, JSON.stringify(wallet)); } catch { /* best-effort local state */ }
}

export function getWallet(now = new Date()): Wallet {
  try {
    const raw = localStorage.getItem(REWARDS_KEY);
    if (raw) {
      const wallet = sanitise(JSON.parse(raw));
      if (wallet) return wallet;
    }
  } catch { /* fall through to migration */ }
  const wallet = migrate(now);
  persist(wallet);
  return wallet;
}

export type AnswerResult = {
  correct: boolean; alreadyAnswered: boolean; choice: number;
  earned: number; breakdown: { base: number; firstTry: number; combo: number; daily: number };
  newBadges: Badge[]; wallet: Wallet;
};

export function answerQuiz(recordId: string, choice: number, now = new Date()): AnswerResult {
  const record = getLibraryRecord(recordId);
  if (!record || (record.type !== 'quiz' && record.type !== 'trivia') || !record.choices
    || !Number.isInteger(choice) || choice < 0 || choice >= record.choices.length) {
    throw new Error('Choose an approved quiz answer.');
  }
  const wallet = getWallet(now);
  const prior = wallet.answered[recordId];
  if (prior) {
    return {
      correct: prior.correct, alreadyAnswered: true, choice: prior.choice, earned: 0,
      breakdown: { base: 0, firstTry: 0, combo: 0, daily: 0 }, newBadges: [], wallet,
    };
  }
  const today = dayKeyOf(now);
  const correct = isCorrect(record, choice);
  // Calendar streak: playing (any answer) once per calendar day.
  if (wallet.lastPlayDay !== today) {
    wallet.dayStreak = wallet.lastPlayDay === yesterdayOf(now) ? wallet.dayStreak + 1 : 1;
    wallet.lastPlayDay = today;
    wallet.bestDayStreak = Math.max(wallet.bestDayStreak, wallet.dayStreak);
  }
  wallet.combo = correct ? wallet.combo + 1 : 0;
  wallet.bestCombo = Math.max(wallet.bestCombo, wallet.combo);
  const breakdown = { base: 0, firstTry: 0, combo: 0, daily: 0 };
  if (correct) {
    breakdown.base = BASE_REWARD;
    breakdown.firstTry = FIRST_TRY_BONUS;
    breakdown.combo = comboBonus(wallet.combo);
    if (!wallet.dailyBonusDays.includes(today)) {
      breakdown.daily = DAILY_BONUS;
      wallet.dailyBonusDays = [...wallet.dailyBonusDays, today].slice(-60);
    }
    wallet.correctCount += 1;
    wallet.groupCorrect[record.groupId] = (wallet.groupCorrect[record.groupId] ?? 0) + 1;
  }
  const earned = breakdown.base + breakdown.firstTry + breakdown.combo + breakdown.daily;
  wallet.balance += earned;
  wallet.lifetimeEarned += earned;
  wallet.answered[recordId] = { choice, correct, day: today, earned };
  const newBadges = awardBadges(wallet, today);
  persist(wallet);
  recordLibraryAnswer(record, choice); // keep the Library score in sync
  return { correct, alreadyAnswered: false, choice, earned, breakdown, newBadges, wallet };
}

export const quizAnswerFor = (recordId: string): AnsweredRecord | null =>
  getWallet().answered[recordId] ?? null;

export type BuyResult =
  | { ok: true; alreadyOwned: boolean; wallet: Wallet; newBadges: Badge[] }
  | { ok: false; reason: 'insufficient' | 'unknown'; needed: number; wallet: Wallet };

export function buyUnlock(id: string, now = new Date()): BuyResult {
  const item = getUnlockable(id);
  const wallet = getWallet(now);
  if (!item) return { ok: false, reason: 'unknown', needed: 0, wallet };
  if (wallet.unlocks.includes(id)) return { ok: true, alreadyOwned: true, wallet, newBadges: [] };
  if (wallet.balance < item.cost) {
    return { ok: false, reason: 'insufficient', needed: item.cost - wallet.balance, wallet };
  }
  wallet.balance -= item.cost;
  wallet.spent += item.cost;
  wallet.unlocks = [...wallet.unlocks, id];
  wallet.equipped = { ...wallet.equipped, [item.kind]: id };
  const newBadges = awardBadges(wallet, dayKeyOf(now));
  persist(wallet);
  return { ok: true, alreadyOwned: false, wallet, newBadges };
}

/** Equip an owned cosmetic, or clear the slot with null. Returns the wallet. */
export function equipUnlock(kind: UnlockKind, id: string | null): Wallet {
  const wallet = getWallet();
  if (id === null) {
    const next = { ...wallet.equipped }; delete next[kind]; wallet.equipped = next;
  } else {
    const item = getUnlockable(id);
    if (!item || item.kind !== kind || !wallet.unlocks.includes(id)) {
      throw new Error('Unlock that cosmetic first.');
    }
    wallet.equipped = { ...wallet.equipped, [kind]: id };
  }
  persist(wallet);
  return wallet;
}

export const isUnlocked = (wallet: Wallet, id: string) => wallet.unlocks.includes(id);

/** +5 coins for your first comment on a post, max 3 rewarded posts per
 * calendar day. Once per post ever, so it cannot be farmed. */
export function grantCommentReward(postId: string, now = new Date()): { earned: number; wallet: Wallet } {
  const wallet = getWallet(now);
  const today = dayKeyOf(now);
  const todayCount = wallet.commentRewardDays.filter(d => d === today).length;
  if (wallet.commentRewardPosts.includes(postId) || todayCount >= COMMENT_REWARDS_PER_DAY)
    return { earned: 0, wallet };
  wallet.commentRewardPosts = [...wallet.commentRewardPosts, postId].slice(-500);
  wallet.commentRewardDays = [...wallet.commentRewardDays, today].slice(-90);
  wallet.balance += COMMENT_REWARD;
  wallet.lifetimeEarned += COMMENT_REWARD;
  persist(wallet);
  return { earned: COMMENT_REWARD, wallet };
}

/** Participation badge for joining a live-style event. Badge only, no
 * coins, and granted once ever so it cannot be farmed by rejoining. */
export function grantEventBadge(now = new Date()): { earned: boolean; wallet: Wallet } {
  const wallet = getWallet(now);
  if (wallet.badgeDays['event-guest']) return { earned: false, wallet };
  wallet.badgeDays = { ...wallet.badgeDays, 'event-guest': dayKeyOf(now) };
  persist(wallet);
  return { earned: true, wallet };
}
