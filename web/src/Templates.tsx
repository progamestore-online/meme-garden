import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Art } from './Art';
import { CharacterArt } from './CharacterArt';
import { snapshotCharacter } from './characters';
import type { CharacterArtifact } from './characters';
import {
  castName, celebrityArt, defaultCast, defaultLines, getTemplate, makeTemplateRecipe,
  petArt, stepText, templateCategories, templates,
} from './templates';
import type { CastSnapshot, Template, TemplateRecipe } from './templates';
import { getLibraryRecord } from './kpopLibrary';

function CastArt({ cast, animated = false }: { cast: CastSnapshot; animated?: boolean }) {
  return cast.kind === 'own'
    ? <CharacterArt recipe={cast.character.recipe} animated={animated} />
    : <Art id={cast.artId} />;
}

export function TemplateScene({ recipe, paused = false, compact = false }: { recipe: TemplateRecipe; paused?: boolean; compact?: boolean }) {
  const template = getTemplate(recipe.templateId)!;
  const [stepIndex, setStepIndex] = useState(0);
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    if (paused || reduced) return;
    const step = template.steps[stepIndex];
    const timer = setTimeout(() => setStepIndex(i => (i + 1) % template.steps.length), template.beatMs * step.beats);
    return () => clearTimeout(timer);
  }, [stepIndex, paused, reduced, template]);
  const shown = reduced ? template.steps.length - 1 : stepIndex;
  const step = template.steps[shown];
  const history = template.steps.slice(0, shown).filter(s => s.layout === 'chat' || step.layout === 'chat');
  return <div className={`scene template-scene theme-${template.theme}${paused ? ' paused' : ''}${compact ? ' compact' : ''}`}
    aria-label={`${template.title} animated template scene`}>
    <div className="scene-bg" />
    <div className="template-effect" key={step.id} aria-hidden="true">{step.effect}</div>
    <div className="template-cast">
      {template.slots.map((slot, i) => {
        const cast = recipe.cast[slot.id];
        const speaking = step.slotId === slot.id || step.slotId === null;
        return <figure key={slot.id} className={`template-actor pos-${i}${speaking ? ' speaking' : ''}${step.layout === 'center' && step.slotId === slot.id ? ' centre' : ''}`}>
          <CastArt cast={cast} animated={speaking && !paused} />
          <figcaption>{castName(cast)}</figcaption>
        </figure>;
      })}
    </div>
    {history.length > 0 && <div className="template-chat-history" aria-hidden="true">
      {history.slice(-2).map(s => <p key={s.id}>{s.slotId ? `${castName(recipe.cast[s.slotId])}: ` : ''}{stepText(template, recipe, s)}</p>)}
    </div>}
    <div className={`template-bubble layout-${step.layout}`} key={`${step.id}-${recipe.lines[step.id]}`} role="status">
      {step.slotId && <small>{castName(recipe.cast[step.slotId])}</small>}
      <p>{stepText(template, recipe, step)}</p>
    </div>
    <div className="template-progress" aria-hidden="true">
      {template.steps.map((s, i) => <span key={s.id} className={i <= shown ? 'on' : ''} />)}
    </div>
    <p className="template-fictional">Fictional fan scene · fan art</p>
  </div>;
}

