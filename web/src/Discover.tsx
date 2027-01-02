// Wave 3: Discover/search, sound pages, hashtag pages, notifications,
// interest onboarding. Dark, lean, reuses profile/hub styles.
import { useMemo, useState } from 'react';
import { Art } from './Art';
import { Icon } from './Icon';
import { CharacterArt } from './CharacterArt';
import type { Post } from './localStore';
import { musicCatalogue, playMusic, stopMusic } from './music';
import { creators, creatorForPost } from './social';
import { templates } from './templates';
import { libraryRecords, libraryCardText } from './kpopLibrary';
import { storyScripts } from './stories';
import { addRecentSearch, clearRecentSearches, hashtagsFor, matches,
  postsWithSound, postsWithTag, toggleFavSound, toggleFollowTag, trendingTags } from './discover';
import type { DiscoverState, GardenNotif } from './discover';
import { EventCalendar, EventRoom } from './Events';
import type { EventInstance } from './events';
import type { Wallet } from './rewards';

export type DiscoverTarget =
  | { kind: 'discover' } | { kind: 'sound'; clipId: string }
  | { kind: 'tag'; tag: string } | { kind: 'notifs' } | { kind: 'interests' }
  | { kind: 'events' };

const kindLabel = (p: Post) => p.quiz ? 'Quiz' : p.duet ? 'Duet' : p.story ? 'Story' : p.template ? 'Template' : 'Meme';
export function PostGrid({ posts, onOpen }: { posts: Post[]; onOpen: (p: Post) => void }) {
  if (!posts.length) return <p className="profile-note">No posts here yet.</p>;
  return <div className="profile-grid">{posts.slice(0, 24).map(post =>
    <button key={post.postId} className="profile-tile" aria-label={`Open post: ${post.text.slice(0, 60)}`}
      onClick={() => onOpen(post)}>
      {post.character ? <CharacterArt recipe={post.character.recipe} /> : <Art id={post.artId} />}
      <small>{kindLabel(post)} · {post.likeCount} likes</small></button>)}
  </div>;
}

