interface Env { ASSETS: { fetch(request: Request): Promise<Response> } }
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === '/api' || path.startsWith('/api/') || (request.method !== 'GET' && request.method !== 'HEAD') || request.headers.has('Upgrade')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
