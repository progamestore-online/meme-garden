import { Icon } from './Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Art } from './Art';
import { CharacterArt } from './CharacterArt';
import { snapshotCharacter } from './characters';
import type { CharacterArtifact } from './characters';
import {
  castName, celebrityArt, defaultCast, defaultLines, filterTemplates, getTemplate, makeTemplateRecipe,
  petArt, stepText, subcategoriesFor, templateCategories, templates,
} from './templates';
import type { TemplateSort } from './templates';
import type { CastSnapshot, Template, TemplateRecipe } from './templates';
import { getLibraryRecord } from './kpopLibrary';
import { ExportSheet } from './ExportSheetLazy';
import { templateExportPayload } from './templates';
import { useArtContrast } from './contrast';
import { buyUnlock, equipUnlock, getUnlockable, getWallet } from './rewards';

function CastArt({ cast, animated = false }: { cast: CastSnapshot; animated?: boolean }) {
  return cast.kind === 'own'
    ? <CharacterArt recipe={cast.character.recipe} animated={animated} />
    : <Art id={cast.artId} />;
}

export function TemplateScene({ recipe, paused = false, compact = false }: { recipe: TemplateRecipe; paused?: boolean; compact?: boolean }) {
  const template = getTemplate(recipe.templateId)!;
  const [stepIndex, setStepIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(!compact);
  useEffect(() => {
    if (!compact || !rootRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => setInView(entries[0].isIntersecting), { threshold: 0.15 });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [compact]);
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    if (paused || reduced || !inView) return;
    const step = template.steps[stepIndex];
    const timer = setTimeout(() => setStepIndex(i => (i + 1) % template.steps.length), template.beatMs * step.beats);
    return () => clearTimeout(timer);
  }, [stepIndex, paused, reduced, template, inView]);
  const shown = reduced && compact ? template.steps.length - 1 : stepIndex % template.steps.length;
  const contrastArt = Object.values(recipe.cast).find(c => c.kind === 'celebrity');
  const contrast = useArtContrast(contrastArt && contrastArt.kind === 'celebrity' ? contrastArt.artId : undefined);
  const step = template.steps[shown];
  const history = template.steps.slice(0, shown).filter(s => s.layout === 'chat' || step.layout === 'chat');
  return <div ref={rootRef} className={`scene template-scene theme-${template.theme}${paused || !inView ? ' paused' : ''}${compact ? ' compact' : ''}`}
    onClick={reduced && !compact ? () => setStepIndex(i => (i + 1) % template.steps.length) : undefined}
    aria-label={`${template.title} animated template scene${reduced && !compact ? ' — tap to advance' : ''}`}>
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
    <div className={`template-bubble layout-${step.layout}`} key={`${step.id}-${recipe.lines[step.id]}`} role={compact ? undefined : 'status'}
      style={{ background: contrast.mode === 'dark-text' ? 'rgba(255,253,245,.96)' : '#fffdf5', color: '#263444' }}>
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
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
export function Templates({ myCharacters, initial, onPost, onDesignNew, onClose, musicPicker, musicId }: {
  myCharacters: CharacterArtifact[];
  initial?: TemplateRecipe | null;
  onPost: (recipe: TemplateRecipe) => void;
  onDesignNew: () => void;
  onClose: () => void;
  musicPicker?: ReactNode;
  musicId?: string | null;
}) {
  const [category, setCategory] = useState('all');
  const [subcategory, setSubcategory] = useState('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [sort, setSort] = useState<TemplateSort>('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const draft = (() => { if (initial) return null;
    try { const raw = sessionStorage.getItem('meme-garden-template-draft');
      const parsed = raw ? JSON.parse(raw) as TemplateRecipe : null;
      return parsed && getTemplate(parsed.templateId) ? parsed : null;
    } catch { return null; } })();
  const restored = initial ?? draft;
  const [template, setTemplate] = useState<Template | null>(restored ? getTemplate(restored.templateId) ?? null : null);
  const [cast, setCast] = useState<Record<string, CastSnapshot>>(restored?.cast ?? {});
  const [lines, setLines] = useState<Record<string, string>>(restored?.lines ?? {});
  const [activeSlot, setActiveSlot] = useState<string | null>(null);
  const [source, setSource] = useState<Source>('celebrity');
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [wallet, setWallet] = useState(getWallet);
  const [badgeMessage, setBadgeMessage] = useState('');
  const groups = useMemo(() => [...new Set(celebrityArt.map(a => a.group))], []);
  const stars = celebrityArt.filter(a =>
    (group === 'all' || a.group === group)
    && fold(`${a.name} ${a.group}`).includes(fold(search.trim())));

  function open(next: Template) {
    setTemplate(next); setCast(defaultCast(next)); setLines(defaultLines(next));
    setActiveSlot(next.slots[0].id); setSource(next.slots[0].kind === 'pet' ? 'pet' : 'celebrity'); setPaused(false); setSearch(''); setGroup('all');
  }
  if (!template) {
    return <section className="templates" aria-label="Post templates">
      <header><button onClick={onClose} aria-label="Close templates">×</button>
        <div><small>ANIMATED SCENES • CAST YOUR FAVOURITES</small><h1>Templates</h1></div></header>
      <p className="templates-intro">Pick a scene, cast your favourites, post.</p>
      <div className="template-badge-shop" aria-label="Template badges">
        <span><Icon name="coin" size={18} /> {wallet.balance}</span>
        {['template-badge-star', 'template-badge-crown'].map(id => {
          const item = getUnlockable(id)!;
          const owned = wallet.unlocks.includes(id);
          const equipped = wallet.equipped['template-badge'] === id;
          return <button key={id} aria-pressed={equipped} onClick={() => {
            if (owned) { setWallet(equipUnlock('template-badge', equipped ? null : id)); setBadgeMessage(equipped ? `${item.title} unequipped.` : `${item.title} equipped.`); return; }
            const result = buyUnlock(id); setWallet(result.wallet);
            setBadgeMessage(result.ok ? `Unlocked ${item.title}!` : `${item.title} costs ${item.cost} coins — need ${result.needed} more. Answer quiz posts!`);
          }}><Icon name={id === 'template-badge-crown' ? 'crown' : 'star'} size={16} /> {id === 'template-badge-crown' ? 'Crown badge' : 'Star badge'}{owned ? (equipped ? ' · equipped' : ' · equip') : ` · ${item.cost}`}</button>;
        })}
      </div>
      {badgeMessage && <p className="wallet-message" role="status">{badgeMessage}</p>}
      {musicPicker}
      <div className="filter-bar">
        <div className="template-selectors">
          <input type="search" aria-label="Search templates" value={templateSearch}
            onChange={e => setTemplateSearch(e.target.value)} placeholder="Search templates…" />
          <select value={sort} onChange={e => setSort(e.target.value as TemplateSort)} aria-label="Sort templates">
            <option value="featured">Featured</option><option value="newest">Newest</option><option value="az">A–Z</option>
          </select>
          <button type="button" className="filter-toggle" aria-expanded={filtersOpen}
            aria-label={`Template type filter${subcategory !== 'all' ? `: ${subcategory}` : ''}`}
            onClick={() => setFiltersOpen(o => !o)}>
            {subcategory === 'all' ? 'Type' : subcategory} {filtersOpen ? '▴' : '▾'}
          </button>
        </div>
        <div className="chips selector-chips chip-rail" aria-label="Template category">
          <button aria-pressed={category === 'all'} onClick={() => { setCategory('all'); setSubcategory('all'); }}>All ({templates.length})</button>
          {templateCategories.map(c => <button key={c} aria-pressed={category === c}
            onClick={() => { setCategory(c); setSubcategory('all'); }}>{c} ({templates.filter(t => t.category === c).length})</button>)}
        </div>
        {filtersOpen && <div className="chips selector-chips chip-rail" aria-label="Template subcategory">
          <button aria-pressed={subcategory === 'all'} onClick={() => setSubcategory('all')}>All types</button>
          {subcategoriesFor(category).map(s => <button key={s} aria-pressed={subcategory === s}
            onClick={() => setSubcategory(s)}>{s}</button>)}
        </div>}
      </div>
      {(() => { const shown = filterTemplates(category, subcategory, templateSearch, sort); return <>
      <p className="template-count" role="status">{shown.length} {shown.length === 1 ? 'template' : 'templates'}</p>
      {shown.length === 0
        ? <div className="characters-empty"><p>No templates match that search.</p>
            <button className="primary" onClick={() => { setCategory('all'); setSubcategory('all'); setTemplateSearch(''); }}>Clear filters</button></div>
        : <div className="template-grid">
        {shown.map(t => {
          const preview = makeTemplateRecipe(t, defaultCast(t), defaultLines(t));
          return <article key={t.id} className="template-card">
            <div className="template-card-preview"><TemplateScene recipe={preview} compact />
              {wallet.equipped['template-badge'] && <span className="template-badge owned-badge"><Icon name={wallet.equipped['template-badge'] === 'template-badge-crown' ? 'crown' : 'star'} size={14} /></span>}
              {t.isNew && <span className="template-badge new">NEW</span>}
              {t.featured && <span className="template-badge hot"><Icon name="flame" size={14} /> Hot</span>}
            </div>
            <h2>{t.title}</h2><p>{t.category} · {t.subcategory} · {t.slots.length} cast · {t.steps.length} beats</p>
            <button className="primary" onClick={() => open(t)}>Use template</button>
          </article>;
        })}
      </div>}
      </>; })()}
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
      <button onClick={() => setExporting(true)}>Export / share scene</button>
    </div>
    <h2>Cast the roles</h2>
    <div className="chips" aria-label="Cast slots">
      {template.slots.map(s => <button key={s.id} aria-pressed={slot.id === s.id}
        onClick={() => { setActiveSlot(s.id); const kind = cast[s.id]?.kind ?? 'celebrity';
          setSource(s.kind === 'pet' && kind === 'celebrity' ? 'pet' : s.kind === 'celebrity' && kind === 'pet' ? 'celebrity' : kind); }}>
        {s.role}: {cast[s.id] ? castName(cast[s.id]) : '—'}</button>)}
    </div>
    <div className="chips" aria-label="Cast source">
      <button aria-pressed={source === 'celebrity'} disabled={slot.kind === 'pet'} onClick={() => setSource('celebrity')}>Celebrities</button>
      <button aria-pressed={source === 'pet'} disabled={slot.kind === 'celebrity'} onClick={() => setSource('pet')}>Mascots &amp; pals</button>
      <button aria-pressed={source === 'own'} onClick={() => setSource('own')}>My characters</button>
    </div>
    {slot.kind !== 'any' && <p className="music-note">This role takes {slot.kind === 'pet' ? 'a mascot, pet or your own character' : 'a celebrity or your own character'}.</p>}
    {source === 'celebrity' && <>
      <label>Search celebrities <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Member or group" /></label>
      <div className="chips chip-rail" aria-label="Group filter">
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
      <button className="primary" onClick={() => {
        try { sessionStorage.setItem('meme-garden-template-draft', JSON.stringify(recipe)); } catch { /* best effort */ }
        onDesignNew(); }}>Design a new character</button>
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
      <button className="primary" onClick={() => {
        try { sessionStorage.removeItem('meme-garden-template-draft'); } catch { /* best effort */ }
        onPost(recipe); }}>Post template meme</button>
    </footer>
    <ExportSheet payload={exporting ? templateExportPayload(recipe, musicId) : null} onClose={() => setExporting(false)} />
  </section>;
}
