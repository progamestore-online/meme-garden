import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addReaction, chatWindow, eventDefs, eventQuizRecords, formatCountdown,
  getEventState, joinEvent, pollResults, scheduleEvents, toggleReminder, votePoll,
} from './events';
import { answerQuiz, getWallet, grantEventBadge } from './rewards';
import { libraryRecords } from './kpopLibrary';
import { storyScripts } from './stories';
import { templates } from './templates';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
  });
});

describe('live-style events (local simulation)', () => {
  it('always schedules one joinable demo plus upcoming events with countdowns', () => {
    for (const now of [0, Date.UTC(2027, 0, 2, 11, 44), Date.UTC(2027, 5, 15, 23, 59), Date.now()]) {
      const events = scheduleEvents(now);
      expect(events).toHaveLength(4);
      expect(events[0]).toMatchObject({ title: 'Comeback Countdown Live', status: 'live', demo: true });
      expect(events[0].startsAt).toBeLessThanOrEqual(now);
      expect(events[0].endsAt).toBeGreaterThan(now);
      const upcoming = events.slice(1);
      expect(upcoming.map(e => e.title)).toEqual(
        expect.arrayContaining(['Quiz Battle Live', 'Story Premiere', 'Comeback Countdown Live']));
      for (const e of upcoming) {
        expect(e.status).toBe('upcoming');
        expect(e.startsAt).toBeGreaterThan(now);
      }
    }
    expect(formatCountdown(47 * 60_000 + 12_000)).toBe('47m 12s');
    expect(formatCountdown(2 * 3_600_000 + 14 * 60_000)).toBe('2h 14m');
  });

  it('joining earns the participation badge once per instance; upcoming cannot join', () => {
    const [live, upcoming] = scheduleEvents(Date.now());
    expect(joinEvent(upcoming).badgeEarned).toBe(false);
    expect(joinEvent(live).badgeEarned).toBe(true);
    expect(joinEvent(live).badgeEarned).toBe(false);
    expect(getEventState().badges).toEqual([live.instanceId]);
    // Wallet badge is also once-ever.
    expect(grantEventBadge().earned).toBe(true);
    expect(grantEventBadge().earned).toBe(false);
    expect(getWallet().badgeDays['event-guest']).toBeTruthy();
  });

  it('poll vote counts once and results include the fictional crowd', () => {
    const def = eventDefs[0];
    const [live] = scheduleEvents(Date.now());
    votePoll(live.instanceId, 2, def.poll.options.length);
    votePoll(live.instanceId, 0, def.poll.options.length); // cannot move vote
    expect(getEventState().votes[live.instanceId]).toBe(2);
    const results = pollResults(def, 2);
    expect(results[2].votes).toBe(def.poll.baseVotes[2] + 1);
    expect(results.reduce((n, r) => n + r.pct, 0)).toBeGreaterThanOrEqual(99);
    expect(results.reduce((n, r) => n + r.pct, 0)).toBeLessThanOrEqual(101);
    expect(votePoll(live.instanceId, 99, 4).votes[live.instanceId]).toBe(2);
  });

  it('chat is curated fictional and reactions are choice-only', () => {
    for (const def of eventDefs) {
      expect(def.chat.length).toBeGreaterThanOrEqual(6);
      expect(chatWindow(def, 0)).toHaveLength(4);
      expect(chatWindow(def, 1)[0]).toEqual(def.chat[1]);
    }
    const [live] = scheduleEvents(Date.now());
    addReaction(live.instanceId, 'Encore!');
    addReaction(live.instanceId, 'typed free text');
    expect(getEventState().reactions[live.instanceId]).toEqual(['Encore!']);
    expect(toggleReminder('x').reminders).toEqual(['x']);
    expect(toggleReminder('x').reminders).toEqual([]);
  });

  it('quiz rounds use sourced records and coins cannot be farmed', () => {
    for (const def of eventDefs) {
      const records = eventQuizRecords(def);
      expect(records).toHaveLength(3);
      for (const r of records) {
        expect(r.sourceUrl).toMatch(/^https:\/\//);
        expect(r.choices).toHaveLength(4);
      }
    }
    const record = eventQuizRecords(eventDefs[0])[0];
    const first = answerQuiz(record.id, record.answerIndex!);
    expect(first.earned).toBeGreaterThan(0);
    const again = answerQuiz(record.id, record.answerIndex!);
    expect(again).toMatchObject({ alreadyAnswered: true, earned: 0 });
  });
});

describe('group content expansion', () => {
  it('adds 12 sourced records across the named groups and solos', () => {
    const added = [
      'quiz-bts-member-count', 'trivia-bts-sheeran-song', 'quiz-skz-member-count',
      'trivia-ive-third-single', 'quiz-lsf-perfect-night-writer', 'trivia-lsf-unforgiven-run',
      'quiz-aes-whiplash-mini', 'trivia-kse-chaos-mean-girls', 'quiz-crt-lullaby-credits',
      'trivia-crt-all-five-credits', 'fact-iu-solo-spotlight', 'fact-ch-solo-spotlight',
    ].map(id => libraryRecords.find(r => r.id === id));
    expect(added.every(Boolean)).toBe(true);
    expect(new Set(added.map(r => r!.groupId))).toEqual(
      new Set(['bts', 'skz', 'ive', 'lsf', 'aes', 'kse', 'crt', 'iu', 'ch']));
    for (const r of added) expect(r!.sourceUrl).toMatch(/^https:\/\//);
    expect(libraryRecords).toHaveLength(240);
  });

  it('adds 4 story anecdotes and 4 templates featuring existing groups', () => {
    for (const id of ['bts-playlist-panic', 'skz-energy-check', 'ive-counting-game', 'solo-spotlight-duet']) {
      const script = storyScripts.find(s => s.id === id)!;
      expect(script, id).toBeTruthy();
      expect(script.beats.length).toBeGreaterThanOrEqual(5);
    }
    for (const id of ['ive-dive-moment', 'skz-energy-check', 'lsf-fearless-pose', 'solo-spotlight-duet']) {
      const template = templates.find(t => t.id === id)!;
      expect(template, id).toBeTruthy();
      expect(template.steps.length).toBeGreaterThanOrEqual(4);
    }
    const duet = templates.find(t => t.id === 'solo-spotlight-duet')!;
    expect(duet.slots.map(s => s.defaultArtId)).toEqual(['iu-iu', 'ch-chungha']);
  });
});
