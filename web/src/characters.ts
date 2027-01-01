// Reusable local character artifacts (issue #5). Original stylized characters
// built only from curated presets — no typed names, uploads or real-person
// likenesses. Stored only in this browser/PWA's local storage.
export const characterTypes = ['sprout', 'cat', 'bunny', 'fox', 'bear', 'robot'] as const;
export const characterExpressions = ['happy', 'wink', 'starry', 'surprised', 'sleepy', 'determined'] as const;
export const characterHair = ['tuft', 'bob', 'spiky', 'long', 'bun', 'none'] as const;
export const characterAccessories = ['none', 'bow', 'glasses', 'headphones', 'scarf', 'flower'] as const;
export const characterPoses = ['wave', 'dance', 'jump', 'sit'] as const;
export const characterAnimations = ['zoom', 'slide', 'pop', 'type-on', 'party', 'spotlight'] as const;
export const characterPalettes = [
  { id: 'peach', label: 'Peach', skin: '#ffd9b8', hair: '#6b4632', bg: '#ffe9d6' },
  { id: 'honey', label: 'Honey', skin: '#f2c184', hair: '#3d2b1f', bg: '#fdeec9' },
  { id: 'cocoa', label: 'Cocoa', skin: '#b97a4e', hair: '#241611', bg: '#f3ddc8' },
  { id: 'berry', label: 'Berry', skin: '#ffc7d6', hair: '#a03d63', bg: '#ffe3ee' },
  { id: 'mint', label: 'Mint', skin: '#cdeedd', hair: '#2e6f5e', bg: '#e2f6ec' },
  { id: 'sky', label: 'Sky', skin: '#c9e4ff', hair: '#34548a', bg: '#e3f0ff' },
  { id: 'lilac', label: 'Lilac', skin: '#e4d4ff', hair: '#5d4390', bg: '#efe7ff' },
  { id: 'lemon', label: 'Lemon', skin: '#fff0b3', hair: '#8a6d1f', bg: '#fff8d9' },
] as const;
export const characterOutfits = [
  { id: 'hoodie', label: 'Hoodie', color: '#7fb069', accent: '#588157' },
  { id: 'overalls', label: 'Overalls', color: '#5b8e7d', accent: '#f4d35e' },
  { id: 'sweater', label: 'Sweater', color: '#e5989b', accent: '#ffb4a2' },
  { id: 'jacket', label: 'Jacket', color: '#4361ee', accent: '#4cc9f0' },
  { id: 'dress', label: 'Dress', color: '#b565d8', accent: '#f15bb5' },
  { id: 'tee', label: 'Tee', color: '#f4d35e', accent: '#ee964b' },
] as const;
const nameFirst = ['Mochi', 'Pudding', 'Boba', 'Miso', 'Peaches', 'Sprout', 'Noodle', 'Biscuit', 'Waffle', 'Pebble', 'Clover', 'Mango'];
const nameSecond = ['Paws', 'Bloom', 'Spark', 'Bean', 'Star', 'Puff', 'Moon', 'Berry', 'Cloud', 'Petal', 'Bounce', 'Glow'];
export const characterNames = nameFirst.flatMap(first => nameSecond.map(second => `${first} ${second}`));

export type CharacterRecipe = {
  version: 1; name: string; type: string; expression: string; hair: string;
  palette: string; outfit: string; accessory: string; pose: string; animation: string;
};
// Generic versioned artifact envelope: future kinds (background, prop) can
// join `kind` without changing the storage shape.
export type CharacterArtifact = {
  version: 1; kind: 'character'; artifactId: string;
  createdAt: number; updatedAt: number; recipe: CharacterRecipe;
};
export type CharacterSnapshot = { artifactId: string; recipe: CharacterRecipe };

export const defaultCharacterRecipe: CharacterRecipe = {
  version: 1, name: characterNames[0], type: 'cat', expression: 'happy', hair: 'tuft',
  palette: 'peach', outfit: 'hoodie', accessory: 'bow', pose: 'wave', animation: 'pop',
};
export const MAX_CHARACTERS = 50;
const KEY = 'meme-garden-artifacts-v1';
const recipeKeys = 'accessory,animation,expression,hair,name,outfit,palette,pose,type,version';

