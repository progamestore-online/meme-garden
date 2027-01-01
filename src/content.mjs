import data from '../content/v1.json' with { type: 'json' };

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export const content = deepFreeze(data);

// Recipes are complete approved sentences, not arbitrary concatenated fragments.
export function resolveRecipe(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const keys = Object.keys(value).sort();
  if (keys.join(',') !== 'artId,branchId,topicId,version') return null;
  if (value.version !== content.version) return null;
  const topic = content.topics.find(item => item.id === value.topicId);
  const branch = topic?.branches.find(item => item.id === value.branchId);
  if (!branch || !topic.art.includes(value.artId)) return null;
  return Object.freeze({ version: content.version, topicId: topic.id, branchId: branch.id, artId: value.artId });
}
