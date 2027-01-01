import { DurableObject } from 'cloudflare:workers';
import { Garden } from './garden';

export class GardenDO extends DurableObject {
  async fetch(request: Request): Promise<Response> {
    const playerId = request.headers.get('X-Meme-Garden-Player');
    if (!playerId) return new Response('Unauthorized', { status: 401 });
    return this.ctx.blockConcurrencyWhile(() => new Garden(this.ctx.storage).fetch(request, playerId));
  }
}
