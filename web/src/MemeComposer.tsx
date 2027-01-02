import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { content, getPatterns, resolvePattern } from '../../src/content.mjs';
import { addDuetPost, addLibraryPost, addStoryPost, addPost, addQuizPost, addTemplatePost, getPosts, removeOwnPost, toggleLike, presets } from './localStore';
import type { Attribution } from './localStore';
import { addMyComment, commentChoices, commentCount, commentsFor, creatorForPost, followSuggestions, followerCount, formatCount, getCreator, getSocial, isFollowing, toggleCommentLike, toggleFollow } from './social';
import type { Creator, SocialState } from './social';
import { filterLibrary, getLibraryChoice, getLibraryScore, isCorrect, libraryCardText, libraryCounts, libraryGroups, recordLibraryAnswer } from './kpopLibrary';
import type { LibraryRecord, LibraryType } from './kpopLibrary';
import type { Post, Preset } from './localStore';
import { Art } from './Art';
const Characters = lazy(() => import('./Characters').then(m => ({ default: m.Characters })));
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
import { clipForPost, getAffinity, isDoubleTap, rankPosts, recordSignal, resetAffinity, saveAffinity, shouldPlayMusic, toggleSaved } from './feed';
import type { Affinity, Signal, TapPoint } from './feed';
import { dailyChallenge, dailyDoneToday, getDailyState, markDailyDone, playStinger, setSoundEnabled, soundEnabled } from './fx';
import { libraryRecords } from './kpopLibrary';
import { ExportSheet } from './ExportSheetLazy';
import { templateExportPayload } from './templates';
import { QuizComposer, QuizScene, WalletSheet } from './Quiz';
import { StoryComposer, StoryScene } from './Stories';
import { getStory } from './stories';
import { answerQuiz, getWallet, grantCommentReward, levelInfo, badges } from './rewards';
const DiscoverPage = lazy(() => import('./Discover').then(m => ({ default: m.DiscoverPage })));
const PublishSheet = lazy(() => import('./PublishSheet').then(m => ({ default: m.PublishSheet })));
import { Icon } from './Icon';
import type { DiscoverTarget } from './Discover';
import { buildNotifications, getDiscover, hashtagsFor, markNotifsRead, saveInterests, unreadCount } from './discover';
import type { DiscoverState } from './discover';
import { dayKey } from './fx';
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

