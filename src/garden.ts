import { content, resolveRecipe, resolvePattern } from './content.mjs';

type BranchRecipe = { version: string; topicId: string; branchId: string; artId: string };
type PatternRecipe = { version: string; topicId: string; patternId: string; choices: Record<string, string>; artId: string };
type Recipe = BranchRecipe | PatternRecipe;
type Post = { postId: string; playerId: string; recipe: Recipe; text?: string; createdAt: number; seeded: boolean; deleted: boolean; likes: string[]; replies: { playerId: string; reactionId: string }[] };
type Storage = { get<T>(key: string): Promise<T | undefined>; put(key: string, value: unknown): Promise<void> };
const replies: Record<string, string> = { haha: 'That made me smile!', wow: 'What a fun idea!', same: 'I can relate!', mood: 'I know that feeling!', fire: 'That is wonderful!' };

export class Garden {
  constructor(private storage: Storage) {}

  private async read(): Promise<Post[]> {
    const posts = await this.storage.get<Post[]>('posts');
    if (posts) return posts;
    const seeds: Post[] = content.topics.slice(0, 3).map((topic: typeof content.topics[number]) => ({
      postId: crypto.randomUUID(), playerId: 'seed', createdAt: Date.now(), seeded: true, deleted: false, likes: [], replies: [],
      recipe: { version: content.version, topicId: topic.id, branchId: topic.branches[0].id, artId: topic.art[0] },
    }));
    await this.storage.put('posts', seeds);
    return seeds;
  }

  async createPost(playerId: string, input: unknown) {
    let recipe: Recipe | null = resolveRecipe(input);
    let text: string | undefined;
    if (!recipe && input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).sort().join(',') === 'artId,choices,patternId,topicId,version') {
      const value = input as Record<string, unknown>;
      const topic = content.topics.find(t => t.id === value.topicId);
      if (typeof value.version === 'string' && typeof value.topicId === 'string' && typeof value.patternId === 'string' && typeof value.artId === 'string' && topic?.art.includes(value.artId)) {
        const resolved = resolvePattern(value.version, value.topicId, value.patternId, value.choices);
        if (resolved?.trim()) {
          text = resolved;
          recipe = { version: value.version, topicId: value.topicId, patternId: value.patternId, choices: { ...(value.choices as Record<string, string>) }, artId: value.artId };
        }
      }
    }
    if (!recipe) return { status: 400, body: { error: 'Invalid recipe' } };
    const posts = await this.read();
    const now = Date.now();
    if (posts.filter(p => p.playerId === playerId && p.createdAt > now - 60_000 && p.createdAt <= now).length >= 3) return { status: 429, body: { error: 'Posting too quickly' } };
    if (posts.filter(p => p.playerId === playerId).length >= 20) return { status: 429, body: { error: 'Post limit reached' } };
    const postId = crypto.randomUUID();
    posts.push({ postId, playerId, recipe, ...(text === undefined ? {} : { text }), createdAt: now, seeded: false, deleted: false, likes: [], replies: [] });
    await this.storage.put('posts', posts);
    return { status: 201, body: { postId, ...(text === undefined ? {} : { text }) } };
  }

  async getPosts(playerId?: string) {
    const posts = await this.read();
    return posts.filter(p => !p.deleted && (!playerId || p.playerId === playerId)).map(p => {
      const topic = content.topics.find((t: typeof content.topics[number]) => t.id === p.recipe.topicId);
      const branch = 'branchId' in p.recipe ? topic?.branches.find(b => b.id === (p.recipe as BranchRecipe).branchId) : undefined;
      return { postId: p.postId, ...p.recipe, text: p.text ?? branch?.text, createdAt: p.createdAt, seeded: p.seeded, likeCount: p.likes.length, replies: p.replies.map(r => ({ reactionId: r.reactionId, text: replies[r.reactionId] })) };
    });
  }

  async likePost(postId: string, playerId: string) {
    const posts = await this.read();
    const post = posts.find(p => p.postId === postId && !p.deleted);
    if (!post) return { status: 404, body: { error: 'Post not found' } };
    const index = post.likes.indexOf(playerId);
    if (index < 0) post.likes.push(playerId); else post.likes.splice(index, 1);
    await this.storage.put('posts', posts);
    return { status: 200, body: { liked: index < 0, count: post.likes.length } };
  }

  async replyPost(postId: string, playerId: string, reactionId: unknown) {
    if (typeof reactionId !== 'string' || !Object.hasOwn(replies, reactionId)) return { status: 400, body: { error: 'Invalid reply' } };
    const posts = await this.read();
    const post = posts.find(p => p.postId === postId && !p.deleted);
    if (!post) return { status: 404, body: { error: 'Post not found' } };
    if (post.replies.filter(r => r.playerId === playerId).length >= 5) return { status: 429, body: { error: 'Reply limit reached' } };
    post.replies.push({ playerId, reactionId });
    await this.storage.put('posts', posts);
    return { status: 200, body: { ok: true } };
  }

  async deletePost(postId: string, playerId: string) {
    const posts = await this.read();
    const post = posts.find(p => p.postId === postId && !p.deleted);
    if (!post) return { status: 404, body: { error: 'Post not found' } };
    if (post.playerId !== playerId) return { status: 403, body: { error: 'Forbidden' } };
    post.deleted = true;
    await this.storage.put('posts', posts);
    return { status: 200, body: { ok: true } };
  }

  async fetch(request: Request, playerId: string): Promise<Response> {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/posts\/([0-9a-f-]+)(?:\/(like|reply))?$/i);
    if (url.pathname === '/api/posts' && request.method === 'GET') return Response.json(await this.getPosts(url.searchParams.get('own') === '1' ? playerId : undefined));
    if ((request.method === 'POST' || request.method === 'DELETE') && Number(request.headers.get('Content-Length')) > 4096) return Response.json({ error: 'Body too large' }, { status: 413 });
    if (match && (match[2] === 'like' || request.method === 'DELETE') && request.body !== null) return Response.json({ error: 'Unexpected body' }, { status: 400 });
    let result;
    if (url.pathname === '/api/posts' && request.method === 'POST') {
      try { result = await this.createPost(playerId, await request.json()); } catch (e) { if (!(e instanceof SyntaxError)) throw e; return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
    } else if (match && request.method === 'POST' && match[2] === 'like') {
      result = await this.likePost(match[1], playerId);
    } else if (match && request.method === 'POST' && match[2] === 'reply') {
      let body: unknown;
      try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
      if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).join() !== 'reactionId') return Response.json({ error: 'Invalid reply' }, { status: 400 });
      result = await this.replyPost(match[1], playerId, (body as { reactionId: unknown }).reactionId);
    } else if (match && request.method === 'DELETE' && !match[2]) {
      result = await this.deletePost(match[1], playerId);
    } else return Response.json({ error: 'Not found' }, { status: 404 });
    return Response.json(result.body, { status: result.status });
  }
}
