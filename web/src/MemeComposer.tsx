import { useEffect, useRef, useState } from 'react';
import { content, getPatterns, resolvePattern } from '../../src/content.mjs';
import { addLibraryPost, addPost, addReply, addTemplatePost, getPosts, removeOwnPost, toggleLike, presets } from './localStore';
import { filterLibrary, getLibraryScore, isCorrect, libraryCardText, libraryCounts, libraryGroups, recordLibraryAnswer } from './kpopLibrary';
import type { LibraryRecord, LibraryType } from './kpopLibrary';
import type { Post, Preset } from './localStore';
import { Art } from './Art';
import { Characters } from './Characters';
import { CharacterArt } from './CharacterArt';
import { listCharacters, snapshotCharacter } from './characters';
import type { CharacterArtifact, CharacterSnapshot } from './characters';
import registry from '../../content/kpop-registry.v1.json';
import { Templates, TemplateScene } from './Templates';
import type { TemplateRecipe } from './templates';
import { MusicPicker } from './MusicPicker';
import { playMusic, stopMusic } from './music';

const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function Scene({ text, artId, preset, paused = false, character }: { text: string; artId: string; preset: Preset; paused?: boolean; character?: CharacterSnapshot }) {
  return <div className={`scene preset-${preset}${paused ? ' paused' : ''}`}><div className="scene-bg"/><div className="scene-sparkles" aria-hidden="true">✦ ✧ ✺ ✦ ✧</div><div className="scene-art">{character ? <CharacterArt recipe={character.recipe} animated /> : <Art id={artId}/>}</div><p className="scene-caption">{text.split(' ').map((word, i) => <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>{word} </span>)}</p></div>;
}

