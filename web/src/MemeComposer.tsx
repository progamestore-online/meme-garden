import { useEffect, useState } from 'react';
import { content, getPatterns, resolvePattern } from '../../src/content.mjs';
import { addPost, addReply, getPosts, removeOwnPost, toggleLike } from './localStore';
import type { Post } from './localStore';
import { artAssets } from './artAssets';

const replies = content.replies.map(reply => [reply.id, reply.text]);
const label = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

function Art({ id }: { id: string }) {
  return <div className={`art art-${id}`} aria-label={`${artAssets[id] ?? label(id)} illustration`} role="img">
    <svg viewBox="0 0 200 130" aria-hidden="true">
      {(id === 'cat' || id === 'dog') && <g><ellipse cx="100" cy="78" rx="48" ry="39" fill="#f4b67d"/><path d={id === 'cat' ? 'M62 62 L63 21 L89 44 M111 44 L137 21 L138 62' : 'M64 43 Q36 26 47 83 L64 73 M136 43 Q164 26 153 83 L136 73'} fill="#e59369" stroke="#754937" strokeWidth="4" strokeLinejoin="round"/><circle cx="84" cy="72" r="4" fill="#493a35"/><circle cx="116" cy="72" r="4" fill="#493a35"/><path d="M94 85 Q100 94 106 85" fill="none" stroke="#754937" strokeWidth="4" strokeLinecap="round"/></g>}
      {id === 'pizza' && <g><path d="M42 35 Q100 12 158 35 L100 116 Z" fill="#ffd873" stroke="#cb814d" strokeWidth="6" strokeLinejoin="round"/><path d="M42 35 Q100 12 158 35" fill="none" stroke="#eaa36c" strokeWidth="13" strokeLinecap="round"/><circle cx="85" cy="53" r="8" fill="#e77a69"/><circle cx="116" cy="55" r="8" fill="#e77a69"/><circle cx="100" cy="81" r="8" fill="#e77a69"/></g>}
      {id === 'pancake' && <g><ellipse cx="100" cy="101" rx="67" ry="12" fill="#fff"/><path d="M45 75 V91 Q100 115 155 91 V75" fill="#d99159"/><ellipse cx="100" cy="75" rx="55" ry="17" fill="#f4c77d"/><path d="M49 57 V72 Q100 95 151 72 V57" fill="#df9f5e"/><ellipse cx="100" cy="57" rx="51" ry="16" fill="#f8d391"/><rect x="91" y="45" width="20" height="12" rx="3" fill="#ffe88e"/></g>}
      {id === 'pencil' && <g transform="rotate(38 100 65)"><rect x="82" y="20" width="36" height="80" rx="5" fill="#f8c75e"/><path d="M82 100 L100 122 L118 100" fill="#e6ad80"/><path d="M94 115 L100 122 L106 115" fill="#55483e"/><path d="M82 35 H118" stroke="#ed8f80" strokeWidth="12"/></g>}
      {id === 'book' && <g><path d="M100 108 Q72 90 40 98 V30 Q72 22 100 39 Q128 22 160 30 V98 Q128 90 100 108Z" fill="#fff9ed" stroke="#65978a" strokeWidth="5" strokeLinejoin="round"/><path d="M100 39 V108 M53 48 Q70 45 87 53 M113 53 Q130 45 147 48 M53 64 Q70 61 87 69 M113 69 Q130 61 147 64" fill="none" stroke="#a6c8b4" strokeWidth="3"/></g>}
    </svg>
  </div>;
}
export default function MemeComposer() {
  const version = content.version;
  const topics = content.topics;
  const [topicId, setTopicId] = useState(topics[0]?.id ?? '');
  const [patternId, setPatternId] = useState(topics[0]?.patterns[0]?.id ?? '');
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [artId, setArtId] = useState(topics[0]?.art[0] ?? '');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyPost, setReplyPost] = useState<string | null>(null);
  const [replyId, setReplyId] = useState(replies[0][0]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const topic = topics.find(item => item.id === topicId);
  const patterns = getPatterns(version, topicId) ?? [];
  const pattern = patterns.find(item => item.id === patternId);
  const selected = Object.fromEntries((pattern?.slots ?? []).map(slot => [slot.id, choices[slot.id] ?? slot.choices[0]?.id]));
  const preview = pattern ? resolvePattern(version, topicId, pattern.id, selected) : null;
  useEffect(() => {
    try { setPosts(getPosts()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load the garden.'); }
    finally { setLoading(false); }
  }, []);
  function perform(action: () => void) {
    setBusy(true); setError('');
    try { action(); setPosts(getPosts()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  function changeTopic(id: string) {
    const next = topics.find(item => item.id === id);
    setTopicId(id); setPatternId(next?.patterns[0]?.id ?? ''); setChoices({}); setArtId(next?.art[0] ?? '');
  }
  return <>
    {error && <p className="notice error" role="alert">{error}</p>}
    <section className="composer" aria-labelledby="create-heading">
      <div className="section-heading"><div><span className="eyebrow">A little creativity grows here</span><h2 id="create-heading">Make a meme</h2></div><span className="heading-icon" aria-hidden="true">✿</span></div>
      {!topic ? <p className="notice">{loading ? 'Loading choices…' : 'Choices are unavailable right now.'}</p> : <>
        <div className="step"><div className="step-title"><span>1</span><h3>Pick a topic</h3></div><div className="chips">{topics.map(item => <button className="chip" aria-pressed={topicId === item.id} key={item.id} onClick={() => changeTopic(item.id)}>{item.label}</button>)}</div></div>
        <div className="step"><div className="step-title"><span>2</span><h3>Build your sentence</h3></div><p className="hint">Choose a starting idea, then make it yours.</p>
          <div className="pattern-list" aria-label="Sentence patterns">{patterns.map((item, index) => <button className="pattern" aria-pressed={patternId === item.id} key={item.id} onClick={() => { setPatternId(item.id); setChoices({}); }}><span>Idea {index + 1}</span>{item.template.replace(/\{([^}]+)\}/g, '___')}</button>)}</div>
          {pattern?.slots.map(slot => <div className="slot" key={slot.id}><h4>Choose {label(slot.id).toLowerCase()}</h4><div className="chips">{slot.choices.map(choice => <button className="chip" aria-pressed={selected[slot.id] === choice.id} key={choice.id} onClick={() => setChoices(current => ({ ...current, [slot.id]: choice.id }))}>{choice.text}</button>)}</div></div>)}
        </div>
        <div className="step"><div className="step-title"><span>3</span><h3>Choose your art</h3></div><div className="art-choices">{topic.art.map(art => <button className="art-choice" aria-pressed={artId === art} key={art} onClick={() => setArtId(art)}><Art id={art}/><span>{label(art)}</span></button>)}</div></div>
        <div className="preview"><span className="eyebrow">Your preview</span><div className="preview-content"><Art id={artId}/><p>{preview}</p></div></div>
        <button className="primary" disabled={busy || !preview || !artId} onClick={() => perform(() => addPost({ version, topicId, patternId, choices: selected, artId }))}>Post to the garden <span aria-hidden="true">↗</span></button>
      </>}
    </section>
    <section className="feed" aria-labelledby="feed-heading"><div className="section-heading"><div><span className="eyebrow">Saved on this device</span><h2 id="feed-heading">The feed</h2></div><span className="heading-icon" aria-hidden="true">✦</span></div>
      {loading ? <p className="notice" role="status">Loading the garden…</p> : posts.length === 0 && !error ? <p className="notice">The garden is quiet. Plant the first meme!</p> : null}
      {[...posts].sort((a, b) => b.createdAt - a.createdAt).map(post => <article className="post" key={post.postId}>
        <div className="post-author"><span className="avatar" aria-hidden="true">✿</span><div><strong>{post.seeded ? 'Garden inspiration' : 'Your meme'}</strong><small>{post.seeded ? 'Fictional example' : 'Saved on this device'}</small></div></div>
        <div className="meme"><Art id={post.artId}/><p>{post.text}</p></div>
        <div className="badges"><span>{label(post.topicId)}</span><span>{label(post.branchId ?? post.patternId ?? 'sentence')}</span><span>{label(post.artId)}</span></div>
        <div className="post-actions"><button disabled={busy} aria-pressed={post.liked} onClick={() => perform(() => toggleLike(post.postId))}>👍 <span>{post.likeCount}</span><span className="sr-only"> likes</span></button><button disabled={busy} aria-expanded={replyPost === post.postId} onClick={() => { setReplyPost(replyPost === post.postId ? null : post.postId); setReplyId(replies[0][0]); }}>Reply</button>{!post.seeded && <button disabled={busy} aria-label="Remove your meme" onClick={() => perform(() => removeOwnPost(post.postId))}>? Remove</button>}</div>
        {replyPost === post.postId && <div className="reply-picker"><h3>Pick a reply</h3><div className="chips">{replies.map(([id, text]) => <button className="chip" aria-pressed={replyId === id} key={id} onClick={() => setReplyId(id)}>{text}</button>)}</div><button className="primary" disabled={busy} onClick={() => perform(() => { addReply(post.postId, replyId); setReplyPost(null); })}>Send reply</button></div>}
        {post.replies.length > 0 && <ul className="replies" aria-label="Replies">{post.replies.map((reply, index) => <li key={`${reply.reactionId}-${index}`}><span className="avatar small" aria-hidden="true">✿</span><div><strong>Your reply</strong><p>{reply.text}</p></div></li>)}</ul>}
      </article>)}
    </section>
  </>;
}