type Source = 'celebrity' | 'pet' | 'own';
export function Templates({ myCharacters, initial, onPost, onDesignNew, onClose, musicPicker }: {
  myCharacters: CharacterArtifact[];
  initial?: TemplateRecipe | null;
  onPost: (recipe: TemplateRecipe) => void;
  onDesignNew: () => void;
  onClose: () => void;
  musicPicker?: ReactNode;
}) {
  const [category, setCategory] = useState('all');
  const [template, setTemplate] = useState<Template | null>(initial ? getTemplate(initial.templateId) ?? null : null);
  const [cast, setCast] = useState<Record<string, CastSnapshot>>(initial?.cast ?? {});
  const [lines, setLines] = useState<Record<string, string>>(initial?.lines ?? {});
  const [activeSlot, setActiveSlot] = useState<string | null>(null);
  const [source, setSource] = useState<Source>('celebrity');
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const groups = useMemo(() => [...new Set(celebrityArt.map(a => a.group))], []);
  const stars = celebrityArt.filter(a =>
    (group === 'all' || a.group === group)
    && `${a.name} ${a.group}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));

  function open(next: Template) {
    setTemplate(next); setCast(defaultCast(next)); setLines(defaultLines(next));
    setActiveSlot(next.slots[0].id); setSource(next.slots[0].kind === 'pet' ? 'pet' : 'celebrity'); setPaused(false);
  }
  if (!template) {
    return <section className="templates" aria-label="Post templates">
      <header><button onClick={onClose} aria-label="Close templates">×</button>
        <div><small>ANIMATED SCENES • CAST YOUR FAVOURITES</small><h1>Templates</h1></div></header>
      <p>Pick a scene, substitute the cast from celebrities, pets or your own characters, choose the lines, post.</p>
      {musicPicker}
      <div className="chips" aria-label="Template category">
        <button aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All</button>
        {templateCategories.map(c => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}
      </div>
      <div className="template-grid">
        {templates.filter(t => category === 'all' || t.category === category).map(t => {
          const preview = makeTemplateRecipe(t, defaultCast(t), defaultLines(t));
          return <article key={t.id} className="template-card">
            <div className="template-card-preview"><TemplateScene recipe={preview} compact /></div>
            <h2>{t.title}</h2><p>{t.category} · {t.slots.length} cast · {t.steps.length} beats</p>
            <button className="primary" onClick={() => open(t)}>Use template</button>
          </article>;
        })}
      </div>
    </section>;
  }
  const recipe = makeTemplateRecipe(template, cast, lines);
  const slot = template.slots.find(s => s.id === activeSlot) ?? template.slots[0];
  return <section className="templates" aria-label={`Cast ${template.title}`}>
    <header><button onClick={() => setTemplate(null)} aria-label="Back to templates">‹</button>
      <div><small>{template.category.toUpperCase()} TEMPLATE • FICTIONAL FAN SCENE</small><h1>{template.title}</h1></div></header>
    <div className="template-preview-stage">
      <TemplateScene key={replay} recipe={recipe} paused={paused} />
    </div>
    <div className="template-controls">
      <button onClick={() => setPaused(!paused)}>{paused ? 'Play scene' : 'Pause scene'}</button>
      <button onClick={() => { setReplay(r => r + 1); setPaused(false); }}>Replay</button>
    </div>
    <h2>Cast the roles</h2>
    <div className="chips" aria-label="Cast slots">
      {template.slots.map(s => <button key={s.id} aria-pressed={slot.id === s.id}
        onClick={() => { setActiveSlot(s.id); setSource(cast[s.id]?.kind ?? 'celebrity'); }}>
        {s.role}: {cast[s.id] ? castName(cast[s.id]) : '—'}</button>)}
    </div>
    <div className="chips" aria-label="Cast source">
      <button aria-pressed={source === 'celebrity'} onClick={() => setSource('celebrity')}>Celebrities</button>
      <button aria-pressed={source === 'pet'} onClick={() => setSource('pet')}>Pets &amp; pals</button>
      <button aria-pressed={source === 'own'} onClick={() => setSource('own')}>My characters</button>
    </div>
    {source === 'celebrity' && <>
      <label>Search celebrities <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Member or group" /></label>
      <div className="chips" aria-label="Group filter">
        <button aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All groups</button>
        {groups.map(g => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      <div className="art-choices template-cast-choices">
        {stars.map(a => <button key={a.id} aria-pressed={cast[slot.id]?.kind === 'celebrity' && (cast[slot.id] as { artId?: string }).artId === a.id}
          onClick={() => setCast(c => ({ ...c, [slot.id]: { kind: 'celebrity', artId: a.id } }))}>
          <Art id={a.id} />{a.name}<small>{a.group}</small></button>)}
      </div>
      {stars.length === 0 && <p>No celebrities found.</p>}
    </>}
    {source === 'pet' && <div className="art-choices template-cast-choices">
      {petArt.map(a => <button key={a.id} aria-pressed={cast[slot.id]?.kind === 'pet' && (cast[slot.id] as { artId?: string }).artId === a.id}
        onClick={() => setCast(c => ({ ...c, [slot.id]: { kind: 'pet', artId: a.id } }))}>
        <Art id={a.id} />{a.name}</button>)}
    </div>}
    {source === 'own' && <>
      {myCharacters.length ? <div className="art-choices template-cast-choices">
        {myCharacters.map(a => <button key={a.artifactId}
          aria-pressed={cast[slot.id]?.kind === 'own' && (cast[slot.id] as { character?: { artifactId: string } }).character?.artifactId === a.artifactId}
          onClick={() => setCast(c => ({ ...c, [slot.id]: { kind: 'own', character: snapshotCharacter(a) } }))}>
          <CharacterArt recipe={a.recipe} />{a.recipe.name}</button>)}
      </div> : <p>No characters yet — design your own 2D character, then cast them here.</p>}
      <button className="primary" onClick={onDesignNew}>Design a new character</button>
    </>}
    <h2>Choose the lines</h2>
    {template.steps.map((step, i) => <div className="slot" key={step.id}>
      <h3>Beat {i + 1}{step.slotId ? ` · ${castName(cast[step.slotId])}` : ' · finale'}</h3>
      <div className="chips">
        {step.quizChoices
          ? step.quizChoices.map(id => <button key={id} aria-pressed={lines[step.id] === id}
              onClick={() => setLines(l => ({ ...l, [step.id]: id }))}>{getLibraryRecord(id)?.question ?? id}</button>)
          : step.lines.map(line => <button key={line.id} aria-pressed={lines[step.id] === line.id}
              onClick={() => setLines(l => ({ ...l, [step.id]: line.id }))}>{line.text}</button>)}
      </div>
    </div>)}
    {musicPicker}
    <footer className="template-footer">
      <button onClick={() => setTemplate(null)}>Back</button>
      <button className="primary" onClick={() => onPost(recipe)}>Post template meme</button>
    </footer>
  </section>;
}
