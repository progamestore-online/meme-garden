import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dailyChallenge, dailyDoneToday, dayKey, getDailyState, markDailyDone, playStinger, setSoundEnabled, soundEnabled } from './fx';
import { filterTemplates, getTemplate, subcategoriesFor, templateCategories, templates, validateTemplateRecipe, defaultCast, defaultLines, makeTemplateRecipe } from './templates';
import { addTemplatePost, getPosts } from './localStore';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
});

describe('template taxonomy and selectors', () => {
  it('ships at least 20 templates, every one classified', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    for (const t of templates) {
      expect(t.category, t.id).toBeTruthy();
      expect(t.subcategory, t.id).toBeTruthy();
      expect(t.steps.length).toBeGreaterThanOrEqual(4);
      for (const step of t.steps) if (!step.quizChoices) expect(step.lines.length).toBeGreaterThanOrEqual(3);
      expect(validateTemplateRecipe(makeTemplateRecipe(t, defaultCast(t), defaultLines(t))), t.id).toBeTruthy();
    }
    for (const category of templateCategories) {
      expect(subcategoriesFor(category).length).toBeGreaterThan(0);
      for (const sub of subcategoriesFor(category))
        expect(filterTemplates(category, sub).length, `${category}/${sub}`).toBeGreaterThan(0);
    }
  });
  it('filters by category, subcategory and search, and sorts', () => {
    expect(filterTemplates('Conversations').every(t => t.category === 'Conversations')).toBe(true);
    expect(filterTemplates('all', 'Group chat').map(t => t.id)).toEqual(['group-chat']);
    expect(filterTemplates('all', 'all', 'birthday').map(t => t.id)).toEqual(['birthday']);
    expect(filterTemplates('all', 'all', 'no-such-template')).toEqual([]);
    const az = filterTemplates('all', 'all', '', 'az').map(t => t.title);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)));
    expect(filterTemplates('all', 'all', '', 'newest')[0].isNew).toBe(true);
    expect(filterTemplates()[0].featured).toBe(true);
  });
  it('posts and remixes a sample of new templates', () => {
    for (const id of ['video-call', 'award-win', 'pet-talent', 'road-trip']) {
      const t = getTemplate(id)!;
      const postId = addTemplatePost(makeTemplateRecipe(t, defaultCast(t), defaultLines(t)));
      const post = getPosts().find(p => p.postId === postId)!;
      expect(post.template?.templateId).toBe(id);
      expect(validateTemplateRecipe(post.template)).toBeTruthy();
    }
  });
});

describe('daily challenge and stingers', () => {
  it('is deterministic per day and tracks streaks once per day', () => {
    const day = new Date(2027, 0, 2);
    expect(dailyChallenge(day)).toEqual(dailyChallenge(new Date(2027, 0, 2, 23, 59)));
    expect(dailyDoneToday(day)).toBe(false);
    expect(markDailyDone(day).streak).toBe(1);
    expect(markDailyDone(day).streak).toBe(1);
    expect(dailyDoneToday(day)).toBe(true);
    expect(markDailyDone(new Date(2027, 0, 3)).streak).toBe(2);
    expect(markDailyDone(new Date(2027, 0, 6)).streak).toBe(1);
    expect(getDailyState().lastDate).toBe(dayKey(new Date(2027, 0, 6)));
  });
  it('stingers stay silent until sound is enabled', () => {
    expect(soundEnabled()).toBe(false);
    expect(playStinger('pop')).toBe(false);
    setSoundEnabled(true);
    expect(soundEnabled()).toBe(true);
  });
});
