import { content } from './content.mjs';

export function getTopics(version: string) {
  return version === content.version ? content.topics : null;
}

export { content };
export { getPatterns, resolvePattern } from './content.mjs';
export type { Pattern, Topic, Recipe } from './content.mjs';
