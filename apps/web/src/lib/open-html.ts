'use client';

/**
 * The policy for HTML the API renders (GST invoices). It opens as a blob: URL,
 * which runs with this app's origin, so it may not run scripts, load frames,
 * send forms or make requests: only its own inline styles and data: pictures.
 */
const POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";

/** Puts the policy first in <head> (after the doctype when there is no <head>). */
export function withLockedDownPolicy(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`;
  const at = /<head(?:\s[^>]*)?>/i.exec(html) ?? /^\s*<!doctype[^>]*>/i.exec(html);
  if (!at) return meta + html;
  const end = at.index + at[0].length;
  return html.slice(0, end) + meta + html.slice(end);
}

/**
 * Opens HTML from the API (an invoice needs the token, so it can't be a plain
 * link) in a new tab. The tab opens inside the tap, so pop-up blockers allow
 * it, and closes again if the download fails.
 */
export async function openHtmlInNewTab(load: () => Promise<string>): Promise<void> {
  const win = window.open('', '_blank');
  if (win) win.opener = null;
  let html: string;
  try {
    html = await load();
  } catch (e) {
    win?.close();
    throw e;
  }
  const url = URL.createObjectURL(new Blob([withLockedDownPolicy(html)], { type: 'text/html' }));
  if (win) win.location.href = url;
  else window.location.href = url;
  // Loaded long before this; freed so repeated invoices don't pile up in memory.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
