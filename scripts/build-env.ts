/**
 * The addresses each app is built with. Next.js freezes NEXT_PUBLIC_* and the
 * security headers into the build, so a missing one ships an app that calls
 * localhost, prints dead shop QR codes and allows too many hosts (red team
 * RT5-1, RT5-4). A production build therefore stops with a clear message.
 * Used by both next.config.ts files.
 */
export type BuildEnv = Record<string, string | undefined>;

const LOCAL_HOST = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.)/;

/** What is wrong with one address, or null when it can go into a production build. */
function problem(value: string | undefined): string | null {
  if (!value) return 'is missing';
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return 'is not a web address';
  }
  if (LOCAL_HOST.test(url.hostname)) return 'points at this computer';
  if (url.protocol !== 'https:') return 'must start with https://';
  if (value.includes('*')) return 'must be one address, without *';
  return null;
}

/** Throws when a production build lacks a real address. ALLOW_LOCALHOST_BUILD=1 (`pnpm build:check`) skips it. */
export function assertBuildEnv(app: string, names: string[], env: BuildEnv = process.env): void {
  if (env.ALLOW_LOCALHOST_BUILD === '1') return;
  const problems = names.flatMap((name) => {
    const what = problem(env[name]);
    return what ? [`  ${name} ${what}`] : [];
  });
  if (problems.length === 0) return;
  throw new Error(
    `The ${app} app can't be built for production:\n${problems.join('\n')}\n` +
      'Set them where it is built (Vercel: Project Settings > Environment Variables), then build again. ' +
      'Only checking that it builds on this computer? Use `pnpm build:check`.',
  );
}

/** The origin of an address ("https://media.adsapp.in"), or the fallback when it is empty or wrong. */
export function originOf(value: string | undefined, fallback: string): string {
  try {
    return value ? new URL(value).origin : fallback;
  } catch {
    return fallback;
  }
}

/** Hosts pictures may come from: our photos, private photos (signed links) and YouTube video covers. */
export function imageHosts(env: BuildEnv = process.env): string {
  return [...new Set([originOf(env.NEXT_PUBLIC_MEDIA_ORIGIN, LOCAL_S3), originOf(env.NEXT_PUBLIC_UPLOAD_ORIGIN, LOCAL_S3), 'https://i.ytimg.com'])].join(' ');
}

/** Development's file storage, the fallback when no address is set. */
export const LOCAL_S3 = 'http://localhost:9000';
