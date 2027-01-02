import { useEffect, useRef, useState } from 'react';
import { content, getPatterns, resolvePattern } from '../../src/content.mjs';
import { addLibraryPost, addPost, addQuizPost, addReply, addTemplatePost, getPosts, removeOwnPost, toggleLike, presets } from './localStore';
import { filterLibrary, getLibraryChoice, getLibraryScore, isCorrect, libraryCardText, libraryCounts, libraryGroups, recordLibraryAnswer } from './kpopLibrary';
import type { LibraryRecord, LibraryType } from './kpopLibrary';
import type { Post, Preset } from './localStore';
import { Art } from './Art';
import { Characters } from './Characters';
import { CharacterArt } from './CharacterArt';
import { characterTextStyles, listCharacters, mascotPresets, snapshotCharacter } from './characters';
import { useArtContrast } from './contrast';
import type { CharacterArtifact, CharacterSnapshot } from './characters';
import registry from '../../content/kpop-registry.v1.json';
import { Templates, TemplateScene } from './Templates';
import type { TemplateRecipe } from './templates';
import { celebrityArt } from './templates';
import { MusicPicker } from './MusicPicker';
import { playMusic, stopMusic } from './music';
import { dailyChallenge, dailyDoneToday, getDailyState, markDailyDone, playStinger, setSoundEnabled, soundEnabled } from './fx';
import { libraryRecords } from './kpopLibrary';
import { ExportSheet, templateExportPayload } from './exporter';
import { QuizComposer, QuizScene, WalletSheet } from './Quiz';
import { answerQuiz, getWallet } from './rewards';
import type { Wallet } from './rewards';
import type { ExportPayload } from './exporter';

// Confetti / heart burst overlay. Pure CSS particles; hidden under
// prefers-reduced-motion via the global animation kill-switch.
function Burst({ seed, kind }: { seed: number; kind: 'confetti' | 'hearts' }) {
  if (!seed) return null;
  const glyphs = kind === 'hearts' ? ['♥', '✿', '✦'] : ['✦', '✺', '●', '▲', '♥'];
  const colours = ['#ff9eb2', '#ffe783', '#b6e39e', '#8fd0ff', '#d3a6ff'];
  return <div className="burst" key={seed} aria-hidden="true">
    {Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2 + (seed % 7) * 0.13;
      const dist = 70 + ((i * 37 + seed * 11) % 90);
      return <span key={i} style={{
        color: colours[i % colours.length],
        ['--dx' as string]: `${Math.cos(angle) * dist}px`,
        ['--dy' as string]: `${Math.sin(angle) * dist - 40}px`,
        animationDelay: `${(i % 6) * 0.03}s`,
      }}>{glyphs[i % glyphs.length]}</span>;
    })}
  </div>;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function Scene({ text, artId, preset, paused = false, character, textStyle }: { text: string; artId: string; preset: Preset; paused?: boolean; character?: CharacterSnapshot; textStyle?: string }) {
  const contrast = useArtContrast(character ? undefined : artId);
  const style = textStyle ?? character?.recipe.textStyle ?? 'classic';
  return <div className={`scene preset-${preset}${paused ? ' paused' : ''}`}><div className="scene-bg"/><div className="scene-sparkles" aria-hidden="true">✦ ✧ ✺ ✦ ✧</div><div className="scene-art">{character ? <CharacterArt recipe={character.recipe} animated /> : <Art id={artId}/>}</div><p className={`scene-caption text-style-${style}`} style={{ color: contrast.color, background: contrast.scrim, textShadow: contrast.shadow }}>{text.split(' ').map((word, i) => <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>{word} </span>)}</p></div>;
}