const TYPE_LABELS: Record<LibraryType, string> = { fact: 'Did you know', quiz: 'Quiz', trivia: 'Trivia', joke: 'Fan jokes' };
function Library({ onPost, musicId, setMusicId }: { onPost: (record: LibraryRecord) => void; musicId: string | null; setMusicId: (id: string | null) => void }) {
  const [type, setType] = useState<LibraryType | 'all'>('all');
  const [groupId, setGroupId] = useState('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(getLibraryScore);
  const cards = filterLibrary(type, groupId);
  const card = cards[Math.min(cardIndex, Math.max(0, cards.length - 1))];
  const groupName = (id: string) => registry.groups.find(g => g.id === id)?.name ?? id.toUpperCase();
  function choose(nextType: LibraryType | 'all', nextGroup: string) { setType(nextType); setGroupId(nextGroup); setCardIndex(0); setPicked(null); }
  function answer(choiceIndex: number) {
    if (!card || picked !== null) return;
    setPicked(choiceIndex);
    setScore(recordLibraryAnswer(card, choiceIndex));
  }
  return <section className="library" aria-label="K-pop knowledge library">
    <header><small>SOURCED • LOCAL ONLY</small><h1>K-pop library</h1>
      <p>{libraryCounts.fact} facts · {libraryCounts.quiz} quizzes · {libraryCounts.trivia} trivia · {libraryCounts.joke} fan jokes</p>
      <p aria-label="Quiz score">Score: {score.correct} / {score.answered} answered</p><MusicPicker value={musicId} onChange={setMusicId}/></header>
    <div className="chips" aria-label="Card type">
      <button aria-pressed={type === 'all'} onClick={() => choose('all', groupId)}>All</button>
      {(Object.keys(TYPE_LABELS) as LibraryType[]).map(item => <button key={item} aria-pressed={type === item} onClick={() => choose(item, groupId)}>{TYPE_LABELS[item]} ({libraryCounts[item]})</button>)}
    </div>
    <div className="chips" aria-label="Group">
      <button aria-pressed={groupId === 'all'} onClick={() => choose(type, 'all')}>All groups</button>
      {libraryGroups.map(id => <button key={id} aria-pressed={groupId === id} onClick={() => choose(type, id)}>{groupName(id)}</button>)}
    </div>
    {card ? <article className="library-card" key={card.id}>
      <div className="library-art"><Art id={card.artId}/></div>
      <p className="library-kind">{TYPE_LABELS[card.type]} · {groupName(card.groupId)}{card.type === 'joke' ? ' · fictional fan joke' : ''}</p>
      <h2>{libraryCardText(card)}</h2>
      {(card.type === 'quiz' || card.type === 'trivia') && <div className="library-choices">
        {card.choices?.map((choice, i) => <button key={choice} disabled={picked !== null}
          className={picked === null ? '' : i === card.answerIndex ? 'correct' : i === picked ? 'wrong' : ''}
          aria-pressed={picked === i} onClick={() => answer(i)}>{choice}</button>)}
      </div>}
      {picked !== null && card.explanation && <p className="library-reveal" role="status">{isCorrect(card, picked) ? '✿ Correct! ' : 'Not quite. '}{card.explanation}</p>}
      {card.type === 'joke' && <p className="library-note">{card.note}</p>}
      {card.sourceUrl && <p className="library-source">Source: <a href={card.sourceUrl} target="_blank" rel="noreferrer">official page</a> · reviewed {card.reviewedAt}</p>}
      <div className="library-actions">
        <button onClick={() => { setCardIndex(i => Math.max(0, i - 1)); setPicked(null); }} disabled={cardIndex === 0}>Previous card</button>
        <span>{Math.min(cardIndex + 1, cards.length)} / {cards.length}</span>
        <button onClick={() => { setCardIndex(i => Math.min(cards.length - 1, i + 1)); setPicked(null); }} disabled={cardIndex >= cards.length - 1}>Next card</button>
        <button className="primary" onClick={() => onPost(card)}>Post this card</button>
      </div>
    </article> : <p>No cards for this filter yet.</p>}
  </section>;
}

export default function MemeComposer() {
  const topics = content.topics;
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'home' | 'create' | 'mine' | 'library' | 'characters' | 'templates'>('home');
  const [myCharacters, setMyCharacters] = useState<CharacterArtifact[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterArtifact | null>(null);
  const [characterFilter, setCharacterFilter] = useState<{ artifactId: string; name: string } | null>(null);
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
  const [remix, setRemix] = useState<TemplateRecipe | null>(null);
  const [musicId, setMusicId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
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
  const visible = [...posts].sort((a,b) => b.createdAt - a.createdAt).filter(p => (view !== 'mine' || !p.seeded) && (filter === 'all' || p.topicId === filter) && (!characterFilter || p.character?.artifactId === characterFilter.artifactId));
  const current = visible[Math.min(index, Math.max(0, visible.length - 1))];
  function refresh() { setPosts(getPosts()); try { setMyCharacters(listCharacters()); } catch { setMyCharacters([]); } }
  useEffect(() => { try { refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your garden.'); } }, []);
  function perform(action: () => void) { try { action(); refresh(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } }
  function move(delta: number) { setIndex(i => Math.max(0, Math.min(visible.length - 1, i + delta))); setReplyOpen(false); }
  useEffect(() => { function key(e: KeyboardEvent) { if (view === 'create' || replyOpen || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); } } window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  function changeTopic(id: string) { const next = topics.find(t => t.id === id)!; setTopicId(id); setPatternId(next.patterns[0].id); setChoices({}); setArtId(next.art[0]); }
  useEffect(() => {
    if (soundOn && view !== 'create' && view !== 'templates' && current?.music && !paused && !replyOpen) playMusic(current.music.clipId);
    else if (view !== 'create' && view !== 'templates') stopMusic();
  }, [soundOn, view, current?.postId, current?.music?.clipId, paused, replyOpen]);
  function navigate(next: 'home' | 'create' | 'mine' | 'library' | 'characters' | 'templates') { setView(next); setFilter('all'); setCharacterFilter(null); setIndex(0); setReplyOpen(false); if (next === 'create') setStep(0); refresh(); }
  const nav = (currentView: string) => <nav className="bottom-nav" aria-label="Main navigation"><button aria-current={currentView === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>⌂<small>Home</small></button><button aria-current={currentView === 'library' ? 'page' : undefined} onClick={() => navigate('library')}>✿<small>Library</small></button><button className="create-nav" onClick={() => navigate('create')}>＋<small>Create</small></button><button aria-current={currentView === 'characters' ? 'page' : undefined} onClick={() => navigate('characters')}>☺<small>Characters</small></button><button aria-current={currentView === 'mine' ? 'page' : undefined} onClick={() => navigate('mine')}>❀<small>My memes</small></button></nav>;
  return <main className="app">
    {error && <div className="error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {view === 'templates' ? <><Templates musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>}  key={remix ? `remix-${remix.templateId}` : 'gallery'} myCharacters={myCharacters} initial={remix} onClose={() => navigate('home')} onDesignNew={() => navigate('characters')} onPost={recipe => perform(() => { addTemplatePost(recipe, 'pop', musicId); setRemix(null); setView('home'); setFilter('all'); setIndex(0); })} />{nav('templates')}</> : view === 'characters' ? <><Characters posts={posts} onUse={artifact => { setSelectedCharacter(artifact); setPreset(artifact.recipe.animation as Preset); setView('create'); setStep(0); }} onShowPosts={artifact => { setCharacterFilter({ artifactId: artifact.artifactId, name: artifact.recipe.name }); setFilter('all'); setIndex(0); setView('home'); }} />{nav('characters')}</> : view === 'library' ? <><Library musicId={musicId} setMusicId={setMusicId} onPost={record => perform(() => { addLibraryPost(record.id, 'pop', musicId); setView('home'); setFilter('kpop'); setIndex(0); })}/>{nav('library')}</> : view === 'create' ? <section className="wizard"><header><button onClick={() => navigate('home')} aria-label="Close create">×</button><div><small>YOUR LITTLE IDEA</small><h1>Make a meme</h1></div><span>{step + 1} / 4</span></header>
      <div className="wizard-body">
      {step === 0 && <><h2>Start from a template</h2><p>Animated conversations and scenes — cast celebrities, pets or your own characters.</p><button className="primary" onClick={() => { setRemix(null); navigate('templates'); }}>Browse templates</button><h2>Or pick a topic</h2><p>What’s growing today?</p><div className="chips">{topics.map(t => <button key={t.id} aria-pressed={topicId === t.id} onClick={() => changeTopic(t.id)}>{t.label}</button>)}</div></>}
      {step === 1 && <><h2>Build your sentence</h2><div className="chips">{patterns.map((p, i) => <button key={p.id} aria-pressed={patternId === p.id} onClick={() => { setPatternId(p.id); setChoices({}); }}>Idea {i+1}: {p.template.replace(/\{([^}]+)\}/g, '___')}</button>)}</div>{pattern?.slots.map(slot => <div className="slot" key={slot.id}><h3>Choose {label(slot.id).toLowerCase()}</h3><div className="chips">{slot.choices.filter(choice => slot.id !== 'member' || !group || choice.groupId === group).map(choice => <button key={choice.id} aria-pressed={selected[slot.id] === choice.id} onClick={() => setChoices(c => ({ ...c, [slot.id]: choice.id, ...(slot.id === 'group' ? { member: '' } : {}) }))}>{choice.text}</button>)}</div></div>)}</>}
      {step === 2 && <><h2>Choose your art & motion</h2><h3>My characters</h3>{myCharacters.length ? <div className="art-choices">{myCharacters.map(artifact => <button key={artifact.artifactId} aria-pressed={selectedCharacter?.artifactId === artifact.artifactId} onClick={() => { setSelectedCharacter(selectedCharacter?.artifactId === artifact.artifactId ? null : artifact); setPreset(artifact.recipe.animation as Preset); }}><CharacterArt recipe={artifact.recipe} />{artifact.recipe.name}</button>)}</div> : <p>No characters yet — make one in Characters, or use topic art below.</p>}{selectedCharacter && <p>Using {selectedCharacter.recipe.name} — tap again to use topic art instead.</p>}<h3>Topic art</h3><label>Search illustrations <input type="search" value={artSearch} onChange={e => setArtSearch(e.target.value)} /></label><div className="art-choices">{matchingArt.map(option => <button key={option.id} aria-pressed={effectiveArt === option.id} onClick={() => { setSelectedCharacter(null); setArtId(option.id); if (topicId === 'kpop' && option.groupId) setChoices(c => ({ ...c, group: option.groupId!, member: option.id })); }}><Art id={option.id}/>{option.name}</button>)}</div>{matchingArt.length === 0 && <p>No illustrations found.</p>}<h3>Animation</h3><div className="chips">{presets.map(p => <button key={p} aria-pressed={preset === p} onClick={() => setPreset(p)}>{label(p)}</button>)}</div><div className="preview-stage" aria-label="Animation preview"><Scene key={`${preset}-${artId}-${selectedCharacter?.artifactId ?? ''}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused} character={selectedCharacter ? snapshotCharacter(selectedCharacter) : undefined}/></div></>}
      {step === 3 && <><h2>Your preview</h2><div className="preview-stage"><Scene key={`${preset}-${artId}-${selectedCharacter?.artifactId ?? ''}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused} character={selectedCharacter ? snapshotCharacter(selectedCharacter) : undefined}/></div><button className="motion-toggle" onClick={() => setPaused(!paused)}>{paused ? 'Play motion' : 'Pause motion'}</button><MusicPicker value={musicId} onChange={setMusicId}/></>}
      </div><footer>{step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}{step < 3 ? <button className="primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="primary" disabled={!preview} onClick={() => perform(() => { addPost({ version: content.version, topicId, patternId, choices: selected, artId: effectiveArt, ...(selectedCharacter ? { character: snapshotCharacter(selectedCharacter) } : {}) }, preset, musicId); setView('home'); setFilter('all'); setIndex(0); })}>Post to garden</button>}</footer></section> : <>
      {current ? <section className="feed-stage" aria-label={`Meme ${Math.min(index + 1, visible.length)} of ${visible.length}`} onTouchStart={e => { suppressTap.current = false; touch.current = (e.target as HTMLElement).closest('.stage-tap') ? e.touches[0].clientY : null; }} onTouchEnd={e => { if (touch.current !== null) { const d = touch.current - e.changedTouches[0].clientY; if (Math.abs(d) > 50) { suppressTap.current = true; move(d > 0 ? 1 : -1); } touch.current = null; } }} onWheel={e => { if (Math.abs(e.deltaY) > 20 && Date.now() - wheel.current > 600) { wheel.current = Date.now(); move(e.deltaY > 0 ? 1 : -1); } }}>
        <div className="stage-tap" onClick={() => { if (suppressTap.current) { suppressTap.current = false; return; } move(1); }} aria-hidden="true">{current.template ? <TemplateScene key={current.postId} recipe={current.template} paused={paused || replyOpen}/> : <Scene key={current.postId} text={current.text} artId={current.artId} preset={current.animation?.preset ?? 'zoom'} paused={paused || replyOpen} character={current.character}/>}</div>
        <header className="feed-top"><strong>✿ <span>Meme Garden</span></strong><label><span className="sr-only">Filter by topic</span><select value={filter} onChange={e => { setFilter(e.target.value); setIndex(0); }}><option value="all">All topics</option>{topics.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label><button onClick={() => setSoundOn(!soundOn)} aria-label={soundOn ? 'Mute music' : 'Play music'} aria-pressed={soundOn}>{soundOn ? '♪' : '♪̸'}</button><button onClick={() => setPaused(!paused)} aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? '▶' : 'Ⅱ'}</button></header>
        <div className="topic-picker"><label><span className="sr-only">Search topics and artists</span><input type="search" aria-label="Search topics and artists" placeholder="Search topics and artists" value={topicSearch} onChange={e => setTopicSearch(e.target.value)} /></label><div className="topic-filters" aria-label="Topics">{[{id: 'all', label: 'All'}, ...topics].filter(t => t.label.toLocaleLowerCase().includes(topicSearch.trim().toLocaleLowerCase())).map(t => <button key={t.id} aria-pressed={filter === t.id} onClick={() => { setFilter(t.id); setIndex(0); setTopicSearch(''); }}>{t.label}</button>)}{topicSearch.trim() && [...registry.groups.flatMap(g => [g.name, ...g.members]), ...registry.solos.map(s => s.name)].filter(name => name.toLocaleLowerCase().includes(topicSearch.trim().toLocaleLowerCase())).map(name => <button key={name} onClick={() => { setFilter('kpop'); setIndex(0); setTopicSearch(''); }}>{name}</button>)}</div></div>
        {characterFilter && <div className="character-filter-banner">Posts with {characterFilter.name}<button onClick={() => { setCharacterFilter(null); setIndex(0); }}>Show all</button></div>}<div className="post-meta"><strong>{current.seeded ? '✿ Garden inspiration' : '✿ Your meme'}</strong><span>{current.template ? 'Template scene' : label(current.topicId)}{current.character ? ` · starring ${current.character.recipe.name}` : ''}{current.musicTitle ? ` · ♪ ${current.musicTitle}` : ''} · {current.seeded ? 'Fictional example' : 'Only on this device'}</span></div>
        <div className="side-actions"><button aria-label="Previous meme" disabled={index === 0} onClick={() => move(-1)}>⌃<small>Previous</small></button><button aria-label={current.liked ? 'Unlike meme' : 'Like meme'} aria-pressed={current.liked} onTouchStart={e => { const t = e.touches[0]; likeTouch.current = { x: t.clientX, y: t.clientY }; }} onTouchCancel={() => { likeTouch.current = null; }} onTouchEnd={e => { e.stopPropagation(); const start = likeTouch.current; const end = e.changedTouches[0]; likeTouch.current = null; if (!start || !end || Math.hypot(end.clientX - start.x, end.clientY - start.y) > 10) return; lastLikeTouch.current = Date.now(); perform(() => toggleLike(current.postId)); }} onClick={e => { if (e.detail !== 0 && Date.now() - lastLikeTouch.current < 700) return; perform(() => toggleLike(current.postId)); }}>{current.liked ? '♥' : '♡'}<small>{current.likeCount}</small></button><button aria-label="Replies" onClick={() => setReplyOpen(true)}>☷<small>{current.replies.length}</small></button>{current.template && <button aria-label="Remix template" onClick={() => { setRemix(current.template!); refresh(); setView('templates'); }}>⧉<small>Remix</small></button>}{!current.seeded && <button aria-label="Remove your meme" onClick={() => perform(() => { removeOwnPost(current.postId); setIndex(i => Math.max(0, i - 1)); })}>×<small>Remove</small></button>}<button aria-label="Next meme" disabled={index >= visible.length - 1} onClick={() => move(1)}>⌄<small>Next</small></button></div>
      </section> : <section className="empty"><h1>{view === 'mine' ? 'Your garden is waiting' : 'No memes here yet'}</h1><p>Make a little something for this device.</p><button onClick={() => navigate('create')}>Create a meme</button></section>}
      {replyOpen && current && <div className="sheet-backdrop" onClick={() => setReplyOpen(false)}><section className="sheet" role="dialog" aria-modal="true" aria-label="Replies" onClick={e => e.stopPropagation()}><header><h2>Replies</h2><button onClick={() => setReplyOpen(false)} aria-label="Close replies">×</button></header>{current.replies.map((r,i) => <p key={i}>✿ {r.text}</p>)}<h3>Pick a reply</h3><div className="chips">{content.replies.filter(r => !current.replies.some(reply => reply.reactionId === r.id)).map(r => <button key={r.id} onClick={() => perform(() => { addReply(current.postId, r.id); setReplyOpen(false); })}>{r.text}</button>)}</div></section></div>}
      {nav(view)}
    </>}
  </main>;
}
