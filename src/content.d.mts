export interface Recipe { version: string; topicId: string; branchId: string; artId: string }
export interface Pattern { id: string; template: string; slots: { id: string; choices: { id: string; text: string; groupId?: string }[] }[] }
export interface Topic { id: string; label: string; featured?: boolean; branches: { id: string; text: string; artId?: string }[]; art: string[]; patterns: Pattern[] }
export const content: { version: string; topics: Topic[]; reactions: { id: string; label: string }[]; replies: { id: string; text: string }[] };
export function resolveRecipe(value: unknown): Readonly<Recipe> | null;
export function getPatterns(version: string, topicId: string): Pattern[] | null;
export function resolvePattern(version: string, topicId: string, patternId: string, slotChoices: unknown): string | null;