const TYPE_LABELS: Record<LibraryType, string> = { fact: 'Did you know', quiz: 'Quiz', trivia: 'Trivia', joke: 'Fan jokes' };
function Library({ onPost, onExport, musicId, setMusicId, wallet, onWallet, onBack, initialType = 'all' }: { onPost: (record: LibraryRecord) => void; wallet: Wallet; onWallet: () => void; onBack: () => void; initialType?: LibraryType | 'all'; onExport: (payload: ExportPayload) => void; musicId: string | null; setMusicId: (id: string | null) => void }) {
  const [type, setType] = useState<LibraryType | 'all'>(initialType);
  const [groupId, setGroupId] = useState('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(getLibraryScore);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);
  const [daily, setDaily] = useState(() => ({ challenge: dailyChallenge(), done: dailyDoneToday(), streak: getDailyState().streak }));
  const [earned, setEarned] = useState<number | null>(null);
  const cards = filterLibrary(type, groupId);
  const card = cards[Math.min(cardIndex, Math.max(0, cards.length - 1))];
  const storedPick = card ? getLibraryChoice(card.id) : null;
  const shownPick = picked ?? storedPick;
  const groupName = (id: string) => registry.groups.find(g => g.id === id)?.name ?? id.toUpperCase();
  function choose(nextType: LibraryType | 'all', nextGroup: string) { setType(nextType); setGroupId(nextGroup); setCardIndex(0); setPicked(null); }
  function answer(choiceIndex: number) {
    if (!card || shownPick !== null) return;
    setPicked(choiceIndex);
    const reward = answerQuiz(card.id, choiceIndex);
    setEarned(reward.alreadyAnswered ? 0 : reward.earned);
    setScore(recordLibraryAnswer(card, choiceIndex));
    if (isCorrect(card, choiceIndex)) {
      setCombo(c => c + 1); setBurst(b => b + 1); playStinger('correct');
      if (card.id === daily.challenge.quiz.id && !daily.done) {
        const state = markDailyDone();
        setDaily(d => ({ ...d, done: true, streak: state.streak }));
      }
    } else setCombo(0);
  }
  const quizTotal = libraryRecords.filter(r => r.type === 'quiz' || r.type === 'trivia').length;
  const progress = quizTotal ? Math.min(1, score.answered / quizTotal) : 0;
  return <section className="library" aria-label="K-pop knowledge library">
    <header><button className="back-button" onClick={onBack} aria-label="Back to Create">‹ Create</button><small>SOURCED • LOCAL ONLY</small><h1>Quiz &amp; knowledge</h1>
      <p>{libraryCounts.fact} facts · {libraryCounts.quiz} quizzes · {libraryCounts.trivia} trivia · {libraryCounts.joke} fan jokes</p>
      <p><button className="wallet-chip" onClick={onWallet} aria-label={`Open quiz wallet, ${wallet.balance} coins`}>🪙 {wallet.balance} · Level {Math.floor(Math.sqrt(wallet.lifetimeEarned / 100)) + 1} · 🔥 {wallet.dayStreak} day streak</button></p>
      <p aria-label="Quiz score">Score: {score.correct} / {score.answered} answered
        {combo >= 2 && <strong className="combo-meter" role="status"> 🔥 Combo ×{combo}!</strong>}</p>
      <div className="library-progress">
        <svg viewBox="0 0 36 36" className="progress-ring" role="img" aria-label={`Library progress ${Math.round(progress * 100)} percent`}>
          <circle cx="18" cy="18" r="15.5" className="ring-bg" />
          <circle cx="18" cy="18" r="15.5" className="ring-fg" strokeDasharray={`${progress * 97.4} 97.4`} />
        </svg>
        <span>{Math.round(progress * 100)}% of quizzes explored</span>
      </div>
      <div className="daily-card">
        <strong>⭐ Today's challenge</strong>
        <span>Answer today's quiz{daily.done ? ' — done! ✓' : ''} · 🔥 {daily.streak} day streak</span>
        <small>Template of the day: {daily.challenge.template.title}</small>
        {!daily.done && <button onClick={() => { setType(daily.challenge.quiz.type); setGroupId('all');
          const list = filterLibrary(daily.challenge.quiz.type, 'all');
          setCardIndex(Math.max(0, list.findIndex(r => r.id === daily.challenge.quiz.id))); setPicked(null); }}>
          Play today's quiz</button>}
      </div>
</header>
    <div className="chips chip-rail" aria-label="Card type">
      <button aria-pressed={type === 'all'} onClick={() => choose('all', groupId)}>All</button>
      {(Object.keys(TYPE_LABELS) as LibraryType[]).map(item => <button key={item} aria-pressed={type === item} onClick={() => choose(item, groupId)}>{TYPE_LABELS[item]} ({libraryCounts[item]})</button>)}
    </div>
    <div className="chips chip-rail" aria-label="Group">
      <button aria-pressed={groupId === 'all'} onClick={() => choose(type, 'all')}>All groups</button>
      {libraryGroups.map(id => <button key={id} aria-pressed={groupId === id} onClick={() => choose(type, id)}>{groupName(id)}</button>)}
    </div>
    {card ? <article className="library-card" key={card.id}><Burst seed={burst} kind="confetti" />
      <div className="library-art"><Art id={card.artId}/></div>
      <p className="library-kind">{TYPE_LABELS[card.type]} · {groupName(card.groupId)}{card.type === 'joke' ? ' · fictional fan joke' : ''}</p>
      <h2>{libraryCardText(card)}</h2>
      {(card.type === 'quiz' || card.type === 'trivia') && <div className="library-choices">
        {card.choices?.map((choice, i) => <button key={choice} disabled={shownPick !== null}
          className={shownPick === null ? '' : i === card.answerIndex ? 'correct' : i === shownPick ? 'wrong' : ''}
          aria-pressed={shownPick === i} onClick={() => answer(i)}>{choice}</button>)}
      </div>}
      {shownPick !== null && card.explanation && <p className="library-reveal" role="status">{isCorrect(card, shownPick) ? '✿ Correct! ' : 'Not quite. '}{earned ? `+${earned} 🪙 ` : ''}{card.explanation}</p>}
      {card.type === 'joke' && <p className="library-note">{card.note}</p>}
      {card.sourceUrl && <p className="library-source">Source: <a href={card.sourceUrl} target="_blank" rel="noreferrer">official page</a> · reviewed {card.reviewedAt}</p>}
      <div className="library-actions">
        <button onClick={() => { setCardIndex(i => Math.max(0, i - 1)); setPicked(null); }} disabled={cardIndex === 0}>Previous card</button>
        <span>{Math.min(cardIndex + 1, cards.length)} / {cards.length}</span>
        <button onClick={() => { setCardIndex(i => Math.min(cards.length - 1, i + 1)); setPicked(null); }} disabled={cardIndex >= cards.length - 1}>Next card</button>
        <button onClick={() => onExport({
          title: `${TYPE_LABELS[card.type]} · ${groupName(card.groupId)}`,
          subtitle: card.type === 'joke' ? 'Fictional fan joke' : 'Sourced K-pop library card',
          caption: libraryCardText(card),
          actors: [{ name: celebrityArt.find(a => a.id === card.artId)?.name ?? groupName(card.groupId), artId: card.artId }],
          details: [
            ...(card.choices?.length ? [card.choices.map((c, i) => `${'ABCD'[i]}. ${c}`).join('   ')] : []),
            ...(shownPick !== null && card.explanation ? [card.explanation] : []),
            ...(card.note ? [card.note] : []),
            ...(card.sourceUrl ? [`Source: official page · reviewed ${card.reviewedAt}`] : []),
          ],
          musicClipId: musicId, filename: `meme-garden-library-${card.id}`,
        })}>Export / share card</button>
        <button className="primary" onClick={() => onPost(card)}>{card.type === 'quiz' || card.type === 'trivia' ? 'Post as quiz post ❓' : 'Post this card'}</button>
      </div>
    </article> : <div className="characters-empty"><p>No cards for this filter yet.</p>
      <button className="primary" onClick={() => choose('all', 'all')}>Show all cards</button></div>}
    <MusicPicker value={musicId} onChange={setMusicId}/>
  </section>;
}

export default function MemeComposer() {
  const topics = content.topics;
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'home' | 'create' | 'mine' | 'characters' | 'templates'>('home');
  const [createMode, setCreateMode] = useState<'hub' | 'meme' | 'quiz' | 'knowledge'>('hub');
  const [myCharacters, setMyCharacters] = useState<CharacterArtifact[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterArtifact | null>(null);
  const [characterFilter, setCharacterFilter] = useState<{ artifactId: string; name: string } | null>(null);
  const [artistFilter, setArtistFilter] = useState<string | null>(null);
  const [removeArmed, setRemoveArmed] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [topicSearch, setTopicSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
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
  const [captionStyle, setCaptionStyle] = useState<string>('classic');
  const [soundOn, setSoundOn] = useState(soundEnabled);
  const [burst, setBurst] = useState(0);
  const [burstKind, setBurstKind] = useState<'confetti' | 'hearts'>('confetti');
  const [exportPayload, setExportPayload] = useState<ExportPayload | null>(null);
  const [wallet, setWallet] = useState<Wallet>(() => getWallet());
  const [walletOpen, setWalletOpen] = useState(false);
  const celebrate = (kind: 'confetti' | 'hearts') => { setBurstKind(kind); setBurst(b => b + 1); };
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
    ? registry.artworks.map(art => ({ id: art.artId, name: art.depicts, groupId: registry.groups.find(g => g.name === art.group)?.id }))
    : topic.art.map(id => ({ id, name: label(id), groupId: undefined }));
  const matchingArt = artOptions.filter(option => {
    const groupName = registry.groups.find(item => item.id === option.groupId)?.name ?? '';
    const query = fold(artSearch.trim());
    return query ? fold(`${option.name} ${groupName}`).includes(query) : topicId !== 'kpop' || option.groupId === group;
  });
  const preview = pattern ? resolvePattern(content.version, topicId, patternId, selected) : null;
  const postCharacterIds = (p: Post) => [p.character?.artifactId,
    ...Object.values(p.template?.cast ?? {}).map(c => c.kind === 'own' ? c.character.artifactId : undefined)];
  const postArtIds = (p: Post) => [p.artId,
    ...Object.values(p.template?.cast ?? {}).map(c => c.kind !== 'own' ? c.artId : undefined)];
  const artistArtIds = artistFilter ? registry.artworks.filter(a => a.depicts === artistFilter).map(a => a.artId) : [];
  const visible = [...posts].sort((a,b) => b.createdAt - a.createdAt).filter(p => (view !== 'mine' || !p.seeded)
    && (filter === 'all' || (filter === 'quiz' ? !!p.quizId : p.topicId === filter))
    && (!characterFilter || postCharacterIds(p).includes(characterFilter.artifactId))
    && (!artistFilter || postArtIds(p).some(id => id && artistArtIds.includes(id))));
  const current = visible[Math.min(index, Math.max(0, visible.length - 1))];
  function refresh() { setPosts(getPosts()); setWallet(getWallet());
    try { const list = listCharacters(); setMyCharacters(list);
      setSelectedCharacter(sel => sel ? list.find(c => c.artifactId === sel.artifactId) ?? null : sel);
    } catch { setMyCharacters([]); } }
  useEffect(() => { try { refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your garden.'); } }, []);
  function perform(action: () => void) { try { action(); refresh(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } }
  function move(delta: number) { setIndex(i => Math.max(0, Math.min(visible.length - 1, i + delta))); setReplyOpen(false); }
  useEffect(() => { function key(e: KeyboardEvent) { if ((view !== 'home' && view !== 'mine') || replyOpen || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); } } window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  function changeTopic(id: string) { const next = topics.find(t => t.id === id)!; setTopicId(id); setPatternId(next.patterns[0].id); setChoices({}); setArtId(next.art[0]); }
  useEffect(() => {
    if (soundOn && (view === 'home' || view === 'mine') && current?.music && !paused && !replyOpen) playMusic(current.music.clipId);
    else if (view !== 'create' && view !== 'templates') stopMusic();
  }, [soundOn, view, current?.postId, current?.music?.clipId, paused, replyOpen]);
  useEffect(() => { if (view !== 'home' && view !== 'mine') stopMusic(); }, [view]);
  function navigate(next: 'home' | 'create' | 'mine' | 'characters' | 'templates') { setView(next); setFilter('all'); setCharacterFilter(null); setArtistFilter(null); setRemoveArmed(null); setIndex(0); setReplyOpen(false); if (next === 'create') { setStep(0); setCreateMode('hub'); } refresh(); }
  const nav = (currentView: string) => <nav className="bottom-nav" aria-label="Main navigation"><button aria-current={currentView === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>⌂<small>Home</small></button><button className="create-nav" aria-current={currentView === 'create' ? 'page' : undefined} onClick={() => navigate('create')}>＋<small>Create</small></button><button aria-current={currentView === 'characters' ? 'page' : undefined} onClick={() => navigate('characters')}>☺<small>Characters</small></button><button aria-current={currentView === 'mine' ? 'page' : undefined} onClick={() => navigate('mine')}>❀<small>My memes</small></button></nav>;
  return <main className="app">
    {error && <div className="error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {view === 'templates' ? <><Templates musicId={musicId} musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>}  key={remix ? `remix-${remix.templateId}` : 'gallery'} myCharacters={myCharacters} initial={remix} onClose={() => navigate('home')} onDesignNew={() => navigate('characters')} onPost={recipe => perform(() => { addTemplatePost(recipe, 'pop', musicId); setRemix(null); setView('home'); setFilter('all'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })} />{nav('templates')}</> : view === 'characters' ? <><Characters posts={posts} onUse={artifact => { setSelectedCharacter(artifact); setPreset(artifact.recipe.animation as Preset); setView('create'); setCreateMode('meme'); setStep(0); }} onShowPosts={artifact => { setCharacterFilter({ artifactId: artifact.artifactId, name: artifact.recipe.name }); setFilter('all'); setIndex(0); setView('home'); }} />{nav('characters')}</> : view === 'create' && createMode === 'hub' ? <><section className="create-hub" aria-label="Create"><header><small>MAKE SOMETHING</small><h1>Create</h1><p>Pick a starting point — everything stays on this device.</p></header><div className="hub-grid"><button className="hub-card" onClick={() => { setCreateMode('meme'); setStep(0); }}><span>🎨</span><strong>Meme</strong><small>Sentence + art + music</small></button><button className="hub-card" onClick={() => { setRemix(null); navigate('templates'); }}><span>🎬</span><strong>Template</strong><small>Animated scenes to cast</small></button><button className="hub-card" onClick={() => setCreateMode('quiz')}><span>❓</span><strong>Quiz post</strong><small>Followers answer, earn 🪙</small></button><button className="hub-card" onClick={() => setCreateMode('knowledge')}><span>📚</span><strong>Browse knowledge</strong><small>{libraryCounts.fact + libraryCounts.quiz + libraryCounts.trivia + libraryCounts.joke} sourced K-pop cards</small></button></div><button className="wallet-chip" onClick={() => setWalletOpen(true)} aria-label={`Open quiz wallet, ${wallet.balance} coins`}>🪙 {wallet.balance} · 🔥 {wallet.dayStreak} day streak</button></section>{nav('create')}</> : view === 'create' && createMode === 'quiz' ? <><section className="create-sub" aria-label="Quiz post"><header><button className="back-button" onClick={() => setCreateMode('hub')} aria-label="Back to Create">‹ Create</button><h1>Quiz post</h1></header><QuizComposer musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>} onPost={record => perform(() => { addQuizPost(record.id, 'pop', musicId); setView('home'); setFilter('quiz'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })} /><button className="primary" onClick={() => setCreateMode('knowledge')}>Browse all knowledge cards</button></section>{nav('create')}</> : view === 'create' && createMode === 'knowledge' ? <><Library musicId={musicId} setMusicId={setMusicId} wallet={wallet} onWallet={() => setWalletOpen(true)} onBack={() => setCreateMode('hub')} onExport={setExportPayload} onPost={record => perform(() => { if (record.type === 'quiz' || record.type === 'trivia') addQuizPost(record.id, 'pop', musicId); else addLibraryPost(record.id, 'pop', musicId); setView('home'); setFilter(record.type === 'quiz' || record.type === 'trivia' ? 'quiz' : 'kpop'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })}/>{nav('create')}</> : view === 'create' ? <section className="wizard"><header><button onClick={() => setCreateMode('hub')} aria-label="Back to Create">‹</button><div><small>YOUR LITTLE IDEA</small><h1>Make a meme</h1></div><span>{step + 1} / 4</span></header>
      <div className="wizard-body">
      {step === 0 && <><h2>Pick a topic</h2><p>What’s growing today?</p>{(topic as { musicMood?: string }).musicMood && <p className="music-note">Suggested music mood for {topic.label}: {(topic as { musicMood?: string }).musicMood}</p>}<div className="chips chip-rail" aria-label="Topic">{topics.map(t => <button key={t.id} aria-pressed={topicId === t.id} onClick={() => changeTopic(t.id)}>{t.label}</button>)}</div></>}
      {step === 1 && <><h2>Build your sentence</h2><div className="chips">{patterns.map((p, i) => <button key={p.id} aria-pressed={patternId === p.id} onClick={() => { setPatternId(p.id); setChoices({}); }}>Idea {i+1}: {p.template.replace(/\{([^}]+)\}/g, '___')}</button>)}</div>{pattern?.slots.map(slot => <div className="slot" key={slot.id}><h3>Choose {label(slot.id).toLowerCase()}</h3><div className="chips">{slot.choices.filter(choice => slot.id !== 'member' || !group || choice.groupId === group).map(choice => <button key={choice.id} aria-pressed={selected[slot.id] === choice.id} onClick={() => setChoices(c => ({ ...c, [slot.id]: choice.id, ...(slot.id === 'group' ? { member: '' } : {}) }))}>{choice.text}</button>)}</div></div>)}</>}
      {step === 2 && <><h2>Choose your art & motion</h2><h3>My characters</h3>{myCharacters.length ? <div className="art-choices">{myCharacters.map(artifact => <button key={artifact.artifactId} aria-pressed={selectedCharacter?.artifactId === artifact.artifactId} onClick={() => { setSelectedCharacter(selectedCharacter?.artifactId === artifact.artifactId ? null : artifact); setPreset(artifact.recipe.animation as Preset); }}><CharacterArt recipe={artifact.recipe} />{artifact.recipe.name}</button>)}</div> : <p>No characters yet — make one in Characters, or use topic art below.</p>}{selectedCharacter && <p>Using {selectedCharacter.recipe.name} — tap again to use topic art instead.</p>}
        <h3>Mascots &amp; pals</h3><p>Original Meme Garden mascots — tap to star one in your meme.</p>
        <div className="art-choices">{mascotPresets.map(m => { const artifact: CharacterArtifact = { version: 1, kind: 'character', artifactId: m.artifactId, createdAt: 0, updatedAt: 0, recipe: m.recipe };
          return <button key={m.id} className={wallet.equipped.mascot ? `mascot-variant ${wallet.equipped.mascot}` : undefined} aria-pressed={selectedCharacter?.artifactId === m.artifactId}
            onClick={() => { setSelectedCharacter(selectedCharacter?.artifactId === m.artifactId ? null : artifact); setPreset(m.recipe.animation as Preset); }}>
            <CharacterArt recipe={m.recipe} />{m.title}</button>; })}</div>
        <h3>Topic art</h3><label>Search illustrations <input type="search" value={artSearch} onChange={e => setArtSearch(e.target.value)} /></label><div className="art-choices">{matchingArt.map(option => <button key={option.id} aria-pressed={effectiveArt === option.id} onClick={() => { setSelectedCharacter(null); setArtId(option.id);
            if (topicId === 'kpop' && option.groupId) {
              const memberChoices = pattern?.slots.find(s => s.id === 'member')?.choices ?? [];
              if (!memberChoices.some(c => c.id === option.id)) {
                const host = patterns.find(p => p.slots.find(s => s.id === 'member')?.choices.some(c => c.id === option.id));
                if (host) setPatternId(host.id);
              }
              setChoices(c => ({ ...c, group: option.groupId!, member: option.id }));
            } }}><Art id={option.id}/>{option.name}</button>)}</div>{matchingArt.length === 0 && <p>No illustrations found.</p>}<h3>Caption text style</h3><div className="chips">{characterTextStyles.map(s => <button key={s} aria-pressed={captionStyle === s} onClick={() => setCaptionStyle(s)}><span className={`text-style-${s}`}>{label(s)}</span></button>)}</div><h3>Animation</h3><div className="chips">{presets.map(p => <button key={p} aria-pressed={preset === p} onClick={() => setPreset(p)}>{label(p)}</button>)}</div><div className="preview-stage" aria-label="Animation preview"><Scene key={`${preset}-${artId}-${selectedCharacter?.artifactId ?? ''}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused} character={selectedCharacter ? snapshotCharacter(selectedCharacter) : undefined} textStyle={captionStyle}/></div></>}
      {step === 3 && <><h2>Your preview</h2><div className="preview-stage"><Scene key={`${preset}-${artId}-${selectedCharacter?.artifactId ?? ''}`} text={preview ?? ''} artId={effectiveArt} preset={preset} paused={paused} character={selectedCharacter ? snapshotCharacter(selectedCharacter) : undefined} textStyle={captionStyle}/></div><button className="motion-toggle" onClick={() => setPaused(!paused)}>{paused ? 'Play motion' : 'Pause motion'}</button>
      <button className="motion-toggle" onClick={() => setExportPayload({
        title: topic.label, subtitle: 'Meme Garden meme', caption: preview ?? '',
        actors: [selectedCharacter
          ? { name: selectedCharacter.recipe.name, character: selectedCharacter.recipe }
          : { name: celebrityArt.find(a => a.id === effectiveArt)?.name ?? label(effectiveArt), artId: effectiveArt }],
        musicClipId: musicId, filename: 'meme-garden-meme',
      })}>Export / share preview</button><MusicPicker value={musicId} onChange={setMusicId}/></>}
      </div><footer>{step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}{step < 3 ? <button className="primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="primary" disabled={!preview} onClick={() => perform(() => { addPost({ version: content.version, topicId, patternId, choices: selected, artId: effectiveArt, ...(selectedCharacter ? { character: snapshotCharacter(selectedCharacter) } : {}) }, preset, musicId, captionStyle); setView('home'); setFilter('all'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })}>Post to garden</button>}</footer></section> : <>
      {current ? <section className="feed-stage" aria-label={`Meme ${Math.min(index + 1, visible.length)} of ${visible.length}`} onTouchStart={e => { suppressTap.current = false; touch.current = (e.target as HTMLElement).closest('.stage-tap') ? e.touches[0].clientY : null; }} onTouchEnd={e => { if (touch.current !== null) { const d = touch.current - e.changedTouches[0].clientY; if (Math.abs(d) > 50) { suppressTap.current = true; move(d > 0 ? 1 : -1); } touch.current = null; } }} onWheel={e => { if (Math.abs(e.deltaY) > 20 && Date.now() - wheel.current > 600) { wheel.current = Date.now(); move(e.deltaY > 0 ? 1 : -1); } }}>
        <div className="stage-tap" onClick={() => { if (suppressTap.current) { suppressTap.current = false; return; }
          if (index >= visible.length - 1) { setIndex(0); setReplyOpen(false); } else move(1); }} >{current.quiz ? <QuizScene key={current.postId} record={current.quiz} paused={paused || replyOpen} onAnswered={result => { setWallet(result.wallet); if (result.correct) { celebrate('confetti'); playStinger('correct'); if (current.quiz!.id === dailyChallenge().quiz.id) markDailyDone(); } }} /> : current.template ? <TemplateScene key={current.postId} recipe={current.template} paused={paused || replyOpen}/> : <Scene key={current.postId} text={current.text} artId={current.artId} preset={current.animation?.preset ?? 'zoom'} paused={paused || replyOpen} character={current.character} textStyle={current.animation?.textStyle}/>}</div>
        <Burst seed={burst} kind={burstKind} />
        <header className="feed-top"><strong>✿ <span>Meme Garden</span></strong><span className="feed-top-actions"><button aria-label="Topics and search" aria-expanded={filterOpen} onClick={() => setFilterOpen(true)}>🔍</button><button className="wallet-feed-chip" aria-label={`Open quiz wallet, ${wallet.balance} coins`} onClick={() => setWalletOpen(true)}>🪙 {wallet.balance}</button><button onClick={() => { const next = !soundOn; setSoundOn(next); setSoundEnabled(next); if (next) playStinger('pop'); }} aria-label={soundOn ? 'Mute music' : 'Play music'} aria-pressed={soundOn}>{soundOn ? '♪' : '♪̸'}</button></span></header>
        <div className="post-meta"><strong>{current.seeded ? '✿ Garden inspiration' : '✿ Your meme'}</strong><span>{current.quiz ? '❓ Quiz post · earn 🪙' : current.template ? 'Template scene' : label(current.topicId)}{current.template && wallet.equipped['template-badge'] ? ` · ${wallet.equipped['template-badge'] === 'template-badge-crown' ? '👑 Crown badge' : '⭐ Star badge'}` : ''}{current.character ? ` · starring ${current.character.recipe.name}` : ''}{current.musicTitle ? ` · ♪ ${current.musicTitle}` : ''} · {current.seeded ? 'Fictional example' : 'Only on this device'}</span></div><div className="side-actions"><button aria-label={current.liked ? 'Unlike meme' : 'Like meme'} aria-pressed={current.liked} onTouchStart={e => { const t = e.touches[0]; likeTouch.current = { x: t.clientX, y: t.clientY }; }} onTouchCancel={() => { likeTouch.current = null; }} onTouchEnd={e => { e.stopPropagation(); const start = likeTouch.current; const end = e.changedTouches[0]; likeTouch.current = null; if (!start || !end || Math.hypot(end.clientX - start.x, end.clientY - start.y) > 10) { lastLikeTouch.current = Date.now(); return; } lastLikeTouch.current = Date.now(); if (!current.liked) { celebrate('hearts'); playStinger('pop'); } perform(() => toggleLike(current.postId)); }} onClick={e => { if (e.detail !== 0 && Date.now() - lastLikeTouch.current < 700) return; if (!current.liked) { celebrate('hearts'); playStinger('pop'); } perform(() => toggleLike(current.postId)); }}>{current.liked ? '♥' : '♡'}<small>{current.likeCount}</small></button><button aria-label="Replies" onClick={() => setReplyOpen(true)}>☷<small>{current.replies.length}</small></button>{current.template && <button aria-label="Remix template" onClick={() => { setRemix(current.template!); refresh(); setView('templates'); }}>⧉</button>}{!current.seeded && <button aria-label={removeArmed === current.postId ? 'Confirm remove your meme' : 'Remove your meme'}
            onClick={() => { if (removeArmed !== current.postId) { setRemoveArmed(current.postId); return; }
              setRemoveArmed(null); perform(() => { removeOwnPost(current.postId);
                setIndex(i => Math.max(0, Math.min(i, visible.length - 2))); }); }}>
            {removeArmed === current.postId ? '?' : '×'}</button>}<button aria-label="Export or share meme" onClick={() => setExportPayload(current.template
            ? templateExportPayload(current.template, current.music?.clipId)
            : {
              title: current.quiz ? '❓ Meme Garden quiz' : current.libraryId ? 'K-pop library card' : label(current.topicId),
              details: current.quiz ? [current.quiz.choices?.map((c, i) => `${'ABCD'[i]}. ${c}`).join('   ') ?? '', 'Tap an answer in Meme Garden to earn coins 🪙'] : undefined,
              subtitle: current.seeded ? 'Garden inspiration' : 'Your meme',
              caption: current.text,
              actors: [current.character
                ? { name: current.character.recipe.name, character: current.character.recipe }
                : { name: celebrityArt.find(a => a.id === current.artId)?.name ?? label(current.artId), artId: current.artId }],
              musicClipId: current.music?.clipId, filename: 'meme-garden-meme',
            })}>↗</button>
          </div>
      </section> : <section className="empty"><h1>{view === 'mine' ? 'Your garden is waiting' : 'No memes here yet'}</h1><p>Make a little something for this device.</p>
        {(filter !== 'all' || characterFilter || artistFilter) && <button onClick={() => { setFilter('all'); setCharacterFilter(null); setArtistFilter(null); setIndex(0); }}>Show all memes</button>}
        <button onClick={() => navigate('create')}>Create a meme</button></section>}
      {filterOpen && <div className="sheet-backdrop" onClick={() => setFilterOpen(false)}><section className="sheet filter-sheet" role="dialog" aria-modal="true" aria-label="Topics and feed options" onClick={e => e.stopPropagation()}><header><h2>Topics</h2><button onClick={() => setFilterOpen(false)} aria-label="Close topics">×</button></header>
          <label><span className="sr-only">Search topics and artists</span><input type="search" aria-label="Search topics and artists" placeholder="Search topics and artists" value={topicSearch} onChange={e => setTopicSearch(e.target.value)} /></label>
          <div className="chips" aria-label="Topics">{[{id: 'all', label: 'All'}, {id: 'quiz', label: '❓ Quiz'}, ...topics].filter(t2 => fold(t2.label).includes(fold(topicSearch.trim()))).map(t2 => <button key={t2.id} aria-pressed={filter === t2.id} onClick={() => { setFilter(t2.id); setArtistFilter(null); setIndex(0); setTopicSearch(''); setFilterOpen(false); }}>{t2.label}</button>)}
          {artistFilter && <button aria-pressed="true" onClick={() => { setArtistFilter(null); setIndex(0); setFilterOpen(false); }}>{artistFilter} ×</button>}{topicSearch.trim() && [...registry.groups.flatMap(g => [g.name, ...g.members]), ...registry.solos.map(s => s.name)].filter(name => fold(name).includes(fold(topicSearch.trim()))).map(name => <button key={name} onClick={() => { setFilter('kpop'); setArtistFilter(name); setIndex(0); setTopicSearch(''); setFilterOpen(false); }}>{name}</button>)}</div>
          {characterFilter && <p>Posts with {characterFilter.name} <button onClick={() => { setCharacterFilter(null); setIndex(0); setFilterOpen(false); }}>Show all</button></p>}
          <div className="filter-actions"><button aria-label="Surprise me" disabled={visible.length < 2} onClick={() => { let next = index; while (next === index) next = Math.floor(Math.random() * visible.length); setIndex(next); setReplyOpen(false); setFilterOpen(false); playStinger('sparkle'); }}>🎲 Shuffle</button><button aria-label={paused ? 'Play animation' : 'Pause animation'} aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? '▶ Play animation' : 'Ⅱ Pause animation'}</button><button onClick={() => { setFilterOpen(false); setView('create'); setCreateMode('knowledge'); }}>⭐ Daily challenge · 🔥 {getDailyState().streak} day streak</button></div>
        </section></div>}
      {replyOpen && current && <div className="sheet-backdrop" onClick={() => setReplyOpen(false)}><section className="sheet" role="dialog" aria-modal="true" aria-label="Replies" onClick={e => e.stopPropagation()}><header><h2>Replies</h2><button onClick={() => setReplyOpen(false)} aria-label="Close replies">×</button></header>{current.replies.map((r,i) => <p key={i}>✿ {r.text}</p>)}<h3>Pick a reply</h3>{content.replies.every(r => current.replies.some(reply => reply.reactionId === r.id))
          && <p>All replies used — the garden has spoken! ✿</p>}<div className="chips">{content.replies.filter(r => !current.replies.some(reply => reply.reactionId === r.id)).map(r => <button key={r.id} onClick={() => perform(() => { addReply(current.postId, r.id); setReplyOpen(false); })}>{r.text}</button>)}</div></section></div>}
      {nav(view)}
    </>}
    {walletOpen && <WalletSheet wallet={wallet} onClose={() => setWalletOpen(false)} onChange={next => { setWallet(next); refresh(); }} />}
    <ExportSheet payload={exportPayload} onClose={() => setExportPayload(null)} />
  </main>;
}
