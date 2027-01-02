// Reusable local character artifacts (issue #5, designer deepened v2).
// Original stylized characters built only from curated presets — no typed
// names, uploads or real-person likenesses. Stored only in this browser/PWA's
// local storage. Recipe v1 (8 dimensions) migrates to v2 with defaults that
// render identically; v2 adds skin/hair colour, eyes, mouth, blush, ears,
// tail, shoes, prop, scene, frame and aura.
export const characterTypes = ['sprout', 'cat', 'bunny', 'fox', 'bear', 'robot', 'panda', 'penguin', 'frog', 'ghost',
  // Original Meme Garden mascots (beloved archetypes, distinct designs/names —
  // not copies of any trademarked character).
  'plush-bunny', 'bow-kitty', 'sea-sponge', 'honey-bear', 'star-sprite', 'dumpling', 'lily-frog', 'penguin-idol'] as const;
export const characterExpressions = ['happy', 'wink', 'starry', 'surprised', 'sleepy', 'determined', 'laughing', 'love', 'shy'] as const;
export const characterHair = ['tuft', 'bob', 'spiky', 'long', 'bun', 'none', 'twin-tails', 'ponytail', 'curly', 'side-sweep'] as const;
export const characterAccessories = ['none', 'bow', 'glasses', 'headphones', 'scarf', 'flower', 'crown', 'star-clip', 'earmuffs', 'beret'] as const;
export const characterPoses = ['wave', 'dance', 'jump', 'sit', 'heart', 'peace', 'twirl'] as const;
export const characterAnimations = ['zoom', 'slide', 'pop', 'type-on', 'party', 'spotlight', 'bounce', 'spin', 'wave', 'dance', 'float', 'wiggle', 'jump', 'sway', 'heartbeat', 'sparkle'] as const;
export const characterSpeeds = ['slow', 'normal', 'fast'] as const;
export const characterTextStyles = ['classic', 'bold', 'outline', 'glow', 'sticker', 'gradient', 'serif', 'rounded'] as const;
export const characterEyes = ['classic', 'shine', 'heart', 'star', 'dot', 'lashes'] as const;
export const characterMouths = ['classic', 'open-smile', 'cat', 'grin', 'pout', 'ooh'] as const;
export const characterBlush = ['pink', 'none', 'peach', 'sparkle', 'freckles'] as const;
export const characterEars = ['auto', 'cat', 'bunny', 'bear', 'panda', 'horns', 'halo', 'antenna', 'none'] as const;
export const characterTails = ['none', 'cat', 'fox', 'puff', 'devil', 'ribbon'] as const;
export const characterShoes = ['none', 'sneakers', 'boots', 'mary-janes', 'slippers', 'platforms'] as const;
export const characterProps = ['none', 'lightstick', 'mic', 'camera', 'bubble-tea', 'book', 'balloon', 'guitar'] as const;
export const characterScenes = ['palette', 'stage', 'garden', 'sky', 'night', 'cafe', 'beach', 'arcade'] as const;
export const characterFrames = ['none', 'rounded', 'gold', 'holographic', 'polaroid', 'sticker'] as const;
export const characterAuras = ['none', 'sparkles', 'hearts', 'stars', 'bubbles', 'confetti'] as const;
export const characterPalettes = [
  { id: 'peach', label: 'Peach', skin: '#ffd9b8', hair: '#6b4632', bg: '#ffe9d6' },
  { id: 'honey', label: 'Honey', skin: '#f2c184', hair: '#3d2b1f', bg: '#fdeec9' },
  { id: 'cocoa', label: 'Cocoa', skin: '#b97a4e', hair: '#241611', bg: '#f3ddc8' },
  { id: 'berry', label: 'Berry', skin: '#ffc7d6', hair: '#a03d63', bg: '#ffe3ee' },
  { id: 'mint', label: 'Mint', skin: '#cdeedd', hair: '#2e6f5e', bg: '#e2f6ec' },
  { id: 'sky', label: 'Sky', skin: '#c9e4ff', hair: '#34548a', bg: '#e3f0ff' },
  { id: 'lilac', label: 'Lilac', skin: '#e4d4ff', hair: '#5d4390', bg: '#efe7ff' },
  { id: 'lemon', label: 'Lemon', skin: '#fff0b3', hair: '#8a6d1f', bg: '#fff8d9' },
  { id: 'matcha', label: 'Matcha', skin: '#dcecc4', hair: '#4a6b35', bg: '#eef6df' },
  { id: 'sunset', label: 'Sunset', skin: '#ffc9a3', hair: '#8a3b2e', bg: '#ffe4d1' },
] as const;
export const characterOutfits = [
  { id: 'hoodie', label: 'Hoodie', color: '#7fb069', accent: '#588157' },
  { id: 'overalls', label: 'Overalls', color: '#5b8e7d', accent: '#f4d35e' },
  { id: 'sweater', label: 'Sweater', color: '#e5989b', accent: '#ffb4a2' },
  { id: 'jacket', label: 'Jacket', color: '#4361ee', accent: '#4cc9f0' },
  { id: 'dress', label: 'Dress', color: '#b565d8', accent: '#f15bb5' },
  { id: 'tee', label: 'Tee', color: '#f4d35e', accent: '#ee964b' },
  { id: 'stage', label: 'Stage suit', color: '#2b2d5c', accent: '#f4d35e' },
  { id: 'sporty', label: 'Sporty', color: '#ef476f', accent: '#ffffff' },
  { id: 'pyjamas', label: 'Pyjamas', color: '#a8c3e8', accent: '#ffffff' },
  { id: 'denim', label: 'Denim', color: '#4a6fa5', accent: '#d9a441' },
] as const;
// 'palette' keeps the palette's own skin/hair colour (v1 behaviour).
export const characterSkinTones = [
  { id: 'palette', label: 'Palette', color: '' },
  { id: 'porcelain', label: 'Porcelain', color: '#ffe3d3' },
  { id: 'sand', label: 'Sand', color: '#f6cf9f' },
  { id: 'honey', label: 'Honey', color: '#e0a866' },
  { id: 'amber', label: 'Amber', color: '#c07f45' },
  { id: 'cocoa', label: 'Cocoa', color: '#96613a' },
  { id: 'espresso', label: 'Espresso', color: '#6f4527' },
  { id: 'rose', label: 'Rose', color: '#ffc7d6' },
  { id: 'mint', label: 'Mint', color: '#cdeedd' },
  { id: 'sky', label: 'Sky', color: '#c9e4ff' },
] as const;
export const characterHairColors = [
  { id: 'palette', label: 'Palette', color: '' },
  { id: 'black', label: 'Black', color: '#26201e' },
  { id: 'brown', label: 'Brown', color: '#6b4632' },
  { id: 'blonde', label: 'Blonde', color: '#e8c476' },
  { id: 'pink', label: 'Pink', color: '#f28bb4' },
  { id: 'red', label: 'Red', color: '#c6453c' },
  { id: 'purple', label: 'Purple', color: '#7a5fc0' },
  { id: 'blue', label: 'Blue', color: '#4a7fc9' },
  { id: 'mint', label: 'Mint', color: '#57b894' },
  { id: 'silver', label: 'Silver', color: '#cfd4da' },
] as const;
const nameFirst = ['Mochi', 'Pudding', 'Boba', 'Miso', 'Peaches', 'Sprout', 'Noodle', 'Biscuit', 'Waffle', 'Pebble', 'Clover', 'Mango',
  'Tofu', 'Kiki', 'Mimi', 'Yuki', 'Hana', 'Luna', 'Coco', 'Suki'];