export function validateCharacterRecipe(value: unknown): CharacterRecipe | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== recipeKeys || v.version !== 1) return null;
  const inList = (list: readonly string[], item: unknown) => typeof item === 'string' && list.includes(item);
  if (!inList(characterNames, v.name) || !inList(characterTypes, v.type) || !inList(characterExpressions, v.expression)
    || !inList(characterHair, v.hair) || !inList(characterAccessories, v.accessory) || !inList(characterPoses, v.pose)
    || !inList(characterAnimations, v.animation)) return null;
  if (!characterPalettes.some(p => p.id === v.palette) || !characterOutfits.some(o => o.id === v.outfit)) return null;
  return {
    version: 1, name: v.name as string, type: v.type as string, expression: v.expression as string,
    hair: v.hair as string, palette: v.palette as string, outfit: v.outfit as string,
    accessory: v.accessory as string, pose: v.pose as string, animation: v.animation as string,
  };
}
export function validateCharacterSnapshot(value: unknown): CharacterSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== 'artifactId,recipe') return null;
  if (typeof v.artifactId !== 'string' || !/^[0-9a-f-]{36}$/.test(v.artifactId)) return null;
  const recipe = validateCharacterRecipe(v.recipe);
  return recipe ? { artifactId: v.artifactId, recipe } : null;
}
function validateArtifact(value: unknown): CharacterArtifact | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.version !== 1 || v.kind !== 'character' || typeof v.artifactId !== 'string' || !/^[0-9a-f-]{36}$/.test(v.artifactId)) return null;
  if (typeof v.createdAt !== 'number' || !Number.isFinite(v.createdAt) || typeof v.updatedAt !== 'number' || !Number.isFinite(v.updatedAt)) return null;
  const recipe = validateCharacterRecipe(v.recipe);
  return recipe ? { version: 1, kind: 'character', artifactId: v.artifactId, createdAt: v.createdAt, updatedAt: v.updatedAt, recipe } : null;
}
function readArtifacts(): CharacterArtifact[] {
  let raw: string | null;
  try { raw = localStorage.getItem(KEY); } catch { throw new Error('Local storage is unavailable on this device. Your characters could not be loaded.'); }
  if (raw === null) return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { throw new Error('Saved character data could not be read on this device. Your existing memes are unchanged.'); }
  // Migration: a bare array (early shape) is wrapped; unknown versions are
  // refused rather than overwritten.
  const list = Array.isArray(data) ? data
    : data && typeof data === 'object' && (data as Record<string, unknown>).version === 1 && Array.isArray((data as Record<string, unknown>).artifacts)
      ? (data as Record<string, unknown>).artifacts as unknown[] : null;
  if (!list) throw new Error('Saved character data could not be read on this device. Your existing memes are unchanged.');
  const seen = new Set<string>();
  const artifacts: CharacterArtifact[] = [];
  for (const item of list.slice(0, MAX_CHARACTERS)) {
    const artifact = validateArtifact(item);
    if (artifact && !seen.has(artifact.artifactId)) { seen.add(artifact.artifactId); artifacts.push(artifact); }
  }
  return artifacts;
}
function writeArtifacts(artifacts: CharacterArtifact[]) {
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, artifacts: artifacts.slice(0, MAX_CHARACTERS) })); }
  catch { throw new Error('Could not save to this device. Check your browser storage settings.'); }
}
export function listCharacters(): CharacterArtifact[] { return readArtifacts(); }
export function createCharacter(recipe: CharacterRecipe): CharacterArtifact {
  const valid = validateCharacterRecipe(recipe);
  if (!valid) throw new Error('Choose from the character options to save.');
  const artifacts = readArtifacts();
  if (artifacts.length >= MAX_CHARACTERS) throw new Error(`Your character library is full (${MAX_CHARACTERS}). Delete one to add another.`);
  const now = Date.now();
  const artifact: CharacterArtifact = { version: 1, kind: 'character', artifactId: crypto.randomUUID(), createdAt: now, updatedAt: now, recipe: valid };
  writeArtifacts([...artifacts, artifact]);
  return artifact;
}
export function updateCharacter(artifactId: string, recipe: CharacterRecipe): CharacterArtifact {
  const valid = validateCharacterRecipe(recipe);
  if (!valid) throw new Error('Choose from the character options to save.');
  const artifacts = readArtifacts();
  const index = artifacts.findIndex(a => a.artifactId === artifactId);
  if (index < 0) throw new Error('This character is no longer in your library.');
  artifacts[index] = { ...artifacts[index], recipe: valid, updatedAt: Date.now() };
  writeArtifacts(artifacts);
  return artifacts[index];
}
export function duplicateCharacter(artifactId: string): CharacterArtifact {
  const source = readArtifacts().find(a => a.artifactId === artifactId);
  if (!source) throw new Error('This character is no longer in your library.');
  return createCharacter({ ...source.recipe });
}
export function deleteCharacter(artifactId: string): void {
  const artifacts = readArtifacts();
  if (!artifacts.some(a => a.artifactId === artifactId)) throw new Error('This character is no longer in your library.');
  writeArtifacts(artifacts.filter(a => a.artifactId !== artifactId));
}
export function snapshotCharacter(artifact: CharacterArtifact): CharacterSnapshot {
  return { artifactId: artifact.artifactId, recipe: { ...artifact.recipe } };
}
