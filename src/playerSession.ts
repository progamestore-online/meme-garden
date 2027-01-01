const PLAYER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getOrCreatePlayerId(request: Request, responseHeaders: Headers): string {
  const cookies = request.headers.get('Cookie')?.split(';') ?? [];
  const value = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith('__mgp='))?.slice(6);
  if (value && PLAYER_ID.test(value)) return value;

  const id = crypto.randomUUID();
  responseHeaders.append('Set-Cookie', `__mgp=${id}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000`);
  return id;
}