const nameSecond = ['Paws', 'Bloom', 'Spark', 'Bean', 'Star', 'Puff', 'Moon', 'Berry', 'Cloud', 'Petal', 'Bounce', 'Glow',
  'Dream', 'Song', 'Wish', 'Rain', 'Snow', 'Pop', 'Charm', 'Melody'];
export const characterNames = nameFirst.flatMap(first => nameSecond.map(second => `${first} ${second}`));

export type CharacterRecipe = {
  version: 2; name: string; type: string; expression: string; hair: string;
  palette: string; outfit: string; accessory: string; pose: string; animation: string;
  skin: string; hairColor: string; eyes: string; mouth: string; blush: string;
  ears: string; tail: string; shoes: string; prop: string; scene: string;
  frame: string; aura: string; speed: string; textStyle: string;
};
// Generic versioned artifact envelope: future kinds (background, prop) can
// join `kind` without changing the storage shape.
export type CharacterArtifact = {
  version: 1; kind: 'character'; artifactId: string;
  createdAt: number; updatedAt: number; recipe: CharacterRecipe; favourite?: boolean;
};
export type CharacterSnapshot = { artifactId: string; recipe: CharacterRecipe };

export const defaultCharacterRecipe: CharacterRecipe = {
  version: 2, name: characterNames[0], type: 'cat', expression: 'happy', hair: 'tuft',
  palette: 'peach', outfit: 'hoodie', accessory: 'bow', pose: 'wave', animation: 'pop',
  skin: 'palette', hairColor: 'palette', eyes: 'classic', mouth: 'classic', blush: 'pink',
  ears: 'auto', tail: 'none', shoes: 'none', prop: 'none', scene: 'palette',
  frame: 'none', aura: 'none', speed: 'normal', textStyle: 'classic',
};

