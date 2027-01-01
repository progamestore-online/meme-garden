import { describe, expect, it } from 'vitest';
import { getOrCreatePlayerId } from '../../src/playerSession';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('player session', () => {
  it('creates a private cookie with a UUID v4', () => {
    const headers = new Headers();
    const id = getOrCreatePlayerId(new Request('https://example.test'), headers);
    expect(id).toMatch(uuid);
    expect(headers.get('Set-Cookie')).toBe(`__mgp=${id}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000`);
  });

  it('reuses an existing valid cookie', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const headers = new Headers();
    expect(getOrCreatePlayerId(new Request('https://example.test', { headers: { Cookie: `other=x; __mgp=${id}` } }), headers)).toBe(id);
    expect(headers.has('Set-Cookie')).toBe(false);
  });

  it('replaces a malformed cookie', () => {
    const headers = new Headers();
    const id = getOrCreatePlayerId(new Request('https://example.test', { headers: { Cookie: '__mgp=bad' } }), headers);
    expect(id).toMatch(uuid);
    expect(headers.get('Set-Cookie')).toContain(`__mgp=${id};`);
  });
});
