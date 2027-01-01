import { useEffect, useRef, useState } from 'react';
import { content, getPatterns, resolvePattern } from '../../src/content.mjs';
import { addPost, addReply, getPosts, removeOwnPost, toggleLike, presets } from './localStore';
import type { Post, Preset } from './localStore';
import { Art } from './Art';
import registry from '../../content/kpop-registry.v1.json';

const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function Scene({ text, artId, preset, paused = false }: { text: string; artId: string; preset: Preset; paused?: boolean }) {
  return <div className={`scene preset-${preset}${paused ? ' paused' : ''}`}><div className="scene-bg"/><div className="scene-sparkles" aria-hidden="true">✦ ✧ ✺ ✦ ✧</div><div className="scene-art"><Art id={artId}/></div><p className="scene-caption">{text.split(' ').map((word, i) => <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>{word} </span>)}</p></div>;
}
export default function MemeComposer() {
  const topics = content.topics;
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'home' | 'create' | 'mine'>('home');
  const [filter, setFilter] = useState('all');
  const [topicSearch, setTopicSearch] = useState('');
  const [artSearch, setArtSearch] = useState('');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [error, setError] = useState('');
  const [topicId, setTopicId] = useState(topics[0].id);
  const [patternId, setPatternId] = useState(topics[0].patterns[0].id);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [artId, setArtId] = useState(topics[0].art[0]);
  const [preset, setPreset] = useState<Preset>('zoom');
  const [step, setStep] = useState(0);
  const touch = useRef<number | null>(null);
  const suppressTap = useRef(false);
  const wheel = useRef(0);
  const lastLikeTouch = useRef(0);
  const likeTouch = useRef<{ x: number; y: number } | null>(null);
  const topic = topics.find(t => t.id === topicId)!;
  const patterns = getPatterns(content.version, topicId) ?? [];
  const pattern = patterns.find(p => p.id === patternId);
  const group = choices.group ?? pattern?.slots.find(s => s.id === 'group')?.choices[0]?.id;
  const selected = Object.fromEntries((pattern?.slots ?? []).map(slot => [slot.id, (slot.id === 'member' ? (slot.choices.find(c => c.id === choices.member && c.groupId === group)?.id ?? slot.choices.find(c => c.groupId === group && c.id.endsWith('-group'))?.id ?? slot.choices.find(c => c.groupId === group)?.id) : (choices[slot.id] ?? slot.choices[0]?.id)) ?? '']));
  const effectiveArt = topicId === 'kpop' ? selected.member : artId;
  const artOptions = topicId === 'kpop'
    ? (pattern?.slots.find(slot => slot.id === 'member')?.choices ?? []).map(choice => ({ id: choice.id, name: registry.artworks.find(art => art.artId === choice.id)?.depicts ?? choice.text, groupId: choice.groupId }))
    : topic.art.map(id => ({ id, name: label(id), groupId: undefined }));
  const matchingArt = artOptions.filter(option => {
    const groupName = registry.groups.find(item => item.id === option.groupId)?.name ?? '';
    const query = artSearch.trim().toLocaleLowerCase();
    return query ? `${option.name} ${groupName}`.toLocaleLowerCase().includes(query) : topicId !== 'kpop' || option.groupId === group;
  });
  const preview = pattern ? resolvePattern(content.version, topicId, patternId, selected) : null;
  const visible = [...posts].sort((a,b) => b.createdAt - a.createdAt).filter(p => (view !== 'mine' || !p.seeded) && (filter === 'all' || p.topicId === filter));
  const current = visible[Math.min(index, Math.max(0, visible.length - 1))];
  function refresh() { setPosts(getPosts()); }
  useEffect(() => { try { refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your garden.'); } }, []);
  function perform(action: () => void) { try { action(); refresh(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } }
  function move(delta: number) { setIndex(i => Math.max(0, Math.min(visible.length - 1, i + delta))); setReplyOpen(false); }
  useEffect(() => { function key(e: KeyboardEvent) { if (view === 'create' || replyOpen || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); } } window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  function changeTopic(id: string) { const next = topics.find(t => t.id === id)!; setTopicId(id); setPatternId(next.patterns[0].id); setChoices({}); setArtId(next.art[0]); }
  function navigate(next: 'home' | 'create' | 'mine') { setView(next); setFilter('all'); setIndex(0); setReplyOpen(false); if (next === 'create') setStep(0); }
  return <main className="app">
    {error && <div className="error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {view === 'create' ? <section className="wizard"><header><button onClick={() => navigate('home')} aria-label="Close create">×</button><div><small>YOUR LITTLE IDEA</small><h1>Make a meme</h1></div><span>{step + 1} / 4</span></header>
      <div className="wizard-body">
      {step === 0 && <><h2>Pick a topic</h2><p>What’s growing today?</p><div className="chips">{topics.map(t => <button key={t.id} aria-pressed={topicId === t.id} onClick={() => changeTopic(t.id)}>{t.label}</button>)}</div></>}
      {step === 1 && <><h2>Build your sentence</h2><div className="chips">{patterns.map((p, i) => <button key={p.id} aria-pressed={patternId === p.id} onClick={() => { setPatternId(p.id); setChoices({}); }}>Idea {i+1}: {p.template.replace(/\{([^}]+)\}/g, '___')}</button>)}</div>{pattern?.slots.map(slot => <div className="slot" key={slot.id}><h3>Choose {label(slot.id).toLowerCase()}</h3><div className="chips">{slot.choices.filter(choice => slot.id !== 'member' || !group || choice.groupId === group).map(choice => <button key={choice.id} aria-pressed={selected[slot.id] === choice.id} onClick={() => setChoices(c => ({ ...c, [slot.id]: choice.id, ...(slot.id === 'group' ? { member: '' } : {}) }))}>{choice.text}</button>)}</div></div>)}</>}
      {step === 2 && <><h2>Choose your art & motion</h2><label>Search illustrations <input type="search" value={artSearch} onChange={e => setArtSearch(e.target.value)} /></label><div className="art-choices">{matchingArt.map(option => <button key={option.id} aria-pressed={effectiveArt === option.id} onClick={() => { setArtId(option.id); if (topicId === 'kpop' && option.groupId) setChoices(c => ({ ...c, group: option.groupId!, member: option.id })); }}><Art id={option.id}/>{option.name}</button>)}</div>{matchingArt.length === 0 && <p>No illustrations found.</p>}<h3>Animation</h3><div className="chips">{presets.map(p => <button key={p} aria-pressed={preset === p} onClick={() => setPreset(p)}>{label(p)}</button>)}</div><div className="preview-stage" aria-label="Animation preview"><Scene key={`${preset}-${artId}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused}/></div></>}
      {step === 3 && <><h2>Your preview</h2><div className="preview-stage"><Scene key={`${preset}-${artId}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused}/></div><button className="motion-toggle" onClick={() => setPaused(!paused)}>{paused ? 'Play motion' : 'Pause motion'}</button></>}
      </div><footer>{step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}{step < 3 ? <button className="primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="primary" disabled={!preview} onClick={() => perform(() => { addPost({ version: content.version, topicId, patternId, choices: selected, artId: effectiveArt }, preset); setView('home'); setFilter('all'); setIndex(0); })}>Post to garden</button>}</footer></section> : <>
      {current ? <section className="feed-stage" aria-label={`Meme ${Math.min(index + 1, visible.length)} of ${visible.length}`} onTouchStart={e => { suppressTap.current = false; touch.current = (e.target as HTMLElement).closest('.stage-tap') ? e.touches[0].clientY : null; }} onTouchEnd={e => { if (touch.current !== null) { const d = touch.current - e.changedTouches[0].clientY; if (Math.abs(d) > 50) { suppressTap.current = true; move(d > 0 ? 1 : -1); } touch.current = null; } }} onWheel={e => { if (Math.abs(e.deltaY) > 20 && Date.now() - wheel.current > 600) { wheel.current = Date.now(); move(e.deltaY > 0 ? 1 : -1); } }}>
        <div className="stage-tap" onClick={() => { if (suppressTap.current) { suppressTap.current = false; return; } move(1); }} aria-hidden="true"><Scene key={current.postId} text={current.text} artId={current.artId} preset={current.animation?.preset ?? 'zoom'} paused={paused || replyOpen}/></div>
        <header className="feed-top"><strong>✿ <span>Meme Garden</span></strong><label><span className="sr-only">Filter by topic</span><select value={filter} onChange={e => { setFilter(e.target.value); setIndex(0); }}><option value="all">All topics</option>{topics.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label><button onClick={() => setPaused(!paused)} aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? '▶' : 'Ⅱ'}</button></header>
        <div className="topic-picker"><label><span className="sr-only">Search topics and artists</span><input type="search" aria-label="Search topics and artists" placeholder="Search topics and artists" value={topicSearch} onChange={e => setTopicSearch(e.target.value)} /></label><div className="topic-filters" aria-label="Topics">{[{id: 'all', label: 'All'}, ...topics].filter(t => t.label.toLocaleLowerCase().includes(topicSearch.trim().toLocaleLowerCase())).map(t => <button key={t.id} aria-pressed={filter === t.id} onClick={() => { setFilter(t.id); setIndex(0); setTopicSearch(''); }}>{t.label}</button>)}{topicSearch.trim() && [...registry.groups.flatMap(g => [g.name, ...g.members]), ...registry.solos.map(s => s.name)].filter(name => name.toLocaleLowerCase().includes(topicSearch.trim().toLocaleLowerCase())).map(name => <button key={name} onClick={() => { setFilter('kpop'); setIndex(0); setTopicSearch(''); }}>{name}</button>)}</div></div>
        <div className="post-meta"><strong>{current.seeded ? '✿ Garden inspiration' : '✿ Your meme'}</strong><span>{label(current.topicId)} · {current.seeded ? 'Fictional example' : 'Only on this device'}</span></div>
        <div className="side-actions"><button aria-label="Previous meme" disabled={index === 0} onClick={() => move(-1)}>⌃<small>Previous</small></button><button aria-label={current.liked ? 'Unlike meme' : 'Like meme'} aria-pressed={current.liked} onTouchStart={e => { const t = e.touches[0]; likeTouch.current = { x: t.clientX, y: t.clientY }; }} onTouchCancel={() => { likeTouch.current = null; }} onTouchEnd={e => { e.stopPropagation(); const start = likeTouch.current; const end = e.changedTouches[0]; likeTouch.current = null; if (!start || !end || Math.hypot(end.clientX - start.x, end.clientY - start.y) > 10) return; lastLikeTouch.current = Date.now(); perform(() => toggleLike(current.postId)); }} onClick={e => { if (e.detail !== 0 && Date.now() - lastLikeTouch.current < 700) return; perform(() => toggleLike(current.postId)); }}>{current.liked ? '♥' : '♡'}<small>{current.likeCount}</small></button><button aria-label="Replies" onClick={() => setReplyOpen(true)}>☷<small>{current.replies.length}</small></button>{!current.seeded && <button aria-label="Remove your meme" onClick={() => perform(() => { removeOwnPost(current.postId); setIndex(i => Math.max(0, i - 1)); })}>×<small>Remove</small></button>}<button aria-label="Next meme" disabled={index >= visible.length - 1} onClick={() => move(1)}>⌄<small>Next</small></button></div>
      </section> : <section className="empty"><h1>{view === 'mine' ? 'Your garden is waiting' : 'No memes here yet'}</h1><p>Make a little something for this device.</p><button onClick={() => navigate('create')}>Create a meme</button></section>}
      {replyOpen && current && <div className="sheet-backdrop" onClick={() => setReplyOpen(false)}><section className="sheet" role="dialog" aria-modal="true" aria-label="Replies" onClick={e => e.stopPropagation()}><header><h2>Replies</h2><button onClick={() => setReplyOpen(false)} aria-label="Close replies">×</button></header>{current.replies.map((r,i) => <p key={i}>✿ {r.text}</p>)}<h3>Pick a reply</h3><div className="chips">{content.replies.filter(r => !current.replies.some(reply => reply.reactionId === r.id)).map(r => <button key={r.id} onClick={() => perform(() => { addReply(current.postId, r.id); setReplyOpen(false); })}>{r.text}</button>)}</div></section></div>}
      <nav className="bottom-nav" aria-label="Main navigation"><button aria-current={view === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>⌂<small>Home</small></button><button className="create-nav" onClick={() => navigate('create')}>＋<small>Create</small></button><button aria-current={view === 'mine' ? 'page' : undefined} onClick={() => navigate('mine')}>❀<small>My memes</small></button></nav>
    </>}
  </main>;
}