// --- Original Meme Garden mascots -------------------------------------------
// Preset cast/designer characters in classic mascot archetypes. Every design
// is original: distinct proportions, colours, features and names, with no
// trademarked character's trade dress. artifactId values are fixed so posts
// snapshot them immutably like user characters.
export type MascotPreset = { id: string; name: string; title: string; artifactId: string; recipe: CharacterRecipe };
const mascot = (id: string, name: string, title: string, n: number, recipe: Partial<CharacterRecipe>): MascotPreset => ({
  id, name, title,
  artifactId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  recipe: { ...defaultCharacterRecipe, hair: 'none', accessory: 'none', ...recipe },
});
export const mascotPresets: MascotPreset[] = [
  mascot('mascot-nibbles', 'Nibbles', 'Nibbles the plush bunny', 1, {
    name: 'Mochi Puff', type: 'plush-bunny', expression: 'wink', palette: 'mint', outfit: 'overalls',
    pose: 'jump', animation: 'pop', tail: 'puff', shoes: 'sneakers', prop: 'bubble-tea', aura: 'sparkles',
  }),
  mascot('mascot-clover', 'Clover', 'Clover the bow kitty', 2, {
    name: 'Clover Bloom', type: 'bow-kitty', expression: 'happy', palette: 'berry', outfit: 'dress',
    pose: 'heart', animation: 'party', tail: 'ribbon', shoes: 'mary-janes', prop: 'balloon', aura: 'hearts',
  }),
  mascot('mascot-puff', 'Puff', 'Puff the sea sponge', 3, {
    name: 'Boba Pop', type: 'sea-sponge', expression: 'laughing', palette: 'sky', outfit: 'tee',
    pose: 'dance', animation: 'party', shoes: 'sneakers', prop: 'camera', scene: 'beach', aura: 'bubbles',
  }),
  mascot('mascot-bramble', 'Bramble', 'Bramble the honey bear', 4, {
    name: 'Biscuit Bean', type: 'honey-bear', expression: 'happy', palette: 'honey', outfit: 'sweater',
    pose: 'wave', animation: 'zoom', shoes: 'boots', prop: 'book', scene: 'garden',
  }),
  mascot('mascot-twila', 'Twila', 'Twila the star sprite', 5, {
    name: 'Luna Star', type: 'star-sprite', expression: 'starry', palette: 'lilac', outfit: 'stage',
    accessory: 'star-clip', pose: 'twirl', animation: 'spotlight', prop: 'lightstick', scene: 'night', aura: 'stars',
  }),
  mascot('mascot-bao', 'Bao', 'Bao the dumpling pal', 6, {
    name: 'Tofu Cloud', type: 'dumpling', expression: 'shy', palette: 'peach', outfit: 'pyjamas',
    pose: 'sit', animation: 'pop', shoes: 'slippers', prop: 'bubble-tea', scene: 'cafe', aura: 'bubbles',
  }),
  mascot('mascot-puddle', 'Prince Puddle', 'Prince Puddle the lily frog', 7, {
    name: 'Pebble Rain', type: 'lily-frog', expression: 'determined', palette: 'matcha', outfit: 'jacket',
    pose: 'peace', animation: 'slide', shoes: 'sneakers', prop: 'guitar', scene: 'garden',
  }),
  mascot('mascot-tempo', 'Tempo', 'Tempo the penguin idol', 8, {
    name: 'Coco Song', type: 'penguin-idol', expression: 'wink', palette: 'sky', outfit: 'stage',
    accessory: 'headphones', pose: 'dance', animation: 'spotlight', shoes: 'platforms', prop: 'mic', scene: 'stage', aura: 'confetti',
  }),
];
export const mascotTypes = mascotPresets.map(m => m.recipe.type);

