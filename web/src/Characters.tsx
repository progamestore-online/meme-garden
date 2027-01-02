import { useEffect, useState } from 'react';
import {
  characterAccessories, characterAnimations, characterExpressions, characterHair, characterNames,
  characterOutfits, characterPalettes, characterPoses, characterTypes, createCharacter,
  defaultCharacterRecipe, deleteCharacter, duplicateCharacter, listCharacters, updateCharacter,
} from './characters';
import type { CharacterArtifact, CharacterRecipe } from './characters';
import { CharacterArt } from './CharacterArt';
import type { Post } from './localStore';

const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const dimensions: { key: keyof CharacterRecipe; title: string; options: { id: string; label: string }[] }[] = [
  { key: 'type', title: 'Character type', options: characterTypes.map(id => ({ id, label: label(id) })) },
  { key: 'expression', title: 'Face', options: characterExpressions.map(id => ({ id, label: label(id) })) },
  { key: 'hair', title: 'Hair', options: characterHair.map(id => ({ id, label: label(id) })) },
  { key: 'palette', title: 'Colours', options: characterPalettes.map(p => ({ id: p.id, label: p.label })) },
  { key: 'outfit', title: 'Outfit', options: characterOutfits.map(o => ({ id: o.id, label: o.label })) },
  { key: 'accessory', title: 'Accessory', options: characterAccessories.map(id => ({ id, label: label(id) })) },
  { key: 'pose', title: 'Pose', options: characterPoses.map(id => ({ id, label: label(id) })) },
  { key: 'animation', title: 'Animation', options: characterAnimations.map(id => ({ id, label: label(id) })) },
];

export function Characters({ posts, onUse, onShowPosts }: {
  posts: Post[];
  onUse: (artifact: CharacterArtifact) => void;
  onShowPosts: (artifact: CharacterArtifact) => void;
}) {
  const [characters, setCharacters] = useState<CharacterArtifact[] | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<CharacterRecipe | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [namePage, setNamePage] = useState(0);
  function refresh() {
    try { setCharacters(listCharacters()); setError(''); }
    catch (e) { setCharacters([]); setError(e instanceof Error ? e.message : 'Your characters could not be loaded.'); }
  }
  useEffect(refresh, []);
  function perform(action: () => void) {
    try { action(); refresh(); setMenuId(null); setConfirmDeleteId(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
  }
  function startCreate() {
    setEditingId(null);
    setDraft({ ...defaultCharacterRecipe, name: characterNames[Math.floor(Math.random() * characterNames.length)] });
  }
  function startEdit(artifact: CharacterArtifact) {
    setEditingId(artifact.artifactId); setDraft({ ...artifact.recipe }); setMenuId(null);
    setNamePage(Math.max(0, Math.floor(characterNames.indexOf(artifact.recipe.name) / 8)));
  }
  function save() {
    if (!draft) return;
    perform(() => {
      if (editingId) updateCharacter(editingId, draft); else createCharacter(draft);
      setDraft(null); setEditingId(null);
    });
  }
  const nameOptions = characterNames.slice(namePage * 8, namePage * 8 + 8);
  return <section className="characters" aria-label="My characters">
    <header><small>PRIVATE • SAVED LOCALLY ON THIS DEVICE</small><h1>My characters</h1>
      <p>Your collectible characters for recurring memes. They live only in this browser or installed app on this device.</p></header>
    {error && <div className="error inline" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {draft ? <div className="character-editor">
      <div className="character-preview"><CharacterArt recipe={draft} animated /><strong>{draft.name}</strong></div>
      <h2>{editingId ? 'Edit character' : 'Create a character'}</h2>
      <h3>Name</h3>
      <div className="chips">{nameOptions.map(name => <button key={name} aria-pressed={draft.name === name} onClick={() => setDraft({ ...draft, name })}>{name}</button>)}
        <button onClick={() => setNamePage(p => (p + 1) % Math.ceil(characterNames.length / 8))}>More names</button></div>
      {dimensions.map(dim => <div key={dim.key}><h3>{dim.title}</h3>
        <div className="chips">{dim.options.map(option => <button key={option.id} aria-pressed={draft[dim.key] === option.id}
          onClick={() => setDraft({ ...draft, [dim.key]: option.id })}>{option.label}</button>)}</div></div>)}
      <div className="character-actions">
        <button onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</button>
        <button className="primary" onClick={save}>{editingId ? 'Save changes' : 'Save character'}</button>
      </div>
    </div> : characters === null ? <p role="status">Loading your characters…</p>
      : characters.length === 0 ? <div className="characters-empty">
          <p>No characters yet. Create one and reuse it in your memes again and again.</p>
          <button className="primary" onClick={startCreate}>＋ Create your first character</button>
        </div>
      : <>
        <div className="character-grid">
          <button className="character-card create-card" onClick={startCreate}><span aria-hidden="true">＋</span><strong>New character</strong></button>
          {characters.map(artifact => {
            const postCount = posts.filter(p => p.character?.artifactId === artifact.artifactId
              || Object.values(p.template?.cast ?? {}).some(c => c.kind === 'own' && c.character.artifactId === artifact.artifactId)).length;
            return <article className="character-card" key={artifact.artifactId}>
              <button className="character-open" onClick={() => startEdit(artifact)} aria-label={`Edit ${artifact.recipe.name}`}>
                <CharacterArt recipe={artifact.recipe} /><strong>{artifact.recipe.name}</strong>
                <small>{postCount} {postCount === 1 ? 'post' : 'posts'}</small>
              </button>
              <button className="character-menu-button" aria-label={`More actions for ${artifact.recipe.name}`}
                aria-expanded={menuId === artifact.artifactId}
                onClick={() => { setMenuId(menuId === artifact.artifactId ? null : artifact.artifactId); setConfirmDeleteId(null); }}>•••</button>
              {menuId === artifact.artifactId && <div className="character-menu">
                <button onClick={() => onUse(artifact)}>Use in meme</button>
                <button onClick={() => onShowPosts(artifact)}>View their posts</button>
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
  </section>;
}
