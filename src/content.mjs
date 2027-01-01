import data from '../content/v1.json' with { type: 'json' };

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export const content = deepFreeze(data);

export function getPatterns(version, topicId) {
  if (version !== content.version) return null;
  return content.topics.find(topic => topic.id === topicId)?.patterns ?? null;
}

export function resolvePattern(version, topicId, patternId, slotChoices) {
  const pattern = getPatterns(version, topicId)?.find(item => item.id === patternId);
  if (!pattern || !slotChoices || typeof slotChoices !== 'object' || Array.isArray(slotChoices)) return null;
  const keys = Object.keys(slotChoices);
  if (keys.length !== pattern.slots.length || pattern.slots.some(slot => !Object.hasOwn(slotChoices, slot.id))) return null;
  const selections = new Map();
  for (const slot of pattern.slots) {
    const choice = slot.choices.find(item => item.id === slotChoices[slot.id]);
    if (!choice) return null;
    selections.set(slot.id, choice.text);
  }
  if (topicId === 'kpop') {
    const member = pattern.slots.find(slot => slot.id === 'member')?.choices.find(choice => choice.id === slotChoices.member);
    if (!member || member.groupId !== slotChoices.group) return null;
  }
  return pattern.template.replace(/\{([^{}]+)\}/g, (placeholder, id) => selections.get(id) ?? placeholder);
}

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
