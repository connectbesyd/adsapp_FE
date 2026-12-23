import { DEFAULT_RADIUS_KM, RADII_KM } from '@adsapp/shared';

/**
 * Home's first requests, sent by a small script in the page's HTML before the app's JavaScript
 * has loaded (speed review 23 Dec 2026: on a phone the feed was only asked for after 3-4 s).
 * The app then picks the answers up instead of asking again (`takeEarly`, lib/api.ts).
 *
 * Only for a guest with a place chosen, on the plain home page: a logged-in feed needs the
 * token. The addresses must be exactly the ones `useFeed` and `useBanners` build
 * (early-request.test.ts checks); if they ever differ, the app just asks again.
 */
type EarlyWindow = Window & { __early?: { at: number; urls: Record<string, Promise<Response>> } };

/** An answer this old (the person was on another page first) is not used. */
const MAX_AGE_MS = 30_000;

export function earlyScript(apiUrl: string): string {
  const base = JSON.stringify(apiUrl.replace(/\/$/, ''));
  return `(function(){try{if(location.pathname!=='/'||location.search||localStorage.getItem('adsapp.session.user'))return;var s=JSON.parse(localStorage.getItem('adsapp.location')||'null'),l=s&&s.location;if(!l||!Number.isFinite(l.lat)||!Number.isFinite(l.lng)||typeof l.label!=='string')return;var r=${JSON.stringify(RADII_KM)}.indexOf(s.radiusKm)<0?${DEFAULT_RADIUS_KM}:s.radiusKm,w='lat='+l.lat+'&lng='+l.lng+'&radiusKm='+r,u={};[${base}+'/browse/feed?'+w+'&sort=popular&type=all&page=1',${base}+'/browse/banners?'+w].forEach(function(a){u[a]=fetch(a,{credentials:'include',headers:{Accept:'application/json'}});u[a].catch(function(){})});window.__early={at:Date.now(),urls:u}}catch(e){}})();`;
}

/** The early answer for this address, once; undefined when there is none. */
export function takeEarly(url: string): Promise<Response> | undefined {
  if (typeof window === 'undefined') return undefined;
  const early = (window as EarlyWindow).__early;
  const found = early?.urls[url];
  if (!early || !found) return undefined;
  delete early.urls[url];
  return Date.now() - early.at < MAX_AGE_MS ? found : undefined;
}
