export interface Recipe { version: string; topicId: string; branchId: string; artId: string }
export interface Topic { id: string; label: string; branches: { id: string; text: string }[]; art: string[] }
export const content: { version: string; topics: Topic[]; reactions: { id: string; label: string }[]; replies: { id: string; text: string }[] };
export function resolveRecipe(value: unknown): Readonly<Recipe> | null;