type Props = {
  target: DiscoverTarget; posts: Post[]; topics: { id: string; label: string }[];
  groups: string[]; notifs: GardenNotif[]; state: DiscoverState;
  onState: (s: DiscoverState) => void; onClose: () => void;
  onOpenPost: (p: Post) => void; onOpenProfile: (id: string) => void;
  onUseSound: (clipId: string) => void; onOpenTemplates: () => void;
  onOpenKnowledge: () => void; onNotifAction: (n: GardenNotif) => void;
  onSaveInterests: (interests: string[]) => void; soundOn: boolean;
  onOpenSound: (clipId: string) => void; onOpenPostTag: (tag: string) => void; onOpenTopics: () => void;
  onWallet: (w: Wallet) => void;
};
export function DiscoverPage(props: Props) {
  const { target, posts, state, onState } = props;
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState<EventInstance | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>(state.interests ?? []);
  // Hooks must run before every early return below (room/sound/tag/...).
  const trending = useMemo(() => [...posts].sort((a, b) => b.likeCount - a.likeCount).slice(0, 9), [posts]);
  const q = query.trim();
  const preview = (clipId: string) => {
    if (playing === clipId) { stopMusic(); setPlaying(null); }
    else { playMusic(clipId); setPlaying(clipId); }
  };
  const head = (title: string, sub?: string) => <header>
    <button className="back-button" onClick={props.onClose} aria-label="Back to feed">‹ Feed</button>
    <h1>{title}</h1>{sub && <p>{sub}</p>}</header>;

  if (room) return <EventRoom instance={room} onBack={() => setRoom(null)} onWallet={props.onWallet} />;
  if (target.kind === 'events') {
    return <section className="create-hub discover" aria-label="Live events">
      {head('Live events', 'Rolling local schedule — one event is always joinable now as a demo')}
      <EventCalendar onJoin={setRoom} />
    </section>;
  }
  if (target.kind === 'sound') {
    const clip = musicCatalogue.find(c => c.id === target.clipId) ?? musicCatalogue[0];
    const using = postsWithSound(posts, clip.id);
    const fav = state.favSounds.includes(clip.id);
    return <section className="create-hub discover" aria-label={`Sound ${clip.title}`}>
      {head(clip.title, `${clip.moods.join(' · ')} · ${clip.bpm} BPM · PGS Music Library, free for all PGS games`)}
      <div className="chips">
        <button onClick={() => preview(clip.id)} aria-pressed={playing === clip.id}>
          <Icon name={playing === clip.id ? 'pause' : 'play'} size={18} /> {playing === clip.id ? 'Stop preview' : 'Preview'}</button>
        <button className="primary" onClick={() => { stopMusic(); props.onUseSound(clip.id); }}><Icon name="palette" size={18} /> Use this sound</button>
        <button aria-pressed={fav} onClick={() => onState(toggleFavSound(clip.id))}>
          <Icon name="star" size={18} filled={fav} /> {fav ? 'Favourite' : 'Favourite sound'}</button>
      </div>
      <h3 className="profile-grid-title">Posts using this sound · {using.length}</h3>
      <PostGrid posts={using} onOpen={props.onOpenPost} />
    </section>;
  }
  if (target.kind === 'tag') {
    const tagged = postsWithTag(posts, target.tag);
    const following = state.followedTags.includes(target.tag);
    return <section className="create-hub discover" aria-label={`Hashtag ${target.tag}`}>
      {head(target.tag, `${tagged.length} posts in your garden`)}
      <div className="chips"><button className="primary" aria-pressed={following}
        onClick={() => onState(toggleFollowTag(target.tag))}>
        {following ? 'Following tag ✓' : 'Follow tag'}</button></div>
      <PostGrid posts={tagged} onOpen={props.onOpenPost} />
    </section>;
  }
  if (target.kind === 'notifs') {
    return <section className="create-hub discover" aria-label="Notifications">
      {head('Notifications', 'Local only — nothing leaves this device')}
      {props.notifs.length ? <div className="notif-list">{props.notifs.map(n =>
        <button key={n.id} className={`notif-row${state.readNotifs.includes(n.id) ? ' read' : ''}`}
          onClick={() => props.onNotifAction(n)}>
          <span aria-hidden="true">{n.icon}</span>
          <span><strong>{n.title}</strong><small>{n.body}</small></span>
          {!state.readNotifs.includes(n.id) && <i className="unread-dot" aria-label="Unread" />}
        </button>)}</div>
        : <p className="profile-note">All caught up</p>}
    </section>;
  }
  if (target.kind === 'interests') {
    const options = [...props.topics.map(t => ({ id: t.id, label: t.label.replace(/[^\p{L}\p{N} -]/gu, '').trim() })),
      ...props.groups.map(g => ({ id: `group:${g}`, label: g }))];
    const toggle = (id: string) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
    return <section className="create-hub discover" aria-label="Your interests">
      {head('What do you love?', 'Pick topics and groups — your For You feed starts here. Skip anytime.')}
      <div className="chips">{options.map(o =>
        <button key={o.id} aria-pressed={picked.includes(o.id)} onClick={() => toggle(o.id)}>{o.label}</button>)}</div>
      <div className="chips discover-actions">
        <button className="primary" onClick={() => props.onSaveInterests(picked)}>Save interests</button>
        <button onClick={() => props.onSaveInterests(state.interests ?? [])}>Skip for now</button>
      </div>
    </section>;
  }

  // Discover / search
  const foundPosts = q ? posts.filter(p => matches(q, p.text, p.topicId, hashtagsFor(p).join(' '),
    creatorForPost(p).handle, creatorForPost(p).name)).slice(0, 12) : [];
  const foundCreators = q ? creators.filter(c => c.id !== 'you' && matches(q, c.handle, c.name)).slice(0, 6) : [];
  const foundSounds = (q ? musicCatalogue.filter(c => matches(q, c.title, c.moods.join(' ')))
    : musicCatalogue.filter(c => state.favSounds.includes(c.id))).slice(0, 12);
  const foundTags = trendingTags(posts, 30).filter(t => !q || matches(q, t.tag)).slice(0, 10);
  const foundTemplates = q ? templates.filter(t => matches(q, t.title, t.category, t.subcategory)).slice(0, 6) : [];
  const foundQuiz = q ? libraryRecords.filter(r => (r.type === 'quiz' || r.type === 'trivia')
    && matches(q, libraryCardText(r), r.groupId)).slice(0, 6) : [];
  const stories = posts.filter(p => p.story).slice(0, 6);
  const quizzes = posts.filter(p => p.quiz).slice(0, 6);
  const search = (term: string) => { setQuery(term); if (term.trim()) onState(addRecentSearch(term)); };
  return <section className="create-hub discover" aria-label="Discover and search">
    {head('Discover')}
    <div className="chips"><button onClick={props.onOpenTopics}><Icon name="sliders" size={18} /> Topics & feed options</button></div>
    <label><span className="sr-only">Search posts, creators, sounds, tags</span>
      <input type="search" className="discover-search" aria-label="Search posts, creators, sounds, tags"
        placeholder="Search posts, creators, sounds, #tags…"
        value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') search(query); }} /></label>
    {!q && <EventCalendar onJoin={setRoom} />}
    {!q && state.recentSearches.length > 0 && <>
      <h3 className="profile-grid-title">Recent searches</h3>
      <div className="chips">{state.recentSearches.map(r =>
        <button key={r} onClick={() => setQuery(r)}>{r}</button>)}
        <button onClick={() => onState(clearRecentSearches())}>Clear</button></div></>}
    <h3 className="profile-grid-title">{q ? 'Hashtags' : 'Trending tags'}</h3>
    <div className="chips">{foundTags.map(t =>
      <button key={t.tag} onClick={() => props.onOpenPostTag(t.tag)}>{t.tag} · {t.count}</button>)}</div>
    {(foundSounds.length > 0 || !q) && <>
      <h3 className="profile-grid-title">{q ? 'Sounds' : 'Favourite sounds'}</h3>
      {foundSounds.length ? <div className="notif-list">{foundSounds.map(c =>
        <div key={c.id} className="notif-row sound-row">
          <button className="sound-main" aria-label={`Open sound ${c.title}`}
            onClick={() => props.onOpenSound(c.id)}>
            <span aria-hidden="true"><Icon name="disc" size={26} /></span>
            <span><strong>{c.title}</strong><small>{c.moods.slice(0, 3).join(' · ')} · {c.bpm} BPM</small></span>
          </button>
          <button aria-label={`${playing === c.id ? 'Stop' : 'Preview'} ${c.title}`}
            onClick={() => preview(c.id)}><Icon name={playing === c.id ? 'pause' : 'play'} /></button>
          <button aria-label={`${state.favSounds.includes(c.id) ? 'Unfavourite' : 'Favourite'} ${c.title}`}
            aria-pressed={state.favSounds.includes(c.id)}
            onClick={() => onState(toggleFavSound(c.id))}><Icon name="star" filled={state.favSounds.includes(c.id)} /></button>
        </div>)}</div>
        : <p className="profile-note">Tap the star on any sound to keep it here. All {musicCatalogue.length} PGS tracks are searchable.</p>}</>}
    {q && <>
      {foundCreators.length > 0 && <><h3 className="profile-grid-title">Creators</h3>
        <div className="chips">{foundCreators.map(c =>
          <button key={c.id} onClick={() => props.onOpenProfile(c.id)}>{c.handle}</button>)}</div></>}
      <h3 className="profile-grid-title">Posts</h3>
      <PostGrid posts={foundPosts} onOpen={props.onOpenPost} />
      {foundTemplates.length > 0 && <><h3 className="profile-grid-title">Templates</h3>
        <div className="chips">{foundTemplates.map(t =>
          <button key={t.id} onClick={props.onOpenTemplates}><Icon name="film" size={18} /> {t.title}</button>)}</div></>}
      {foundQuiz.length > 0 && <><h3 className="profile-grid-title">Quiz cards</h3>
        <div className="chips">{foundQuiz.map(r =>
          <button key={r.id} onClick={props.onOpenKnowledge}><Icon name="quiz" size={18} /> {libraryCardText(r).slice(0, 48)}…</button>)}</div></>}
      {!foundPosts.length && !foundCreators.length && !foundSounds.length && !foundTemplates.length && !foundQuiz.length
        && <p className="profile-note">Nothing found for “{q}”. Try a group, topic or sound mood.</p>}
    </>}
    {!q && <>
      <h3 className="profile-grid-title">Trending posts</h3>
      <PostGrid posts={trending} onOpen={props.onOpenPost} />
      <h3 className="profile-grid-title">New stories</h3>
      <PostGrid posts={stories} onOpen={props.onOpenPost} />
      <p className="profile-note">{storyScripts.length} story scripts to cast in Create → Story.</p>
      <h3 className="profile-grid-title">Top quizzes</h3>
      <PostGrid posts={quizzes} onOpen={props.onOpenPost} />
    </>}
  </section>;
}
