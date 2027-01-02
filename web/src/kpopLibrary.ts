import data from '../../content/kpop-library.v1.json';

export type LibraryType = 'fact' | 'quiz' | 'trivia' | 'joke';
export type LibraryRecord = {
  id: string;
  type: LibraryType;
  format?: string;
  groupId: string;
  memberIds: string[];
  releaseId: string | null;
  songId: string | null;
  artId: string;
  text?: string;
  question?: string;
  choices?: string[];
  answerIndex?: number;
  explanation?: string;
  sourceUrl?: string;
  reviewedAt?: string;
  note?: string;
};

export const libraryRecords = data.records as LibraryRecord[];
export const libraryReviewedAt = data.reviewedAt;
export const libraryCounts: Record<LibraryType, number> = {
  fact: libraryRecords.filter(r => r.type === 'fact').length,
  quiz: libraryRecords.filter(r => r.type === 'quiz').length,
  trivia: libraryRecords.filter(r => r.type === 'trivia').length,
  joke: libraryRecords.filter(r => r.type === 'joke').length,
};
export const libraryGroups = [...new Set(libraryRecords.map(r => r.groupId))];

export function filterLibrary(type: LibraryType | 'all', groupId: string): LibraryRecord[] {
  return libraryRecords.filter(r => (type === 'all' || r.type === type) && (groupId === 'all' || r.groupId === groupId));
}
export function getLibraryRecord(id: string): LibraryRecord | undefined {
  return libraryRecords.find(r => r.id === id);
}
export function libraryCardText(record: LibraryRecord): string {
  if (record.type === 'quiz' || record.type === 'trivia') return record.question ?? '';
  return record.text ?? '';
}
export function isCorrect(record: LibraryRecord, choiceIndex: number): boolean {
  return (record.type === 'quiz' || record.type === 'trivia') && record.answerIndex === choiceIndex;
}

// Local-only quiz score history.
const SCORE_KEY = 'meme-garden-library-score-v1';
export type LibraryScore = { answered: number; correct: number; seen: string[]; choices: Record<string, number> };
export function getLibraryScore(): LibraryScore {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return { answered: 0, correct: 0, seen: [], choices: {} };
    const parsed = JSON.parse(raw) as Partial<LibraryScore>;
    return {
      answered: typeof parsed.answered === 'number' ? parsed.answered : 0,
      correct: typeof parsed.correct === 'number' ? parsed.correct : 0,
      seen: Array.isArray(parsed.seen) ? parsed.seen.filter((id): id is string => typeof id === 'string') : [],
      choices: parsed.choices && typeof parsed.choices === 'object' && !Array.isArray(parsed.choices)
        ? Object.fromEntries(Object.entries(parsed.choices).filter(([, v]) => typeof v === 'number')) : {},
    };
  } catch { return { answered: 0, correct: 0, seen: [], choices: {} }; }
}
export function recordLibraryAnswer(record: LibraryRecord, choiceIndex: number): LibraryScore {
  const score = getLibraryScore();
  if (!score.seen.includes(record.id)) {
    score.answered += 1;
    if (isCorrect(record, choiceIndex)) score.correct += 1;
    score.seen = [...score.seen, record.id].slice(-500);
    score.choices = { ...score.choices, [record.id]: choiceIndex };
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(score)); } catch { /* score is best-effort local state */ }
  }
  return score;
}

export const getLibraryChoice = (id: string): number | null => getLibraryScore().choices[id] ?? null;
