import { Icon } from './Icon';
import { useEffect, useState } from 'react';
import {
  characterAccessories, characterAnimations, characterAuras, characterBlush, characterEars,
  characterExpressions, characterEyes, characterFrames, characterHair, characterHairColors,
  characterMouths, characterNames, characterOutfits, characterPalettes, characterPoses,
  characterProps, characterRarity, characterScenes, characterShoes, characterSkinTones,
  characterSpeeds, characterStyleTags, characterTails, characterTextStyles, characterTypes, createCharacter, defaultCharacterRecipe,
  deleteCharacter, duplicateCharacter, listCharacters, randomCharacterName, randomCharacterRecipe,
  toggleFavouriteCharacter, updateCharacter,
} from './characters';
import type { CharacterArtifact, CharacterRecipe } from './characters';
import { CharacterArt } from './CharacterArt';
import type { Post } from './localStore';
import { ExportSheet } from './ExportSheetLazy';
import { buyUnlock, getWallet, unlockForOption } from './rewards';
import type { Wallet } from './rewards';
import type { ExportPayload } from './exporter';

const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
type Option = { id: string; label: string; swatch?: string };
type Dimension = { key: keyof CharacterRecipe; title: string; options: Option[] };
const plain = (list: readonly string[]): Option[] => list.map(id => ({ id, label: label(id) }));
const tabs: { id: string; title: string; dimensions: Dimension[] }[] = [
  { id: 'character', title: 'Character', dimensions: [
    { key: 'type', title: 'Character type', options: plain(characterTypes) },
  ] },
  { id: 'face', title: 'Face', dimensions: [
    { key: 'expression', title: 'Expression', options: plain(characterExpressions) },
    { key: 'eyes', title: 'Eyes', options: plain(characterEyes) },
    { key: 'mouth', title: 'Mouth', options: plain(characterMouths) },
    { key: 'blush', title: 'Blush', options: plain(characterBlush) },
    { key: 'skin', title: 'Skin / fur colour', options: characterSkinTones.map(s => ({ id: s.id, label: s.label, swatch: s.color || undefined })) },
  ] },
  { id: 'hair', title: 'Hair', dimensions: [
    { key: 'hair', title: 'Hair style', options: plain(characterHair) },
    { key: 'hairColor', title: 'Hair colour', options: characterHairColors.map(c => ({ id: c.id, label: c.label, swatch: c.color || undefined })) },
    { key: 'ears', title: 'Ears & extras', options: plain(characterEars) },
    { key: 'tail', title: 'Tail', options: plain(characterTails) },
  ] },
  { id: 'outfit', title: 'Outfit', dimensions: [
    { key: 'outfit', title: 'Outfit', options: characterOutfits.map(o => ({ id: o.id, label: o.label, swatch: o.color })) },
    { key: 'shoes', title: 'Shoes', options: plain(characterShoes) },
    { key: 'accessory', title: 'Accessory', options: plain(characterAccessories) },
    { key: 'prop', title: 'Held prop', options: plain(characterProps) },
  ] },
  { id: 'scene', title: 'Scene', dimensions: [
    { key: 'palette', title: 'Colours', options: characterPalettes.map(p => ({ id: p.id, label: p.label, swatch: p.bg })) },
    { key: 'scene', title: 'Background scene', options: plain(characterScenes) },
    { key: 'frame', title: 'Card frame', options: plain(characterFrames) },
    { key: 'aura', title: 'Aura', options: plain(characterAuras) },
    { key: 'pose', title: 'Pose', options: plain(characterPoses) },
    { key: 'animation', title: 'Animation', options: plain(characterAnimations) },
    { key: 'speed', title: 'Animation speed', options: plain(characterSpeeds) },
    { key: 'textStyle', title: 'Name text style', options: plain(characterTextStyles) },
  ] },
];

