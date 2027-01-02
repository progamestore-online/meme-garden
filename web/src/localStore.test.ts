import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addPost, addReply, getPosts, removeOwnPost, toggleLike } from './localStore';
import worker from '../../src/static-handler';

const recipe = { version: '1', topicId: 'pets', patternId: 'pet-pattern-1', choices: { animal: 'cat', mood: 'napping' }, artId: 'cat' };
let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) });
});
describe('local prototype', () => {
  it('seeds fictional posts and persists choices, likes, replies and removal', () => {
    expect(getPosts()).toHaveLength(75);
    expect(getPosts().every(p => p.seeded)).toBe(true);
    addPost(recipe);
    const post = getPosts().find(p => !p.seeded)!;
    expect(post.text).toBe('My cat is always napping!');
    toggleLike(post.postId); addReply(post.postId, 'haha');
    expect(getPosts().find(p => p.postId === post.postId)).toMatchObject({ liked: true, likeCount: 1, replies: [{ text: 'That made me smile!' }] });
    expect(() => removeOwnPost(getPosts().find(p => p.seeded)!.postId)).toThrow();
    removeOwnPost(post.postId);
    expect(getPosts()).toHaveLength(75);
  });
  it('preserves legacy data and validates animation metadata', () => {
    const seed = getPosts()[0];
    toggleLike(seed.postId); addReply(seed.postId, 'haha');
    const id = addPost(recipe, 'party');
    expect(getPosts().find(p => p.postId === id)?.animation).toEqual({ version: 1, preset: 'party' });
    expect(getPosts().find(p => p.postId === seed.postId)).toMatchObject({ liked: true, replies: [{ text: 'That made me smile!' }] });
    expect(() => addPost(recipe, 'bad' as never)).toThrow();
    const state = JSON.parse(data.get('meme-garden-prototype-v1')!);
    state.posts.find((p: { postId: string }) => p.postId === id).animation = { version: 99, preset: 'party' };
    data.set('meme-garden-prototype-v1', JSON.stringify(state));
    expect(getPosts().find(p => p.postId === id)?.animation).toBeUndefined();
  });
  it('keeps the first-wave seed recipes stable', () => {
    const posts = getPosts();
    const artIds = ['bp-jisoo', 'bp-jennie', 'bp-rose', 'bp-lisa', 'illit-yunah', 'illit-minju', 'illit-moka', 'illit-wonhee'];
    for (const [index, artId] of artIds.entries()) {
      expect(posts.find(post => post.postId === `seed-kpop-seed-${index + 1}`)?.recipe).toEqual({
        version: '1', topicId: 'kpop', branchId: `kpop-seed-${index + 1}`, artId,
      });
    }
  });
  it('rejects unapproved recipes and replies', () => {
    expect(() => addPost({ ...recipe, artId: 'pizza' })).toThrow();
    expect(() => addPost({ ...recipe, choices: { ...recipe.choices, extra: 'x' } })).toThrow();
    expect(() => addReply(getPosts()[0].postId, '<script>')).toThrow();
  });
  it('reports corrupt or unavailable storage', () => {
    data.set('meme-garden-prototype-v1', '{');
    expect(() => getPosts()).toThrow(/invalid/i);
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error(); } });
    expect(() => getPosts()).toThrow(/unavailable/i);
  });
  it('does not expose API or WebSocket routes', async () => {
    const asset = vi.fn(async () => new Response('asset'));
    const env = { ASSETS: { fetch: asset } };
    for (const request of [new Request('https://example.test/api/posts'), new Request('https://example.test/api/rooms/new', { method: 'POST' }), new Request('https://example.test/api/rooms/abcdef/ws', { headers: { Upgrade: 'websocket' } })]) expect((await worker.fetch(request, env)).status).toBe(404);
    expect(asset).not.toHaveBeenCalled();
    expect(await (await worker.fetch(new Request('https://example.test/'), env)).text()).toBe('asset');
  });
});