function CreatorAvatar({ creator, size = 'md' }: { creator: Creator; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={`creator-avatar avatar-${size}`} aria-hidden="true">
    {creator.character ? <CharacterArt recipe={creator.character} /> : creator.artId ? <Art id={creator.artId}/> : <Icon name="user" />}
  </span>;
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
  const groupName = (id: string) => registry.groups.find(g => g.id === id)?.name
    ?? registry.solos.find(s => s.id === id)?.name ?? id.toUpperCase();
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
      <p><button className="wallet-chip" onClick={onWallet} aria-label={`Open quiz wallet, ${wallet.balance} coins`}><Icon name="coin" size={18} /> {wallet.balance} · Level {Math.floor(Math.sqrt(wallet.lifetimeEarned / 100)) + 1} · <Icon name="flame" size={18} /> {wallet.dayStreak} day streak</button></p>
      <p aria-label="Quiz score">Score: {score.correct} / {score.answered} answered
        {combo >= 2 && <strong className="combo-meter" role="status"> Combo ×{combo}!</strong>}</p>
      <div className="library-progress">
        <svg viewBox="0 0 36 36" className="progress-ring" role="img" aria-label={`Library progress ${Math.round(progress * 100)} percent`}>
          <circle cx="18" cy="18" r="15.5" className="ring-bg" />
          <circle cx="18" cy="18" r="15.5" className="ring-fg" strokeDasharray={`${progress * 97.4} 97.4`} />
        </svg>
        <span>{Math.round(progress * 100)}% of quizzes explored</span>
      </div>
      <div className="daily-card">
        <strong><Icon name="star" size={18} /> Today's challenge</strong>
        <span>Answer today's quiz{daily.done ? ' — done! ✓' : ''} · {daily.streak} day streak</span>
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
        <button className="primary" onClick={() => onPost(card)}>{card.type === 'quiz' || card.type === 'trivia' ? 'Post as quiz post' : 'Post this card'}</button>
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
  const [createMode, setCreateMode] = useState<'hub' | 'meme' | 'quiz' | 'knowledge' | 'story'>('hub');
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
  const [publishPost, setPublishPost] = useState<Post | null>(null);
  const [wallet, setWallet] = useState<Wallet>(() => getWallet());
  const [walletOpen, setWalletOpen] = useState(false);
  const [affinity, setAffinity] = useState<Affinity>(getAffinity);
  const [rankEpoch, setRankEpoch] = useState(0);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [tapHeart, setTapHeart] = useState<{ x: number; y: number; seed: number } | null>(null);
  const [pauseFlash, setPauseFlash] = useState(0);
  const [docHidden, setDocHidden] = useState(false);
  const [social, setSocial] = useState<SocialState>(getSocial);
  const [feedMode, setFeedMode] = useState<'foryou' | 'following'>('foryou');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [duetOpen, setDuetOpen] = useState(false);
  const [duetReaction, setDuetReaction] = useState('Love this! 💖');
  const [commentNote, setCommentNote] = useState('');
  const [remixAttr, setRemixAttr] = useState<Attribution | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [discoverTarget, setDiscoverTarget] = useState<DiscoverTarget | null>(null);
  const [discoverState, setDiscoverState] = useState<DiscoverState>(getDiscover);
  const [infoExpanded, setInfoExpanded] = useState(false);
  const [chromeIdle, setChromeIdle] = useState(false);
  const idleTimer = useRef<number | null>(null);
  const celebrate = (kind: 'confetti' | 'hearts') => { setBurstKind(kind); setBurst(b => b + 1); };
  const lastLikeTouch = useRef(0);
  const likeTouch = useRef<{ x: number; y: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const affinityRef = useRef(affinity);
  const lastTap = useRef<TapPoint | null>(null);
  const tapTimer = useRef<number | null>(null);
  const pressTimer = useRef<number | null>(null);
  const pressStart = useRef<{ x: number; y: number; at: number } | null>(null);
  const suppressClick = useRef(false);
  const dwell = useRef<{ postId: string; at: number; post: Post } | null>(null);
  const optionsOpenedAt = useRef(0);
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
  const filtered = [...posts].sort((a,b) => b.createdAt - a.createdAt).filter(p => (view !== 'mine' || !p.seeded)
    && (view !== 'home' || feedMode !== 'following' || isFollowing(social, creatorForPost(p).id))
    && !hiddenIds.includes(p.postId)
    && (filter === 'all' || (filter === 'quiz' ? !!p.quizId : p.topicId === filter))
    && (!characterFilter || postCharacterIds(p).includes(characterFilter.artifactId))
    && (!artistFilter || postArtIds(p).some(id => id && artistArtIds.includes(id))));
  const forYou = view === 'home' && feedMode === 'foryou' && filter === 'all' && !characterFilter && !artistFilter;
  const filteredIds = filtered.map(p => p.postId).join(',');
  // Order is frozen for the session: learning applies on refresh/reopen so
  // posts never jump under your finger mid-scroll.
  const orderIds = useMemo(() => {
    const list = filteredIds ? filteredIds.split(',') : [];
    if (!forYou) return list;
    const byId = new Map(filtered.map(p => [p.postId, p]));
    return rankPosts(list.map(id => byId.get(id)!).filter(Boolean), affinityRef.current).map(p => p.postId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredIds, rankEpoch, forYou]);
  const ranked = orderIds.map(id => filtered.find(p => p.postId === id)).filter((p): p is Post => !!p);
  // A post you just made/duetted/remixed lands first, whatever For You thinks.
  const visible = pinnedId && ranked.some(p => p.postId === pinnedId)
    ? [ranked.find(p => p.postId === pinnedId)!, ...ranked.filter(p => p.postId !== pinnedId)] : ranked;
  const current = visible[Math.min(index, Math.max(0, visible.length - 1))];
  const anySheetOpen = replyOpen || filterOpen || walletOpen || optionsOpen || duetOpen || !!discoverTarget || !!profileId || !!exportPayload || !!publishPost;
  const wakeChrome = () => { setChromeIdle(false);
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setChromeIdle(true), 3000); };
  useEffect(() => { setInfoExpanded(false); wakeChrome();
    return () => { if (idleTimer.current) window.clearTimeout(idleTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.postId, view]);
  useEffect(() => { if (anySheetOpen || infoExpanded || current?.quiz || current?.story) setChromeIdle(false); },
    [anySheetOpen, infoExpanded, current?.quiz, current?.story]);
  function refresh() { setPosts(getPosts()); setWallet(getWallet());
    try { const list = listCharacters(); setMyCharacters(list);
      setSelectedCharacter(sel => sel ? list.find(c => c.artifactId === sel.artifactId) ?? null : sel);
    } catch { setMyCharacters([]); } }
  useEffect(() => { try { refresh(); if (getDiscover().interests === null) setDiscoverTarget({ kind: 'interests' }); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your garden.'); } }, []);
  function perform(action: () => void) { try { action(); refresh(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } }
  function scrollToIndex(target: number, smooth = true) {
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-slide="${target}"]`);
    if (el && scrollRef.current) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollRef.current.scrollTo({ top: el.offsetTop, behavior: smooth && !reduced ? 'smooth' : 'auto' });
    }
  }
  function goTo(target: number) {
    const clamped = Math.max(0, Math.min(visible.length - 1, target));
    setIndex(clamped); setReplyOpen(false); scrollToIndex(clamped);
  }
  function move(delta: number) { goTo(index + delta); }
  function learn(post: Post, signal: Signal) {
    setAffinity(prev => { const next = recordSignal(prev, post, signal); affinityRef.current = next; saveAffinity(next); return next; });
  }
  function likePost(post: Post, viaDoubleTap = false) {
    if (post.liked && viaDoubleTap) return;
    if (!post.liked) { celebrate('hearts'); playStinger('pop'); learn(post, 'like'); }
    else learn(post, 'unlike');
    perform(() => toggleLike(post.postId));
  }
  useEffect(() => { function key(e: KeyboardEvent) { if ((view !== 'home' && view !== 'mine') || replyOpen || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); } } window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  function changeTopic(id: string) { const next = topics.find(t => t.id === id)!; setTopicId(id); setPatternId(next.patterns[0].id); setChoices({}); setArtId(next.art[0]); }
  const currentClip = current ? clipForPost(current) : null;
  const sheetOpen = replyOpen || filterOpen || walletOpen || optionsOpen || soundSheetOpen || duetOpen || !!profileId || !!exportPayload || !!discoverTarget || !!publishPost;
  useEffect(() => {
    const onVis = () => setDocHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    if (view === 'create' || view === 'templates') return; // picker owns preview
    if (currentClip && shouldPlayMusic({ soundOn, inFeed: view === 'home' || view === 'mine', paused, sheetOpen, documentHidden: docHidden }))
      playMusic(currentClip.id);
    else stopMusic();
  }, [soundOn, view, current?.postId, currentClip?.id, paused, sheetOpen, docHidden]);
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || (view !== 'home' && view !== 'mine')) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.6) {
          const i = Number((entry.target as HTMLElement).dataset.slide);
          if (!Number.isNaN(i)) { setIndex(prev => prev === i ? prev : i); setReplyOpen(false); }
        }
      }
    }, { root, threshold: [0.6] });
    root.querySelectorAll('[data-slide]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [view, visible.length, filteredIds]);
  useEffect(() => { // preload neighbour art so swipes land instantly
    for (const p of [visible[index - 1], visible[index + 1]]) {
      if (p?.topicId === 'kpop') { const img = new Image(); img.src = `/art/kpop/${p.artId}.webp`; }
    }
  }, [index, filteredIds]);
  useEffect(() => { // dwell / skip learning
    if (!current || (view !== 'home' && view !== 'mine')) return;
    dwell.current = { postId: current.postId, at: Date.now(), post: current };
    return () => {
      const d = dwell.current;
      if (!d) return;
      const seconds = (Date.now() - d.at) / 1000;
      if (seconds >= 4) learn(d.post, 'dwell');
      else if (seconds <= 1.2 && d.post.seeded) learn(d.post, 'skip');
    };
  }, [current?.postId, view]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0, left: 0 }); setIndex(0); }, [filter, view, characterFilter, artistFilter, feedMode]);
  useEffect(() => { if (pinnedId) { setIndex(0); requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0 })); } }, [pinnedId]);
  function navigate(next: 'home' | 'create' | 'mine' | 'characters' | 'templates') { setView(next); setFilter('all'); setCharacterFilter(null); setArtistFilter(null); setRemoveArmed(null); setIndex(0); setReplyOpen(false); if (next === 'create') { setStep(0); setCreateMode('hub'); } refresh(); }
  const sceneFor = (post: Post, i: number): React.ReactNode => {
    const isActive = i === index;
    const scenePaused = paused || replyOpen || !isActive;
    if (post.duet) return <div key={post.postId} className="duet-scene">
      <div className="duet-half">{sceneFor({ ...post, duet: undefined }, i)}</div>
      <div className="duet-half duet-react">
        <CharacterArt recipe={post.duet.character.recipe} animated={!scenePaused} />
        <p className="duet-reaction">{post.duet.reaction}</p>
        <small>{post.duet.character.recipe.name} duets {post.duet.creatorHandle}</small>
      </div>
    </div>;
    if (post.quiz) return <QuizScene key={post.postId} record={post.quiz} paused={scenePaused} onAnswered={result => { setWallet(result.wallet); learn(post, result.correct ? 'quiz-correct' : 'quiz-wrong'); if (result.correct) { celebrate('confetti'); playStinger('correct'); if (post.quiz!.id === dailyChallenge().quiz.id) markDailyDone(); } }} />;
    if (post.story) return <StoryScene key={post.postId} recipe={post.story} paused={scenePaused}/>;
    if (post.template) return <TemplateScene key={post.postId} recipe={post.template} paused={scenePaused}/>;
    return <Scene key={post.postId} text={post.text} artId={post.artId} preset={post.animation?.preset ?? 'zoom'} paused={scenePaused} character={post.character} textStyle={post.animation?.textStyle}/>;
  };
  const interactiveTarget = (e: React.PointerEvent | React.MouseEvent) =>
    !!(e.target as HTMLElement).closest('button, a, input, select, .quiz-panel, .side-actions, .feed-top, .sound-pill, .post-meta');
  function stageTap(e: React.MouseEvent) {
    wakeChrome();
    if (!current || interactiveTarget(e)) return;
    if (suppressClick.current) { suppressClick.current = false; return; }
    const tap: TapPoint = { x: e.clientX, y: e.clientY, at: Date.now() };
    if (isDoubleTap(lastTap.current, tap)) {
      lastTap.current = null;
      if (tapTimer.current) window.clearTimeout(tapTimer.current);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setTapHeart({ x: tap.x - rect.left, y: tap.y - rect.top, seed: Date.now() });
      likePost(current, true);
      return;
    }
    lastTap.current = tap;
    if (tapTimer.current) window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => {
      setPaused(prev => !prev);
      setPauseFlash(f => f + 1);
    }, 300);
  }
  function pressDown(e: React.PointerEvent) {
    wakeChrome();
    if (!current || interactiveTarget(e)) return;
    pressStart.current = { x: e.clientX, y: e.clientY, at: Date.now() };
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      suppressClick.current = true;
      optionsOpenedAt.current = Date.now();
      setOptionsOpen(true);
    }, 550);
  }
  function pressMove(e: React.PointerEvent) {
    const start = pressStart.current;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12 && pressTimer.current)
      window.clearTimeout(pressTimer.current);
  }
  function pressUp() { if (pressTimer.current) window.clearTimeout(pressTimer.current); pressStart.current = null; }
  const exportCurrent = () => { if (current?.story) { const script = getStory(current.story.storyId)!;
      setExportPayload({
        title: `📖 ${script.title}`, subtitle: `${script.topicLabel} · fictional story`,
        caption: script.beats.at(-1)?.text ?? script.title,
        actors: script.roles.map(role => { const cast = current.story!.cast[role.id];
          return cast.kind === 'own'
            ? { name: cast.character.recipe.name, character: cast.character.recipe }
            : { name: celebrityArt.find(a => a.id === cast.artId)?.name ?? label(cast.artId), artId: cast.artId }; }),
        steps: script.beats.map(beat => ({
          text: beat.text,
          speaker: script.roles.find(r => r.id === beat.role)?.label,
          actorIndex: script.roles.findIndex(r => r.id === beat.role),
          effect: beat.reaction, durationMs: 1900,
        })),
        musicClipId: current.music?.clipId, filename: 'meme-garden-story',
      });
    } else if (current?.duet) setExportPayload({
      title: '🎭 Duet', subtitle: `Duet with ${current.duet.creatorHandle}`,
      caption: `${current.text} — ${current.duet.reaction}`,
      actors: [
        { name: creatorForPost({ ...current, seeded: true }).name, artId: current.artId },
        { name: current.duet.character.recipe.name, character: current.duet.character.recipe },
      ],
      musicClipId: current.music?.clipId, filename: 'meme-garden-duet',
    }); else if (current) setExportPayload(current.template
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
    }); };
  const notifs = buildNotifications({ today: dayKey(), dailyDone: dailyDoneToday(), streak: getDailyState().streak,
    badges: badges.map(b => ({ ...b, day: wallet.badgeDays[b.id] })), balance: wallet.balance,
    lifetimeEarned: wallet.lifetimeEarned, level: levelInfo(wallet.lifetimeEarned).level,
    suggestions: followSuggestions(social, 3) });
  const unread = unreadCount(notifs, discoverState.readNotifs);
  const openPostFromGrid = (post: Post) => { setDiscoverTarget(null); setProfileId(null); setFilter('all');
    setCharacterFilter(null); setArtistFilter(null); setFeedMode('foryou'); setView(post.seeded ? 'home' : 'mine');
    const idx = visible.findIndex(v => v.postId === post.postId);
    if (idx >= 0 && view !== 'mine') goTo(idx); else setPinnedId(post.postId); };
  const applyInterests = (interests: string[]) => { setDiscoverState(saveInterests(interests));
    setAffinity(prev => { const next = { ...prev, topics: { ...prev.topics }, groups: { ...prev.groups } };
      for (const id of interests) { if (id.startsWith('group:')) next.groups[id.slice(6).toLowerCase().replace(/[^a-z0-9]+/g, '-')] = (next.groups[id.slice(6).toLowerCase().replace(/[^a-z0-9]+/g, '-')] ?? 0) + 8;
        else next.topics[id] = (next.topics[id] ?? 0) + 8; }
      affinityRef.current = next; saveAffinity(next); return next; });
    setDiscoverTarget(null); setRankEpoch(e => e + 1); setIndex(0); };
  const nav = (currentView: string) => <nav className="bottom-nav" aria-label="Main navigation"><button aria-current={currentView === 'home' ? 'page' : undefined} onClick={() => navigate('home')}><Icon name="home" filled={currentView==='home'} /><small>Home</small></button><button className="create-nav" aria-current={currentView === 'create' ? 'page' : undefined} onClick={() => navigate('create')}><Icon name="plus" size={28} /><small>Create</small></button><button aria-current={currentView === 'characters' ? 'page' : undefined} onClick={() => navigate('characters')}><Icon name="user" filled={currentView==='characters'} /><small>Characters</small></button><button aria-current={currentView === 'mine' ? 'page' : undefined} onClick={() => navigate('mine')}><Icon name="flower" filled={currentView==='mine'} /><small>My memes</small></button></nav>;
  return <main className="app">
    {error && <div className="error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    {discoverTarget ? <><Suspense fallback={<div className="lazy-loading" role="status">Loading…</div>}><DiscoverPage target={discoverTarget} posts={posts} topics={topics}
      groups={registry.groups.map(g => g.name)} notifs={notifs} state={discoverState} soundOn={soundOn}
      onState={setDiscoverState} onClose={() => setDiscoverTarget(null)} onOpenPost={openPostFromGrid}
      onOpenProfile={id => { setDiscoverTarget(null); setProfileId(id); }}
      onUseSound={clipId => { setMusicId(clipId); setDiscoverTarget(null); setView('create'); setCreateMode('hub'); }}
      onOpenTemplates={() => { setDiscoverTarget(null); setRemix(null); navigate('templates'); }}
      onOpenKnowledge={() => { setDiscoverTarget(null); setView('create'); setCreateMode('knowledge'); }}
      onOpenSound={clipId => setDiscoverTarget({ kind: 'sound', clipId })}
      onOpenTopics={() => { setDiscoverTarget(null); setFilterOpen(true); }}
      onOpenPostTag={tag => setDiscoverTarget({ kind: 'tag', tag })}
      onSaveInterests={applyInterests} onWallet={setWallet}
      onNotifAction={n => { setDiscoverState(markNotifsRead([n.id])); setDiscoverTarget(null);
        if (n.action === 'daily') { setView('create'); setCreateMode('knowledge'); }
        else if (n.action === 'wallet') setWalletOpen(true);
        else if (n.action === 'profile') setProfileId('you');
        else if (n.action === 'events') setDiscoverTarget({ kind: 'events' });
        else setDiscoverTarget({ kind: 'discover' }); }} /></Suspense>{nav(view)}</> : view === 'templates' ? <><Templates musicId={musicId} musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>}  key={remix ? `remix-${remix.templateId}` : 'gallery'} myCharacters={myCharacters} initial={remix} onClose={() => navigate('home')} onDesignNew={() => navigate('characters')} onPost={recipe => perform(() => { setPinnedId(addTemplatePost(recipe, 'pop', musicId, null, remixAttr)); setRemix(null); setRemixAttr(null); setView('home'); setFilter('all'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })} />{nav('templates')}</> : view === 'characters' ? <><Suspense fallback={<div className="lazy-loading" role="status">Loading…</div>}><Characters posts={posts} onUse={artifact => { setSelectedCharacter(artifact); setPreset(artifact.recipe.animation as Preset); setView('create'); setCreateMode('meme'); setStep(0); }} onShowPosts={artifact => { setCharacterFilter({ artifactId: artifact.artifactId, name: artifact.recipe.name }); setFilter('all'); setIndex(0); setView('home'); }} /></Suspense>{nav('characters')}</> : view === 'create' && createMode === 'hub' ? <><section className="create-hub" aria-label="Create"><header><small>MAKE SOMETHING</small><h1>Create</h1><p>Pick a starting point — everything stays on this device.</p></header><div className="hub-grid"><button className="hub-card" onClick={() => { setCreateMode('meme'); setStep(0); }}><span><Icon name="palette" size={30} /></span><strong>Meme</strong><small>Sentence + art + music</small></button><button className="hub-card" onClick={() => { setRemix(null); navigate('templates'); }}><span><Icon name="film" size={30} /></span><strong>Template</strong><small>Animated scenes to cast</small></button><button className="hub-card" onClick={() => setCreateMode('story')}><span><Icon name="book" size={30} /></span><strong>Story</strong><small>Animated funny anecdotes</small></button><button className="hub-card" onClick={() => setCreateMode('quiz')}><span><Icon name="quiz" size={30} /></span><strong>Quiz post</strong><small>Followers answer, earn coins</small></button><button className="hub-card" onClick={() => setCreateMode('knowledge')}><span><Icon name="book" size={30} /></span><strong>Browse knowledge</strong><small>{libraryCounts.fact + libraryCounts.quiz + libraryCounts.trivia + libraryCounts.joke} sourced K-pop cards</small></button></div><button className="wallet-chip" onClick={() => setWalletOpen(true)} aria-label={`Open quiz wallet, ${wallet.balance} coins`}><Icon name="coin" size={18} /> {wallet.balance} · <Icon name="flame" size={18} /> {wallet.dayStreak} day streak</button></section>{nav('create')}</> : view === 'create' && createMode === 'story' ? <><StoryComposer myCharacters={myCharacters} musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>} onBack={() => setCreateMode('hub')} onPost={(script, cast) => perform(() => { setPinnedId(addStoryPost(script.id, cast, musicId)); setView('home'); setFeedMode('foryou'); setFilter('all'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })} />{nav('create')}</> : view === 'create' && createMode === 'quiz' ? <><section className="create-sub" aria-label="Quiz post"><header><button className="back-button" onClick={() => setCreateMode('hub')} aria-label="Back to Create">‹ Create</button><h1>Quiz post</h1></header><QuizComposer musicPicker={<MusicPicker value={musicId} onChange={setMusicId}/>} onPost={record => perform(() => { setPinnedId(addQuizPost(record.id, 'pop', musicId)); setView('home'); setFilter('quiz'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })} /><button className="primary" onClick={() => setCreateMode('knowledge')}>Browse all knowledge cards</button></section>{nav('create')}</> : view === 'create' && createMode === 'knowledge' ? <><Library musicId={musicId} setMusicId={setMusicId} wallet={wallet} onWallet={() => setWalletOpen(true)} onBack={() => setCreateMode('hub')} onExport={setExportPayload} onPost={record => perform(() => { setPinnedId(record.type === 'quiz' || record.type === 'trivia' ? addQuizPost(record.id, 'pop', musicId) : addLibraryPost(record.id, 'pop', musicId)); setView('home'); setFilter(record.type === 'quiz' || record.type === 'trivia' ? 'quiz' : 'kpop'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })}/>{nav('create')}</> : view === 'create' ? <section className="wizard"><header><button onClick={() => setCreateMode('hub')} aria-label="Back to Create">‹</button><div><small>YOUR LITTLE IDEA</small><h1>Make a meme</h1></div><span>{step + 1} / 4</span></header>
      <div className="wizard-body">
      {step === 0 && <><h2>Pick a topic</h2><p>What’s growing today?</p>{(topic as { musicMood?: string }).musicMood && <p className="music-note">Suggested music mood for {topic.label}: {(topic as { musicMood?: string }).musicMood}</p>}<div className="chips chip-rail" aria-label="Topic">{topics.map(t => <button key={t.id} aria-pressed={topicId === t.id} onClick={() => changeTopic(t.id)}>{t.label.replace(/[^\p{L}\p{N} -]/gu, '').trim()}</button>)}</div></>}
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
      </div><footer>{step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}{step < 3 ? <button className="primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="primary" disabled={!preview} onClick={() => perform(() => { setPinnedId(addPost({ version: content.version, topicId, patternId, choices: selected, artId: effectiveArt, ...(selectedCharacter ? { character: snapshotCharacter(selectedCharacter) } : {}) }, preset, musicId, captionStyle)); setView('home'); setFilter('all'); setIndex(0); celebrate('confetti'); playStinger('sparkle'); setMusicId(null); })}>Post to garden</button>}</footer></section> : <>
      {current ? <section className={`feed-stage${chromeIdle && !current.quiz && !current.story && !anySheetOpen && !infoExpanded ? ' chrome-idle' : ''}`} aria-label={`Meme ${Math.min(index + 1, visible.length)} of ${visible.length}`}>
        <div className="feed-scroll" ref={scrollRef} onClick={stageTap}
          onPointerDown={pressDown} onPointerMove={pressMove} onPointerUp={pressUp} onPointerCancel={pressUp}>
          {visible.map((post, i) => <div key={post.postId} data-slide={i}
            className={`feed-slide${i === index ? ' active' : ''}`} aria-hidden={i !== index}>
            {i >= index - 1 && i <= index + 2
              ? <div className="stage-tap">{sceneFor(post, i)}</div>
              : <div className="stage-tap slide-placeholder" aria-hidden="true" />}
          </div>)}
        </div>
        <Burst seed={burst} kind={burstKind} />
        {tapHeart && <span key={tapHeart.seed} className="tap-heart" aria-hidden="true"
          style={{ left: tapHeart.x, top: tapHeart.y }}>♥</span>}
        {pauseFlash > 0 && <span key={pauseFlash} className="pause-flash" aria-hidden="true"><Icon name={paused ? 'pause' : 'play'} size={56} filled /></span>}
        <header className="feed-top"><button className="feed-logo" aria-label="Your profile" onClick={() => setProfileId('you')}><Icon name="flower" size={20} /> <span>Meme Garden</span></button>
        {view === 'home' && <span className="feed-tabs" role="tablist" aria-label="Feed">
          <button role="tab" aria-selected={feedMode === 'following'} onClick={() => setFeedMode('following')}>Following</button>
          <button role="tab" aria-selected={feedMode === 'foryou'} onClick={() => setFeedMode('foryou')}>For You</button>
        </span>}<span className="feed-top-actions"><button aria-label="Discover and search" onClick={() => setDiscoverTarget({ kind: 'discover' })}><Icon name="search" /></button><button aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={() => setDiscoverTarget({ kind: 'notifs' })}><Icon name="bell" />{unread > 0 && <i className="unread-dot" aria-hidden="true" />}</button><button className="wallet-feed-chip" aria-label={`Open quiz wallet, ${wallet.balance} coins`} onClick={() => setWalletOpen(true)}><Icon name="coin" size={20} /> {wallet.balance}</button><button onClick={() => { const next = !soundOn; setSoundOn(next); setSoundEnabled(next); if (next) playStinger('pop'); }} aria-label={soundOn ? 'Mute music' : 'Play music'} aria-pressed={soundOn}><Icon name={soundOn ? 'music' : 'mute'} /></button></span></header>
        <div className={`post-meta${infoExpanded ? ' expanded' : ''}`}>
          <div className="post-info-row"><button className="creator-link" aria-label={`Open profile of ${creatorForPost(current).name}`} onClick={() => setProfileId(creatorForPost(current).id)}>{creatorForPost(current).handle}</button>
          <button className="info-toggle" aria-expanded={infoExpanded} aria-label={infoExpanded ? 'Hide post details' : 'Show post details'} onClick={() => { setInfoExpanded(v => !v); wakeChrome(); }}>{infoExpanded ? 'less' : 'more'}</button></div>
          {currentClip && <button className="sound-pill" aria-label={`Sound: ${currentClip.title}. Open sound page`} onClick={() => setDiscoverTarget({ kind: 'sound', clipId: currentClip.id })}>
            <span className={`sound-disc${soundOn && !paused ? ' spinning' : ''}`} aria-hidden="true"><Icon name="disc" size={18} /></span>
            <span className="sound-title">{currentClip.title}</span>
            <small>{soundOn ? 'PGS Music' : 'tap to unmute'}</small>
          </button>}
          {infoExpanded && <><span className="post-detail">{current.duet ? `Duet with ${current.duet.creatorHandle}` : current.quiz ? 'Quiz post · earn coins' : current.story ? `Story · ${getStory(current.story.storyId)?.title ?? 'Story'}` : current.template ? 'Template scene' : label(current.topicId)}{current.remixOf ? ` · Remixed from ${current.remixOf.creatorHandle}` : ''}{current.template && wallet.equipped['template-badge'] ? ` · ${wallet.equipped['template-badge'] === 'template-badge-crown' ? 'Crown badge' : 'Star badge'}` : ''}{current.character ? ` · starring ${current.character.recipe.name}` : ''} · {current.seeded ? 'Fictional example' : 'Only on this device'}</span><span className="post-tags">{hashtagsFor(current).map(tag => <button key={tag} aria-label={`Open hashtag ${tag}`} onClick={() => setDiscoverTarget({ kind: 'tag', tag })}>{tag}</button>)}</span></>}
        </div><div className="side-actions"><span className="rail-creator"><button aria-label={`Open profile of ${creatorForPost(current).name}`} onClick={() => setProfileId(creatorForPost(current).id)}><CreatorAvatar creator={creatorForPost(current)} /></button>{creatorForPost(current).id !== 'you' && <button className="follow-badge" aria-label={isFollowing(social, creatorForPost(current).id) ? `Unfollow ${creatorForPost(current).handle}` : `Follow ${creatorForPost(current).handle}`} aria-pressed={isFollowing(social, creatorForPost(current).id)} onClick={() => setSocial(toggleFollow(creatorForPost(current).id))}>{isFollowing(social, creatorForPost(current).id) ? '✓' : '+'}</button>}</span><button aria-label={current.liked ? 'Unlike meme' : 'Like meme'} aria-pressed={current.liked} onTouchStart={e => { const t = e.touches[0]; likeTouch.current = { x: t.clientX, y: t.clientY }; }} onTouchCancel={() => { likeTouch.current = null; }} onTouchEnd={e => { e.stopPropagation(); const start = likeTouch.current; const end = e.changedTouches[0]; likeTouch.current = null; if (!start || !end || Math.hypot(end.clientX - start.x, end.clientY - start.y) > 10) { lastLikeTouch.current = Date.now(); return; } lastLikeTouch.current = Date.now(); likePost(current); }} onClick={e => { if (e.detail !== 0 && Date.now() - lastLikeTouch.current < 700) return; likePost(current); }}><Icon name="heart" size={30} filled={current.liked} /><small>{current.likeCount}</small></button><button aria-label="Comments" onClick={() => { setCommentNote(''); setReplyOpen(true); }}><Icon name="comment" size={30} /><small>{commentCount(current, social)}</small></button><button aria-label="Duet this post" onClick={() => setDuetOpen(true)}><Icon name="duet" size={28} /><small>Duet</small></button>{current.template && <button aria-label="Remix template" onClick={() => { const c = creatorForPost(current); setRemixAttr(current.seeded ? { version: 1, sourcePostId: current.postId, creatorId: c.id, creatorHandle: c.handle } : null); setRemix(current.template!); refresh(); setView('templates'); }}><Icon name="remix" size={28} /><small>Remix</small></button>}<button aria-label="Export or share meme" onClick={exportCurrent}><Icon name="share" size={28} /></button>
          </div>
      </section> : <section className="empty"><h1>{view === 'mine' ? 'Your garden is waiting' : feedMode === 'following' && view === 'home' ? 'Following is quiet' : 'No memes here yet'}</h1><p>{feedMode === 'following' && view === 'home' ? 'Follow creators and their posts land here. Suggestions:' : 'Make a little something for this device.'}</p>
        {feedMode === 'following' && view === 'home' && <div className="suggest-list">{followSuggestions(social).map(c => <div className="suggest-row" key={c.id}><button className="suggest-who" aria-label={`Open profile of ${c.name}`} onClick={() => setProfileId(c.id)}><CreatorAvatar creator={c} size="sm" /><span><strong>{c.handle}</strong><small>{c.name}</small></span></button><button className="primary suggest-follow" aria-label={`Follow ${c.handle}`} onClick={() => setSocial(toggleFollow(c.id))}>Follow</button></div>)}</div>}
        {(filter !== 'all' || characterFilter || artistFilter) && <button onClick={() => { setFilter('all'); setCharacterFilter(null); setArtistFilter(null); setIndex(0); }}>Show all memes</button>}
        <button onClick={() => navigate('create')}>Create a meme</button></section>}
      {filterOpen && <div className="sheet-backdrop" onClick={() => setFilterOpen(false)}><section className="sheet filter-sheet" role="dialog" aria-modal="true" aria-label="Topics and feed options" onClick={e => e.stopPropagation()}><header><h2>Topics</h2><button onClick={() => setFilterOpen(false)} aria-label="Close topics">×</button></header>
          <label><span className="sr-only">Search topics and artists</span><input type="search" aria-label="Search topics and artists" placeholder="Search topics and artists" value={topicSearch} onChange={e => setTopicSearch(e.target.value)} /></label>
          <div className="chips" aria-label="Topics">{[{id: 'all', label: 'All'}, {id: 'quiz', label: 'Quiz'}, ...topics].filter(t2 => fold(t2.label).includes(fold(topicSearch.trim()))).map(t2 => <button key={t2.id} aria-pressed={filter === t2.id} onClick={() => { setFilter(t2.id); setArtistFilter(null); setIndex(0); setTopicSearch(''); setFilterOpen(false); }}>{t2.label.replace(/[^\p{L}\p{N} -]/gu, '').trim()}</button>)}
          {artistFilter && <button aria-pressed="true" onClick={() => { setArtistFilter(null); setIndex(0); setFilterOpen(false); }}>{artistFilter} ×</button>}{topicSearch.trim() && [...registry.groups.flatMap(g => [g.name, ...g.members]), ...registry.solos.map(s => s.name)].filter(name => fold(name).includes(fold(topicSearch.trim()))).map(name => <button key={name} onClick={() => { setFilter('kpop'); setArtistFilter(name); setIndex(0); setTopicSearch(''); setFilterOpen(false); }}>{name}</button>)}</div>
          {characterFilter && <p>Posts with {characterFilter.name} <button onClick={() => { setCharacterFilter(null); setIndex(0); setFilterOpen(false); }}>Show all</button></p>}
          <div className="filter-actions"><button aria-label="Surprise me" disabled={visible.length < 2} onClick={() => { let next = index; while (next === index) next = Math.floor(Math.random() * visible.length); setFilterOpen(false); goTo(next); playStinger('sparkle'); }}><Icon name="dice" size={20} /> Shuffle</button><button aria-label={paused ? 'Play animation' : 'Pause animation'} aria-pressed={paused} onClick={() => setPaused(!paused)}><Icon name={paused ? 'play' : 'pause'} size={20} /> {paused ? 'Play animation' : 'Pause animation'}</button><button onClick={() => { setFilterOpen(false); setView('create'); setCreateMode('knowledge'); }}><Icon name="star" size={20} /> Daily challenge · {getDailyState().streak} day streak</button>
          <button onClick={() => { setFilterOpen(false); setIndex(0); setRankEpoch(e => e + 1); scrollRef.current?.scrollTo({ top: 0 }); }}><Icon name="sparkle" size={20} /> Refresh For You</button>
          <button onClick={() => { const fresh = resetAffinity(); affinityRef.current = fresh; setAffinity(fresh); setHiddenIds([]); setFilterOpen(false); setIndex(0); setRankEpoch(e => e + 1); scrollRef.current?.scrollTo({ top: 0 }); }}>↺ Reset For You learning</button></div>
        </section></div>}
      {replyOpen && current && <div className="sheet-backdrop" onClick={() => setReplyOpen(false)}><section className="sheet comments-sheet" role="dialog" aria-modal="true" aria-label="Comments" onClick={e => e.stopPropagation()}><header><h2>Comments · {commentCount(current, social)}</h2><button onClick={() => setReplyOpen(false)} aria-label="Close comments">×</button></header>
        <p className="comments-note">Seeded fan comments are fictional. Pick a curated comment — no typing in this prototype. First comment on a post earns +5 🪙 (max 3 posts/day).</p>
        <div className="comment-list">{commentsFor(current, social).map(comment => <div className="comment-row" key={comment.id}>
          <button className="comment-avatar" aria-label={`Open profile of ${comment.author.name}`} onClick={() => { setReplyOpen(false); setProfileId(comment.author.id); }}><CreatorAvatar creator={comment.author} size="sm" /></button>
          <div className="comment-body"><strong>{comment.author.handle}{comment.mine ? ' · you' : ''}</strong><p>{comment.text}</p></div>
          <button className="comment-like" aria-label={social.likedComments.includes(comment.id) ? 'Unlike comment' : 'Like comment'} aria-pressed={social.likedComments.includes(comment.id)} onClick={() => setSocial(toggleCommentLike(comment.id))}><Icon name="heart" size={20} filled={social.likedComments.includes(comment.id)} /><small>{comment.likes + (social.likedComments.includes(comment.id) ? 1 : 0)}</small></button>
        </div>)}</div>
        {commentNote && <p role="status" className="comment-earned">{commentNote}</p>}
        <h3>Add a comment</h3><div className="chips">{commentChoices.map(choice => <button key={choice.id} onClick={() => {
          const { state, firstOnPost } = addMyComment(current.postId, choice.id);
          setSocial(state);
          if (firstOnPost) { const reward = grantCommentReward(current.postId); setWallet(reward.wallet);
            setCommentNote(reward.earned ? `+${reward.earned} 🪙 for your first comment here!` : 'Comment posted! (daily comment-coin limit reached)'); }
          else setCommentNote('Comment posted!');
          playStinger('pop');
        }}>{choice.text}</button>)}</div></section></div>}
      {optionsOpen && current && <div className="sheet-backdrop" onClick={() => { if (Date.now() - optionsOpenedAt.current > 500) setOptionsOpen(false); }}><section className="sheet options-sheet" role="dialog" aria-modal="true" aria-label="Post options" onClick={e => e.stopPropagation()}><header><h2>Post options</h2><button onClick={() => setOptionsOpen(false)} aria-label="Close post options">×</button></header>
        <div className="filter-actions">
          <button onClick={() => { setOptionsOpen(false); setDuetOpen(true); }}><Icon name="duet" size={20} /> Duet with your character</button>
          {current.template && <button onClick={() => { const c = creatorForPost(current); setRemixAttr(current.seeded ? { version: 1, sourcePostId: current.postId, creatorId: c.id, creatorHandle: c.handle } : null); setOptionsOpen(false); setRemix(current.template!); refresh(); setView('templates'); }}><Icon name="remix" size={20} /> Remix this template</button>}
          <button onClick={() => { setOptionsOpen(false); exportCurrent(); }}><Icon name="share" size={20} /> Share / export</button>
          {!current.seeded && <button onClick={() => { setOptionsOpen(false); setPublishPost(current); }}><Icon name="users" size={20} /> Publish to Community</button>}
          <button aria-pressed={affinity.saved.includes(current.postId)} onClick={() => { const next = toggleSaved(affinity, current.postId); affinityRef.current = next; setAffinity(next); saveAffinity(next); }}><Icon name="bookmark" size={20} filled={affinity.saved.includes(current.postId)} /> {affinity.saved.includes(current.postId) ? 'Saved' : 'Save post'}</button>
          {currentClip && <button onClick={() => { setOptionsOpen(false); setMusicId(currentClip.id); setView('create'); setCreateMode('hub'); }}><Icon name="music" size={20} /> Use this sound — {currentClip.title}</button>}
          {!current.seeded && <button onClick={() => { if (removeArmed !== current.postId) { setRemoveArmed(current.postId); return; }
              setRemoveArmed(null); setOptionsOpen(false); perform(() => { removeOwnPost(current.postId);
                setIndex(i => Math.max(0, Math.min(i, visible.length - 2))); }); }}>
            <Icon name="trash" size={20} /> {removeArmed === current.postId ? 'Tap again to confirm remove' : 'Remove my meme'}</button>}
          <button onClick={() => { learn(current, 'not-interested'); setHiddenIds(ids => [...ids, current.postId]); setOptionsOpen(false); }}><Icon name="ban" size={20} /> Not interested</button>
        </div></section></div>}
      {soundSheetOpen && currentClip && <div className="sheet-backdrop" onClick={() => setSoundSheetOpen(false)}><section className="sheet sound-sheet" role="dialog" aria-modal="true" aria-label="Sound options" onClick={e => e.stopPropagation()}><header><h2>♪ {currentClip.title}</h2><button onClick={() => setSoundSheetOpen(false)} aria-label="Close sound options">×</button></header>
        <p>{currentClip.moods.join(' · ')} · {currentClip.bpm} BPM · original track from the PGS Music Library, free for all PGS games.</p>
        <div className="filter-actions">
          <button onClick={() => { const next = !soundOn; setSoundOn(next); setSoundEnabled(next); }}>{soundOn ? '♪̸ Mute music' : '♪ Play music'}</button>
          <button onClick={() => { setSoundSheetOpen(false); setMusicId(currentClip.id); setView('create'); setCreateMode('hub'); }}>🎨 Use this sound in a post</button>
        </div></section></div>}

      {profileId && (() => { const creator = getCreator(profileId);
        const creatorPosts = posts.filter(post => creatorForPost(post).id === creator.id);
        const likes = creatorPosts.reduce((n, post) => n + post.likeCount, 0) + creator.baseFollowers % 997;
        const lvl = levelInfo(wallet.lifetimeEarned);
        return <div className="sheet-backdrop profile-backdrop" onClick={() => setProfileId(null)}>
        <section className="profile-page" role="dialog" aria-modal="true" aria-label={`Profile of ${creator.name}`} onClick={e => e.stopPropagation()}>
          <header><button className="back-button" aria-label="Back to feed" onClick={() => setProfileId(null)}>‹ Back</button>
          {creator.id !== 'you' && <button className={isFollowing(social, creator.id) ? 'follow-btn following' : 'follow-btn'} aria-pressed={isFollowing(social, creator.id)} aria-label={isFollowing(social, creator.id) ? `Unfollow ${creator.handle}` : `Follow ${creator.handle}`} onClick={() => setSocial(toggleFollow(creator.id))}>{isFollowing(social, creator.id) ? 'Following ✓' : 'Follow'}</button>}</header>
          <div className="profile-head"><CreatorAvatar creator={creator} size="lg" />
            <h2>{creator.name}</h2><p className="profile-handle">{creator.handle}</p><p>{creator.bio}</p>
            <div className="profile-stats">
              <span><strong>{formatCount(followerCount(creator, social))}</strong><small>Followers</small></span>
              <span><strong>{creator.id === 'you' ? social.following.length : 12 + creator.baseFollowers % 180}</strong><small>Following</small></span>
              <span><strong>{formatCount(likes)}</strong><small>Likes</small></span>
              <span><strong>{creatorPosts.length}</strong><small>Posts</small></span>
            </div>
            {creator.id === 'you' && <div className="profile-you">
              <p><Icon name="coin" size={18} /> {wallet.balance} coins · Level {lvl.level} · <Icon name="flame" size={18} /> {wallet.dayStreak} day streak</p>
              <p><Icon name="quiz" size={18} /> {wallet.correctCount} quiz answers correct · best combo ×{wallet.bestCombo}</p>
              <p>{badges.filter(b => wallet.badgeDays[b.id]).map(b => `${b.icon} ${b.title}`).join(' · ') || 'No badges yet — answer a quiz!'}</p>
              <p><Icon name="user" size={18} /> {myCharacters.length} characters in your library</p>
              <button className="wallet-chip" onClick={() => { setProfileId(null); setWalletOpen(true); }}>Open wallet & shop</button> <button className="wallet-chip" onClick={() => { setProfileId(null); setDiscoverTarget({ kind: 'interests' }); }}><Icon name="sparkle" size={18} /> Edit interests</button>
            </div>}
            {creator.kind === 'group' && <p className="profile-note">Fictional fan creator · fan art · not official</p>}
          </div>
          <h3 className="profile-grid-title">Posts</h3>
          {creatorPosts.length ? <div className="profile-grid">{creatorPosts.slice(0, 24).map(post =>
            <button key={post.postId} className="profile-tile" aria-label={`Open post: ${post.text.slice(0, 60)}`} onClick={() => {
              setProfileId(null); setFeedMode(creator.id === 'you' ? 'foryou' : feedMode); setFilter('all');
              setCharacterFilter(null); setArtistFilter(null);
              const idx = visible.findIndex(v => v.postId === post.postId);
              if (idx >= 0) goTo(idx); else { setView(post.seeded ? 'home' : 'mine'); setIndex(0); }
            }}>{post.character ? <CharacterArt recipe={post.character.recipe} /> : <Art id={post.artId}/>}<small>{post.quiz ? 'Quiz' : post.duet ? 'Duet' : post.story ? 'Story' : post.template ? 'Template' : label(post.topicId)}</small></button>)}
          </div> : <p className="profile-note">No posts yet on this device.</p>}
          {creator.id === 'you' && followSuggestions(social, 4).length > 0 && <>
            <h3 className="profile-grid-title">Suggested creators</h3>
            <div className="suggest-list">{followSuggestions(social, 4).map(c => <div className="suggest-row" key={c.id}><button className="suggest-who" aria-label={`Open profile of ${c.name}`} onClick={() => setProfileId(c.id)}><CreatorAvatar creator={c} size="sm" /><span><strong>{c.handle}</strong><small>{c.name}</small></span></button><button className="primary suggest-follow" aria-label={`Follow ${c.handle}`} onClick={() => setSocial(toggleFollow(c.id))}>Follow</button></div>)}</div></>}
        </section></div>; })()}
      {duetOpen && current && <div className="sheet-backdrop" onClick={() => setDuetOpen(false)}>
        <section className="sheet duet-sheet" role="dialog" aria-modal="true" aria-label="Duet this post" onClick={e => e.stopPropagation()}>
          <header><h2>Duet {creatorForPost(current).handle}</h2><button onClick={() => setDuetOpen(false)} aria-label="Close duet">×</button></header>
          <p>Your character reacts side-by-side, same music. Pick a reaction, then cast:</p>
          <div className="chips" aria-label="Duet reaction">{commentChoices.map(c => <button key={c.id} aria-pressed={duetReaction === c.text} onClick={() => setDuetReaction(c.text)}>{c.text}</button>)}</div>
          <h3>Cast your character</h3>
          <div className="art-choices">
            {myCharacters.map(a => <button key={a.artifactId} aria-label={`Duet as ${a.recipe.name}`} onClick={() => perform(() => {
              const c = creatorForPost(current);
              setPinnedId(addDuetPost(current.postId, snapshotCharacter(a), duetReaction, { version: 1, sourcePostId: current.postId, creatorId: c.id, creatorHandle: c.handle }));
              setDuetOpen(false); setFeedMode('foryou'); setFilter('all'); setView('home'); setIndex(0); scrollRef.current?.scrollTo({ top: 0 }); celebrate('confetti'); playStinger('sparkle');
            })}><CharacterArt recipe={a.recipe} />{a.recipe.name}</button>)}
            {mascotPresets.map(m => <button key={m.id} aria-label={`Duet as ${m.title}`} onClick={() => perform(() => {
              const c = creatorForPost(current);
              setPinnedId(addDuetPost(current.postId, snapshotCharacter({ version: 1, kind: 'character', artifactId: m.artifactId, createdAt: 0, updatedAt: 0, recipe: m.recipe }), duetReaction, { version: 1, sourcePostId: current.postId, creatorId: c.id, creatorHandle: c.handle }));
              setDuetOpen(false); setFeedMode('foryou'); setFilter('all'); setView('home'); setIndex(0); scrollRef.current?.scrollTo({ top: 0 }); celebrate('confetti'); playStinger('sparkle');
            })}><CharacterArt recipe={m.recipe} />{m.name}</button>)}
          </div>
        </section></div>}
      {nav(view)}
    </>}
    {walletOpen && <WalletSheet wallet={wallet} onClose={() => setWalletOpen(false)} onChange={next => { setWallet(next); refresh(); }} />}
    <ExportSheet payload={exportPayload} onClose={() => setExportPayload(null)} />
    {publishPost && <Suspense fallback={null}><PublishSheet post={publishPost} onClose={() => setPublishPost(null)} /></Suspense>}
  </main>;
}
