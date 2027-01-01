import { beforeEach, describe, expect, it } from 'vitest';
import { Garden } from '../../src/garden';
import { getTopics } from '../../src/content.ts';

class MemoryStorage {
  data = new Map<string, unknown>();
  async get<T>(key: string): Promise<T | undefined> { return structuredClone(this.data.get(key)) as T | undefined; }
  async put(key: string, value: unknown) { this.data.set(key, structuredClone(value)); }
}
const valid = { version: '1', topicId: 'pets', branchId: 'pet-nap', artId: 'cat' };
let garden: Garden;
let storage: MemoryStorage;
const call = (path: string, player: string, method = 'GET', body?: unknown) => garden.fetch(new Request(`https://example.test${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), player);

beforeEach(() => { storage = new MemoryStorage(); garden = new Garden(storage); });

describe('garden API', () => {
  it('resolves every approved branch and compatible art', async () => {
    const topics = getTopics('1')!;
    expect(getTopics('unknown')).toBeNull();
    for (const topic of topics) for (const branch of topic.branches) for (const artId of topic.art) {
      const result = await garden.createPost(`${branch.id}-${artId}`, { version: '1', topicId: topic.id, branchId: branch.id, artId });
      expect(result.status).toBe(201);
      const posts = await garden.getPosts(`${branch.id}-${artId}`);
      expect(posts[0]).toMatchObject({ topicId: topic.id, branchId: branch.id, artId, text: branch.text });
    }
  });
  it('rejects unknown keys, missing fields, arbitrary text and malformed JSON', async () => {
    for (const body of [{ ...valid, extra: 1 }, { topicId: 'pets' }, { ...valid, text: '<script>' }, { ...valid, artId: 'https://example.test' }]) expect((await call('/api/posts', 'a', 'POST', body)).status).toBe(400);
    expect((await garden.fetch(new Request('https://example.test/api/posts', { method: 'POST', body: '{' }), 'a')).status).toBe(400);
  });
  it('stores a copy of the immutable recipe and hides owner IDs', async () => {
    const input = { ...valid };
    const created = await garden.createPost('private-owner', input);
    input.artId = 'dog';
    const posts = await garden.getPosts('private-owner');
    expect(posts[0]).toMatchObject({ artId: 'cat', postId: (created.body as { postId: string }).postId });
    expect(JSON.stringify(posts)).not.toContain('private-owner');
  });
  it('toggles likes and validates bounded preset replies', async () => {
    const { body } = await garden.createPost('a', valid);
    const id = (body as { postId: string }).postId;
    for (const liked of [true, false, true]) expect(await (await call(`/api/posts/${id}/like`, 'b', 'POST')).json()).toEqual({ liked, count: liked ? 1 : 0 });
    expect((await call(`/api/posts/${id}/reply`, 'b', 'POST', { reactionId: 'unknown' })).status).toBe(400);
    expect((await call(`/api/posts/${id}/reply`, 'b', 'POST', { reactionId: 'haha', text: 'unsafe' })).status).toBe(400);
    for (let i = 0; i < 5; i++) expect((await call(`/api/posts/${id}/reply`, 'b', 'POST', { reactionId: 'haha' })).status).toBe(200);
    expect((await call(`/api/posts/${id}/reply`, 'b', 'POST', { reactionId: 'haha' })).status).toBe(429);
  });
  it('enforces ownership and filters own posts', async () => {
    const { body } = await garden.createPost('a', valid);
    const id = (body as { postId: string }).postId;
    await garden.createPost('b', valid);
    expect((await (await call('/api/posts?own=1', 'a')).json()).length).toBe(1);
    expect((await call(`/api/posts/${id}`, 'b', 'DELETE')).status).toBe(403);
    expect((await call(`/api/posts/${id}`, 'a', 'DELETE')).status).toBe(200);
    expect((await call(`/api/posts/${id}/like`, 'b', 'POST')).status).toBe(404);
    expect((await call(`/api/posts/${id}/reply`, 'b', 'POST', { reactionId: 'haha' })).status).toBe(404);
  });
  it('caps posts per player and seeds three fictional posts once', async () => {
    expect((await garden.getPosts()).filter(p => p.seeded)).toHaveLength(3);
    for (let i = 0; i < 20; i++) expect((await garden.createPost('a', valid)).status).toBe(201);
    expect((await garden.createPost('a', valid)).status).toBe(429);
    expect((await garden.getPosts()).filter(p => p.seeded)).toHaveLength(3);
  });
});
