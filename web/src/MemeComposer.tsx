import { useEffect, useState } from 'react';
import { getPatterns, resolvePattern } from '../../src/content.mjs';
import type { Topic } from '../../src/content.mjs';

type Post = { postId: string; text: string; artId: string; createdAt: number; seeded: boolean; likeCount: number; replies: { reactionId: string; text: string }[] };
const replies = [
  ['haha', 'That made me smile!'], ['wow', 'What a fun idea!'], ['same', 'I can relate!'],
  ['mood', 'I know that feeling!'], ['fire', 'That is wonderful!'],
];

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'same-origin', ...options });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

function PatternPreview({ version, topic }: { version: string; topic: Topic }) {
  const patterns = getPatterns(version, topic.id) ?? [];
  const [patternId, setPatternId] = useState(patterns[0]?.id ?? '');
  const [choices, setChoices] = useState<Record<string, string>>({});
  const pattern = patterns.find(item => item.id === patternId);
  const selected = Object.fromEntries((pattern?.slots ?? []).map(slot => [slot.id, choices[slot.id] ?? slot.choices[0]?.id]));
  const preview = pattern ? resolvePattern(version, topic.id, pattern.id, selected) : null;
  if (!pattern) return null;
  return <fieldset><legend>Try a sentence pattern</legend>
    <label>Pattern <select value={pattern.id} onChange={event => { setPatternId(event.target.value); setChoices({}); }}>
      {patterns.map(item => <option key={item.id} value={item.id}>{item.template}</option>)}
    </select></label>
    {pattern.slots.map(slot => <label key={slot.id}>{slot.id} <select value={selected[slot.id] ?? ''} onChange={event => setChoices(current => ({ ...current, [slot.id]: event.target.value }))}>
      {slot.choices.map(choice => <option key={choice.id} value={choice.id}>{choice.text}</option>)}
    </select></label>)}
    <p>Pattern preview: {preview}</p>
    <p>Pattern posting is not available yet. Choose an approved sentence below to post.</p>
  </fieldset>;
}

export default function MemeComposer() {
  const [version, setVersion] = useState('');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicId, setTopicId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [artId, setArtId] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [replyPost, setReplyPost] = useState<string | null>(null);
  const [replyId, setReplyId] = useState(replies[0][0]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const topic = topics.find(item => item.id === topicId);

  async function loadPosts() { setPosts(await api<Post[]>('/api/posts')); }
  useEffect(() => {
    let active = true;
    Promise.all([api<{ version: string; topics: Topic[] }>('/api/topics'), api<Post[]>('/api/posts')])
      .then(([data, feed]) => {
        if (!active) return;
        setVersion(data.version); setTopics(data.topics); setPosts(feed);
        const first = data.topics[0];
        if (first) { setTopicId(first.id); setBranchId(first.branches[0]?.id ?? ''); setArtId(first.art[0] ?? ''); }
      }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load the garden.'); });
    return () => { active = false; };
  }, []);

  async function perform(action: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await action(); await loadPosts(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  function changeTopic(id: string) {
    const next = topics.find(item => item.id === id);
    setTopicId(id); setBranchId(next?.branches[0]?.id ?? ''); setArtId(next?.art[0] ?? '');
  }
  return <>
    {error && <p role="alert">{error}</p>}
    <section aria-labelledby="create-heading"><h2 id="create-heading">Create a meme</h2>
      {!topic ? <p>Loading choices…</p> : <>
        <label>Topic <select value={topicId} onChange={event => changeTopic(event.target.value)}>{topics.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <PatternPreview key={topic.id} version={version} topic={topic} />
        <label>Approved sentence <select value={branchId} onChange={event => setBranchId(event.target.value)}>{topic.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.text}</option>)}</select></label>
        <label>Art <select value={artId} onChange={event => setArtId(event.target.value)}>{topic.art.map(art => <option key={art} value={art}>{art}</option>)}</select></label>
        <p>Post preview: {topic.branches.find(branch => branch.id === branchId)?.text} ({artId})</p>
        <button disabled={busy || !branchId || !artId} onClick={() => void perform(() => api('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version, topicId, branchId, artId }) }))}>Post</button>
      </>}
    </section>
    <section aria-labelledby="feed-heading"><h2 id="feed-heading">Garden feed</h2>
      {posts.length === 0 && <p>No memes yet.</p>}
      {[...posts].sort((a, b) => b.createdAt - a.createdAt).map(post => <article key={post.postId}>
        {post.seeded && <small>Fictional seed post</small>}
        <p>{post.text}</p><p>Art: {post.artId}</p>
        <button disabled={busy} onClick={() => void perform(() => api(`/api/posts/${post.postId}/like`, { method: 'POST' }))}>👍 {post.likeCount}</button>{' '}
        <button disabled={busy} onClick={() => { setReplyPost(replyPost === post.postId ? null : post.postId); setReplyId(replies[0][0]); }}>Reply</button>
        {replyPost === post.postId && <div><label>Choose a reply <select value={replyId} onChange={event => setReplyId(event.target.value)}>{replies.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
          <button disabled={busy} onClick={() => void perform(async () => { await api(`/api/posts/${post.postId}/reply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reactionId: replyId }) }); setReplyPost(null); })}>Send reply</button></div>}
        {post.replies.length > 0 && <ul aria-label="Replies">{post.replies.map((reply, index) => <li key={`${reply.reactionId}-${index}`}>{reply.text}</li>)}</ul>}
      </article>)}
    </section>
  </>;
}
