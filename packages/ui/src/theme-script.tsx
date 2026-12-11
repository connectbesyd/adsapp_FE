/*
 * Light / dark theme. The choice is kept in localStorage per browser. `<html data-theme>` always
 * holds the theme in use ("light" or "dark"); styles.css swaps the colour tokens on it.
 * No 'use client': the script is rendered by the (server) root layouts.
 */

export const THEME_KEY = 'adsapp-theme';
export const THEME_CHANGE_EVENT = 'adsapp-theme-change';
export const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Runs in <head> before the first paint, so a dark page never flashes white. It also follows the
 * device setting while the choice is "system", and other tabs when the choice changes there.
 * Keep it in step with `applyTheme` in theme.tsx.
 */
export const themeScript = `(function(){var k=${JSON.stringify(THEME_KEY)},q=matchMedia(${JSON.stringify(DARK_QUERY)});function a(){var p=null;try{p=localStorage.getItem(k)}catch(e){}var d=p==='dark'||(p!=='light'&&q.matches),h=document.documentElement;h.dataset.theme=d?'dark':'light';h.style.colorScheme=d?'dark':'light'}a();q.addEventListener('change',a);addEventListener('storage',function(e){if(e.key===k)a()})})();`;

/** Put in the root layout's <head>. The <html> element needs `suppressHydrationWarning`. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