export const MAX_CHARACTERS = 50;
const KEY = 'meme-garden-artifacts-v1';
const v1Keys = 'accessory,animation,expression,hair,name,outfit,palette,pose,type,version';
const v2Keys = 'accessory,animation,aura,blush,ears,expression,eyes,frame,hair,hairColor,mouth,name,outfit,palette,pose,prop,scene,shoes,skin,tail,type,version';
const v2KeysNew = 'accessory,animation,aura,blush,ears,expression,eyes,frame,hair,hairColor,mouth,name,outfit,palette,pose,prop,scene,shoes,skin,speed,tail,textStyle,type,version';

const inList = (list: readonly string[], item: unknown) => typeof item === 'string' && list.includes(item);
function validBase(v: Record<string, unknown>): boolean {
  return inList(characterNames, v.name) && inList(characterTypes, v.type) && inList(characterExpressions, v.expression)
    && inList(characterHair, v.hair) && inList(characterAccessories, v.accessory) && inList(characterPoses, v.pose)
    && inList(characterAnimations, v.animation)
    && characterPalettes.some(p => p.id === v.palette) && characterOutfits.some(o => o.id === v.outfit);
}
export function validateCharacterRecipe(value: unknown): CharacterRecipe | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v).sort().join(',');
  if (v.version === 1) {
    // v1 migration: defaults render identically to the original art.
    if (keys !== v1Keys || !validBase(v)) return null;
    return {
      ...defaultCharacterRecipe,
      name: v.name as string, type: v.type as string, expression: v.expression as string,
      hair: v.hair as string, palette: v.palette as string, outfit: v.outfit as string,
      accessory: v.accessory as string, pose: v.pose as string, animation: v.animation as string,
    };
  }
  if (v.version !== 2 || (keys !== v2Keys && keys !== v2KeysNew) || !validBase(v)) return null;
  if (!characterSkinTones.some(s => s.id === v.skin) || !characterHairColors.some(c => c.id === v.hairColor)
    || !inList(characterEyes, v.eyes) || !inList(characterMouths, v.mouth) || !inList(characterBlush, v.blush)
    || !inList(characterEars, v.ears) || !inList(characterTails, v.tail) || !inList(characterShoes, v.shoes)
    || !inList(characterProps, v.prop) || !inList(characterScenes, v.scene) || !inList(characterFrames, v.frame)
    || !inList(characterAuras, v.aura)
    || (keys === v2KeysNew && (!inList(characterSpeeds, v.speed) || !inList(characterTextStyles, v.textStyle)))) return null;
  return {
    version: 2, name: v.name as string, type: v.type as string, expression: v.expression as string,
    hair: v.hair as string, palette: v.palette as string, outfit: v.outfit as string,
    accessory: v.accessory as string, pose: v.pose as string, animation: v.animation as string,
    skin: v.skin as string, hairColor: v.hairColor as string, eyes: v.eyes as string,
    mouth: v.mouth as string, blush: v.blush as string, ears: v.ears as string,
    tail: v.tail as string, shoes: v.shoes as string, prop: v.prop as string,
    scene: v.scene as string, frame: v.frame as string, aura: v.aura as string,
    speed: keys === v2KeysNew ? v.speed as string : 'normal',
    textStyle: keys === v2KeysNew ? v.textStyle as string : 'classic',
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
  if ('favourite' in v && typeof v.favourite !== 'boolean') return null;
  const recipe = validateCharacterRecipe(v.recipe);
  return recipe ? {
    version: 1, kind: 'character', artifactId: v.artifactId, createdAt: v.createdAt,
    updatedAt: v.updatedAt, recipe, ...(v.favourite ? { favourite: true } : {}),
  } : null;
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
export function toggleFavouriteCharacter(artifactId: string): CharacterArtifact {
  const artifacts = readArtifacts();
  const index = artifacts.findIndex(a => a.artifactId === artifactId);
  if (index < 0) throw new Error('This character is no longer in your library.');
  const next = { ...artifacts[index] };
  if (next.favourite) delete next.favourite; else next.favourite = true;
  artifacts[index] = next;
  writeArtifacts(artifacts);
  return next;
}
export function snapshotCharacter(artifact: CharacterArtifact): CharacterSnapshot {
  return { artifactId: artifact.artifactId, recipe: { ...artifact.recipe } };
}

// --- Designer helpers -------------------------------------------------------
const pick = <T,>(list: readonly T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
export function randomCharacterRecipe(rng: () => number = Math.random, keepName?: string): CharacterRecipe {
  return {
    version: 2, name: keepName && characterNames.includes(keepName) ? keepName : pick(characterNames, rng),
    type: pick(characterTypes, rng), expression: pick(characterExpressions, rng),
    hair: pick(characterHair, rng), palette: pick(characterPalettes, rng).id,
    outfit: pick(characterOutfits, rng).id, accessory: pick(characterAccessories, rng),
    pose: pick(characterPoses, rng), animation: pick(characterAnimations, rng),
    skin: pick(characterSkinTones, rng).id, hairColor: pick(characterHairColors, rng).id,
    eyes: pick(characterEyes, rng), mouth: pick(characterMouths, rng), blush: pick(characterBlush, rng),
    ears: pick(characterEars, rng), tail: pick(characterTails, rng), shoes: pick(characterShoes, rng),
    prop: pick(characterProps, rng), scene: pick(characterScenes, rng),
    frame: pick(characterFrames, rng), aura: pick(characterAuras, rng),
    speed: pick(characterSpeeds, rng), textStyle: pick(characterTextStyles, rng),
  };
}
export function randomCharacterName(rng: () => number = Math.random): string { return pick(characterNames, rng); }
// Collectible feel: deterministic style rarity from the exact combination.
export function characterRarity(recipe: CharacterRecipe): { tier: string; stars: number } {
  const key = [recipe.type, recipe.expression, recipe.hair, recipe.palette, recipe.outfit, recipe.accessory,
    recipe.skin, recipe.hairColor, recipe.eyes, recipe.mouth, recipe.ears, recipe.tail, recipe.prop,
    recipe.scene, recipe.frame, recipe.aura].join('|');
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const roll = hash % 100;
  return roll >= 95 ? { tier: 'Legendary', stars: 5 } : roll >= 82 ? { tier: 'Epic', stars: 4 }
    : roll >= 55 ? { tier: 'Rare', stars: 3 } : { tier: 'Common', stars: 2 };
}
export function characterStyleTags(recipe: CharacterRecipe): string[] {
  const tag = (id: string) => id.replace(/-/g, ' ');
  return [tag(recipe.type), tag(recipe.outfit), recipe.scene === 'palette' ? tag(recipe.palette) : tag(recipe.scene),
    ...(recipe.prop !== 'none' ? [tag(recipe.prop)] : []), ...(recipe.aura !== 'none' ? [tag(recipe.aura)] : [])].slice(0, 4);
}
export const characterCombinationCount =
  characterTypes.length * characterExpressions.length * characterHair.length * characterPalettes.length
  * characterOutfits.length * characterAccessories.length * characterPoses.length * characterAnimations.length
  * characterSkinTones.length * characterHairColors.length * characterEyes.length * characterMouths.length
  * characterBlush.length * characterEars.length * characterTails.length * characterShoes.length
  * characterProps.length * characterScenes.length * characterFrames.length * characterAuras.length
  * characterSpeeds.length * characterTextStyles.length;
