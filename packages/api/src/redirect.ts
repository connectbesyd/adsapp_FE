/**
 * Where to go after login (`?next=`): only a path on this site. Anything
 * else (`https://…`, `//evil.example`, `/\evil.example`, tabs or newlines
 * that URL parsers drop) gives `fallback`, so a crafted login link can't
 * send someone to another site once they are logged in.
 */
export function safeNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  const base = 'http://next.invalid';
  try {
    const url = new URL(next, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}
