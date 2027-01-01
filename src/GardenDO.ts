import { DurableObject } from 'cloudflare:workers';

export class GardenDO extends DurableObject {
  async fetch(_request: Request): Promise<Response> {
    return new Response('ok', { status: 200 });
  }
}
