import { useEffect, useMemo, useState } from 'react';
import { Art } from './Art';
import { CharacterArt } from './CharacterArt';
import { mascotPresets, snapshotCharacter } from './characters';
import type { CharacterArtifact } from './characters';
import { castName, celebrityArt, petArt } from './templates';
import type { CastSnapshot } from './templates';
import { defaultStoryCast, getStory, storyScripts, STORY_BEAT_MS } from './stories';
import type { StoryRecipe, StoryScript } from './stories';

function CastArt({ cast, animated = false }: { cast: CastSnapshot; animated?: boolean }) {
  if (cast.kind === 'own') return <CharacterArt recipe={cast.character.recipe} animated={animated} />;
  const mascot = mascotPresets.find(m => m.id === cast.artId);
  if (mascot) return <CharacterArt recipe={mascot.recipe} animated={animated} />;
  return <Art id={cast.artId} />;
}

/** CapCut-style animated story: split-screen cast, typing indicator,
 * beat-synced bubbles with karaoke word highlight, sticker reactions,
 * Ken Burns zoom on the speaker, slide/zoom/flash transitions, progress
 * dots, tap to advance, replay at the end. Original design. */
export function StoryScene({ recipe, paused = false }: { recipe: StoryRecipe; paused?: boolean }) {
  const script = getStory(recipe.storyId)!;
  const [beat, setBeat] = useState(0);
  const [typing, setTyping] = useState(true);
  const reduced = useMemo(() => typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  const done = beat >= script.beats.length - 1 && !typing;
  useEffect(() => { setBeat(0); setTyping(true); }, [recipe.storyId]);
  useEffect(() => {
    if (paused || reduced) { setTyping(false); return; }
    if (typing) {
      const t = setTimeout(() => setTyping(false), 550);
      return () => clearTimeout(t);
    }
    if (beat >= script.beats.length - 1) return;
    const t = setTimeout(() => { setBeat(b => b + 1); setTyping(true); }, STORY_BEAT_MS - 550);
    return () => clearTimeout(t);
  }, [beat, typing, paused, reduced, script.beats.length]);
  const current = script.beats[beat];
  const shown = script.beats.slice(0, beat + (typing ? 0 : 1));
  function advance() {
    if (done) { setBeat(0); setTyping(true); return; }
    if (typing) setTyping(false);
    else if (beat < script.beats.length - 1) { setBeat(beat + 1); setTyping(true); }
  }
  return <div className={`scene story-scene${paused ? ' paused' : ''}`} onClick={advance}
    role="button" aria-label={`${script.title} animated story — tap to ${done ? 'replay' : 'advance'}`}>
    <div className="scene-bg" />
    <div className="story-cast">
      {script.roles.map(role => {
        const cast = recipe.cast[role.id];
        const speaking = current.role === role.id && !typing;
        return <figure key={role.id} className={`story-actor${speaking ? ' speaking kenburns' : ''}`}>
          <CastArt cast={cast} animated={speaking && !paused} />
          <figcaption>{castName(cast)}</figcaption>
        </figure>;
      })}
    </div>
    <div className="story-bubbles" aria-live="polite">
      {shown.slice(-3).map((bBeat, i, arr) => {
        const isCurrent = i === arr.length - 1;
        const side = script.roles.findIndex(r => r.id === bBeat.role) % 2 === 0 ? 'left' : 'right';
        return <div key={`${beat}-${i}`} className={`story-bubble side-${side}${isCurrent ? ` current trans-${bBeat.transition}` : ''}`}>
          <small>{castName(recipe.cast[bBeat.role])}</small>
          <p>{isCurrent && !reduced
            ? bBeat.text.split(' ').map((word, wi) =>
              <span key={wi} className="karaoke" style={{ animationDelay: `${wi * 0.16}s` }}>{word} </span>)
            : bBeat.text}</p>
          {isCurrent && bBeat.reaction && <span className="story-sticker" aria-hidden="true">{bBeat.reaction}</span>}
        </div>;
      })}
      {typing && !paused && <div className="story-typing" aria-hidden="true"><span /><span /><span /></div>}
    </div>
    <div className="story-progress" aria-hidden="true">
      {script.beats.map((_, i) => <span key={i} className={i < beat || (i === beat && !typing) ? 'on' : ''} />)}
    </div>
    {done && <button className="story-replay" aria-label="Replay story"
      onClick={e => { e.stopPropagation(); setBeat(0); setTyping(true); }}>↺ Replay</button>}
    <p className="template-fictional">Fictional story · fan scene</p>
  </div>;
}

export function StoryComposer({ myCharacters, musicPicker, onPost, onBack }: {
  myCharacters: CharacterArtifact[];
  musicPicker: React.ReactNode;
  onPost: (script: StoryScript, cast: Record<string, CastSnapshot>) => void;
  onBack: () => void;
}) {
  const [script, setScript] = useState<StoryScript>(storyScripts[0]);
  const [cast, setCast] = useState<Record<string, CastSnapshot>>(() => defaultStoryCast(storyScripts[0]));
  const [activeRole, setActiveRole] = useState(storyScripts[0].roles[0].id);
  const [source, setSource] = useState<'mascot' | 'own' | 'celebrity' | 'pet'>('mascot');
  const preview: StoryRecipe = {
    version: '1', topicId: script.topic, storyId: script.id, cast,
    artId: script.roles.map(r => cast[r.id]).find(c => c.kind !== 'own')?.artId ?? 'cat',
  };
  function pick(next: StoryScript) {
    setScript(next); setCast(defaultStoryCast(next)); setActiveRole(next.roles[0].id);
  }
  const castOptions: { key: string; label: string; value: CastSnapshot; art: React.ReactNode }[] =
    source === 'mascot' ? mascotPresets.map(m => ({
      key: m.id, label: m.name,
      value: { kind: 'own', character: snapshotCharacter({ version: 1, kind: 'character', artifactId: m.artifactId, createdAt: 0, updatedAt: 0, recipe: m.recipe }) },
      art: <CharacterArt recipe={m.recipe} />,
    })) : source === 'own' ? myCharacters.map(a => ({
      key: a.artifactId, label: a.recipe.name,
      value: { kind: 'own', character: snapshotCharacter(a) },
      art: <CharacterArt recipe={a.recipe} />,
    })) : source === 'celebrity' ? celebrityArt.slice(0, 24).map(a => ({
      key: a.id, label: a.name, value: { kind: 'celebrity', artId: a.id }, art: <Art id={a.id} />,
    })) : petArt.map(a => ({
      key: a.id, label: a.name, value: { kind: 'pet', artId: a.id },
      art: <CastArt cast={{ kind: 'pet', artId: a.id }} />,
    }));
  return <section className="story-composer" aria-label="Story post">
    <header><button className="back-button" onClick={onBack} aria-label="Back to Create">‹ Create</button>
      <h1>📖 Story post</h1></header>
    <p>Pick a funny anecdote, cast it, add music. Beats auto-play in the feed.</p>
    <div className="chips chip-rail" aria-label="Story scripts">
      {storyScripts.map(s => <button key={s.id} aria-pressed={script.id === s.id} onClick={() => pick(s)}>
        {s.title} · {s.topicLabel}</button>)}
    </div>
    <div className="story-preview"><StoryScene key={script.id + JSON.stringify(cast)} recipe={preview} /></div>
    <h3>Cast each role</h3>
    <div className="chips" aria-label="Roles">
      {script.roles.map(role => <button key={role.id} aria-pressed={activeRole === role.id}
        onClick={() => setActiveRole(role.id)}>{role.label}: {castName(cast[role.id])}</button>)}
    </div>
    <div className="chips" aria-label="Cast source">
      {(['mascot', 'own', 'celebrity', 'pet'] as const).map(s =>
        <button key={s} aria-pressed={source === s} onClick={() => setSource(s)}>
          {s === 'own' ? 'My characters' : s === 'celebrity' ? 'Celebrities' : s === 'pet' ? 'Pets & pals' : 'Mascots'}</button>)}
    </div>
    {source === 'own' && myCharacters.length === 0
      ? <p>No characters yet — cast a mascot, or make one in Characters.</p>
      : <div className="art-choices">{castOptions.map(option =>
        <button key={option.key} aria-label={`Cast ${option.label}`}
          onClick={() => setCast(c => ({ ...c, [activeRole]: option.value }))}>
          {option.art}{option.label}</button>)}</div>}
    {musicPicker}
    <button className="primary story-post-btn" onClick={() => onPost(script, cast)}>Post story to garden</button>
  </section>;
}