export function Characters({ posts, onUse, onShowPosts }: {
  posts: Post[];
  onUse: (artifact: CharacterArtifact) => void;
  onShowPosts: (artifact: CharacterArtifact) => void;
}) {
  const [characters, setCharacters] = useState<CharacterArtifact[] | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<CharacterRecipe | null>(null);
  const [history, setHistory] = useState<CharacterRecipe[]>([]);
  const [tab, setTab] = useState('character');
  const [sort, setSort] = useState<'all' | 'favourites' | 'recent'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [namePage, setNamePage] = useState(0);
  const [exportPayload, setExportPayload] = useState<ExportPayload | null>(null);
  const [wallet, setWallet] = useState<Wallet>(() => getWallet());
  const [shopMessage, setShopMessage] = useState('');
  function refresh() {
    try { setCharacters(listCharacters()); setError(''); }
    catch (e) { setCharacters([]); setError(e instanceof Error ? e.message : 'Your characters could not be loaded.'); }
  }
  useEffect(refresh, []);
  function perform(action: () => void) {
    try { action(); refresh(); setMenuId(null); setConfirmDeleteId(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
  }
  function openDraft(recipe: CharacterRecipe, editId: string | null) {
    setEditingId(editId); setDraft(recipe); setHistory([]); setTab('character'); setMenuId(null);
    setNamePage(Math.max(0, Math.floor(characterNames.indexOf(recipe.name) / 8)));
  }
  function startCreate() {
    openDraft({ ...defaultCharacterRecipe, name: randomCharacterName() }, null);
  }
  function change(next: CharacterRecipe) {
    if (!draft) return;
    setHistory(h => [...h.slice(-29), draft]);
    setDraft(next);
  }
  function save() {
    if (!draft) return;
    perform(() => {
      if (editingId) updateCharacter(editingId, draft); else createCharacter(draft);
      setDraft(null); setEditingId(null);
    });
  }
  const nameOptions = characterNames.slice(namePage * 8, namePage * 8 + 8);
  const visible = (characters ?? [])
    .filter(c => sort !== 'favourites' || c.favourite)
    .slice()
    .sort((a, b) => sort === 'recent' ? b.updatedAt - a.updatedAt
      : sort === 'all' ? Number(b.favourite ?? false) - Number(a.favourite ?? false) : 0);
  const rarity = draft ? characterRarity(draft) : null;
  return <section className={`characters${draft ? ' designer-open' : ''}`} aria-label="My characters">
    <header><small>PRIVATE • SAVED LOCALLY ON THIS DEVICE</small><h1>My characters</h1>
      <p>Your collectible characters for recurring memes.</p></header>
    {error && <div className="error inline" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {draft ? <div className="character-editor">
      <div className="character-preview">
        <CharacterArt recipe={draft} animated />
        <strong className={`text-style-${draft.textStyle}`}>{draft.name}</strong>
        <span className={`rarity rarity-${rarity!.tier.toLowerCase()}`}>{'★'.repeat(rarity!.stars)} {rarity!.tier}</span>
        <span className="style-tags">{characterStyleTags(draft).map(t => <em key={t}>{t}</em>)}</span>
      </div>
      <h2>{editingId ? 'Edit character' : 'Create a character'}</h2>
      <div className="designer-tabs" role="tablist" aria-label="Designer sections">
        {tabs.map(t => <button key={t.id} role="tab" aria-selected={tab === t.id}
          aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.title}</button>)}
      </div>
      <div className="designer-panel">
      <div className="designer-tools">
        <button onClick={() => change({ ...defaultCharacterRecipe, name: draft.name })}>Reset</button>
        <button onClick={() => change({ ...draft, name: randomCharacterName() })}><Icon name="dice" size={18} /> New name</button>
        <button onClick={() => setExportPayload({
          title: draft.name, subtitle: 'My character card',
          caption: `${draft.name} · ${'★'.repeat(rarity!.stars)} ${rarity!.tier}`,
          actors: [{ name: draft.name, character: draft }],
          details: [characterStyleTags(draft).join(' · ')],
          filename: `meme-garden-${draft.name}`,
        })}>Export / share card</button>
      </div>
      {characters && characters.length > 0 && <div className="designer-copy">
        <h3>Copy a look</h3>
        <div className="chips">{characters.map(c => <button key={c.artifactId}
          aria-label={`Copy look of ${c.recipe.name}`}
          onClick={() => change({ ...c.recipe, name: draft.name })}>{c.recipe.name}</button>)}</div>
      </div>}
      {tab === 'character' && <>
        <p className="music-note">Plush Bunny, Bow Kitty, Sea Sponge and friends are original Meme Garden mascots.</p>
        <h3>Name</h3>
        <div className="chips">{nameOptions.map(name => <button key={name} aria-pressed={draft.name === name} onClick={() => change({ ...draft, name })}>{name}</button>)}
          <button onClick={() => setNamePage(p => (p + 1) % Math.ceil(characterNames.length / 8))}>More names</button></div>
      </>}
      {shopMessage && <p className="wallet-message" role="status">{shopMessage}</p>}
      <p className="music-note">🪙 {wallet.balance} coins — locked cosmetics unlock with quiz coins. Earn more in ❓ Quiz posts.</p>
      {tabs.find(t => t.id === tab)!.dimensions.map(dim => <div key={dim.key}><h3>{dim.title}</h3>
        <div className="chips option-grid">{dim.options.map(option => {
          const gate = unlockForOption(dim.key, option.id);
          const locked = !!gate && !wallet.unlocks.includes(gate.id) && draft[dim.key] !== option.id;
          return <button key={option.id} className={locked ? 'locked-option' : undefined}
          aria-label={`${dim.title}: ${option.label}${locked ? `, locked, unlock for ${gate!.cost} coins` : ''}`} aria-pressed={draft[dim.key] === option.id}
          onClick={() => {
            if (!locked) { change({ ...draft, [dim.key]: option.id }); return; }
            const result = buyUnlock(gate!.id); setWallet(result.wallet);
            if (result.ok) { setShopMessage(`Unlocked ${gate!.title} for ${gate!.cost} 🪙!`); change({ ...draft, [dim.key]: option.id }); }
            else setShopMessage(`🔒 ${gate!.title} costs ${gate!.cost} 🪙 — you need ${result.needed} more. Answer quiz posts to earn coins!`);
          }}>
          {option.swatch && <span className="swatch" style={{ background: option.swatch }} aria-hidden="true" />}
          {option.label}{locked ? ` 🔒 ${gate!.cost}🪙` : ''}</button>; })}</div></div>)}
      </div>
      <div className="character-actions">
        <button onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</button>
        <button onClick={() => { const next = randomCharacterRecipe(Math.random, draft.name);
          for (const key of ['frame', 'aura', 'accessory'] as const) {
            const gate = unlockForOption(key, next[key]);
            if (gate && !wallet.unlocks.includes(gate.id)) next[key] = key === 'frame' ? 'none' : key === 'aura' ? 'none' : 'none';
          }
          change(next); }}>Randomise</button>
        <button disabled={history.length === 0} onClick={() => {
          setDraft(history[history.length - 1]); setHistory(history.slice(0, -1));
        }}>↩ Undo</button>
        <button className="primary" onClick={save}>{editingId ? 'Save changes' : 'Save character'}</button>
      </div>
    </div> : characters === null ? <p role="status">Loading your characters…</p>
      : characters.length === 0 ? <div className="characters-empty">
          <p>No characters yet. Create one and reuse it in your memes again and again.</p>
          <button className="primary" onClick={startCreate}>Create your first character</button>
        </div>
      : <>
        <div className="chips sort-chips chip-rail" aria-label="Sort characters">
          {([['all', 'All'], ['favourites', 'Favourites'], ['recent', 'Recent']] as const).map(([id, text]) =>
            <button key={id} aria-pressed={sort === id} onClick={() => setSort(id)}>{text}</button>)}
        </div>
        {visible.length === 0 && <p>No favourite characters yet. Tap the star on a character to favourite it.</p>}
        <div className="character-grid">
          <button className="character-card create-card" onClick={startCreate}><span aria-hidden="true"><Icon name="plus" size={30} /></span><strong>New character</strong></button>
          {visible.map(artifact => {
            const postCount = posts.filter(p => p.character?.artifactId === artifact.artifactId
              || Object.values(p.template?.cast ?? {}).some(c => c.kind === 'own' && c.character.artifactId === artifact.artifactId)).length;
            const r = characterRarity(artifact.recipe);
            return <article className="character-card" key={artifact.artifactId}>
              <button className="character-open" onClick={() => openDraft({ ...artifact.recipe }, artifact.artifactId)} aria-label={`Edit ${artifact.recipe.name}`}>
                <CharacterArt recipe={artifact.recipe} /><strong className={`text-style-${artifact.recipe.textStyle}`}>{artifact.recipe.name}</strong>
                <span className={`rarity rarity-${r.tier.toLowerCase()}`}>{'★'.repeat(r.stars)} {r.tier}</span>
                <span className="style-tags">{characterStyleTags(artifact.recipe).map(t => <em key={t}>{t}</em>)}</span>
                <small>{postCount} {postCount === 1 ? 'post' : 'posts'}</small>
              </button>
              <button className="character-fav" aria-label={`${artifact.favourite ? 'Unfavourite' : 'Favourite'} ${artifact.recipe.name}`}
                aria-pressed={!!artifact.favourite}
                onClick={() => perform(() => toggleFavouriteCharacter(artifact.artifactId))}><Icon name="star" filled={!!artifact.favourite} /></button>
              <button className="character-menu-button" aria-label={`More actions for ${artifact.recipe.name}`}
                aria-expanded={menuId === artifact.artifactId}
                onClick={() => { setMenuId(menuId === artifact.artifactId ? null : artifact.artifactId); setConfirmDeleteId(null); }}>•••</button>
              {menuId === artifact.artifactId && <div className="character-menu">
                <button onClick={() => onUse(artifact)}>Use in meme</button>
                <button onClick={() => { setMenuId(null); setExportPayload({
                  title: artifact.recipe.name, subtitle: 'My character card',
                  caption: `${artifact.recipe.name} · ${'★'.repeat(r.stars)} ${r.tier}`,
                  actors: [{ name: artifact.recipe.name, character: artifact.recipe }],
                  details: [characterStyleTags(artifact.recipe).join(' · ')],
                  filename: `meme-garden-${artifact.recipe.name}`,
                }); }}>Export / share card</button>
                <button onClick={() => onShowPosts(artifact)}>View their posts</button>
                <button onClick={() => openDraft({ ...artifact.recipe, name: randomCharacterName() }, null)}>Copy look</button>
                <button onClick={() => perform(() => duplicateCharacter(artifact.artifactId))}>Duplicate</button>
                {confirmDeleteId === artifact.artifactId
                  ? <button className="danger" onClick={() => perform(() => deleteCharacter(artifact.artifactId))}>Confirm delete</button>
                  : <button className="danger" onClick={() => setConfirmDeleteId(artifact.artifactId)}>Delete</button>}
              </div>}
              <button className="primary character-use" onClick={() => onUse(artifact)}>Use in meme</button>
            </article>;
          })}
        </div>
      </>}
    <ExportSheet payload={exportPayload} onClose={() => setExportPayload(null)} />
  </section>;
}
