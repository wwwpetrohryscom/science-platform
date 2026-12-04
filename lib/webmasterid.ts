/** The existing EcoScienceHub CMP owns the choice; the central loader owns SDK updates. */
export const WEBMASTERID_SCRIPT_ID = 'webmasterid-consent-loader';
export const WEBMASTERID_SRC = 'https://webmasterid.com/consent.iife.min.js';
export const WEBMASTERID_SITE_ID = 'wm_2e43kf5u8ntbtlvn';
export const WEBMASTERID_ENDPOINT =
  'https://webmasterid-ingest-api.vercel.app/api/events';
const CENTRAL_KEY = `wmid:consent:v1:${WEBMASTERID_SITE_ID}`;

export function privacyOptOut(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    globalPrivacyControl?: boolean;
    msDoNotTrack?: string;
  };
  const signal =
    nav.doNotTrack ??
    (window as Window & { doNotTrack?: string }).doNotTrack ??
    nav.msDoNotTrack;
  return (
    signal === '1' || signal === 'yes' || nav.globalPrivacyControl === true
  );
}

export function hasWebmasterID(doc: Document): boolean {
  return doc.getElementById(WEBMASTERID_SCRIPT_ID) !== null;
}

export function injectWebmasterID(doc: Document): void {
  if (hasWebmasterID(doc) || privacyOptOut()) return;
  // No second consent UI: only load AFTER the site's own explicit opt-in.
  // If storage is unavailable, fail closed instead of displaying another banner.
  try {
    window.localStorage.setItem(
      CENTRAL_KEY,
      JSON.stringify({ analytics: true, at: Date.now() }),
    );
  } catch {
    return;
  }
  const el = doc.createElement('script');
  el.id = WEBMASTERID_SCRIPT_ID;
  el.defer = true;
  el.src = WEBMASTERID_SRC;
  el.setAttribute('data-wmid', WEBMASTERID_SITE_ID);
  el.setAttribute('data-endpoint', WEBMASTERID_ENDPOINT);
  el.setAttribute('data-wmid-privacy', '/en/privacy-policy');
  // Recheck after the network request: a withdrawal while loading must not start collection.
  el.addEventListener('load', () => {
    if (!doc.getElementById(WEBMASTERID_SCRIPT_ID)) removeWebmasterID(doc);
  });
  (doc.head ?? doc.documentElement).appendChild(el);
}

export function removeWebmasterID(doc: Document): void {
  for (const tag of doc.querySelectorAll<HTMLScriptElement>(
    'script[data-wmid]',
  )) {
    if (tag.dataset.wmid !== WEBMASTERID_SITE_ID) continue;
    tag.dataset.wmidAnalytics = 'off';
    tag.dataset.wmidEngagement = 'off';
  }
  doc.dispatchEvent(
    new CustomEvent('webmasterid:engagement-consent', {
      detail: { siteId: WEBMASTERID_SITE_ID, granted: false },
    }),
  );
  try {
    window.localStorage.setItem(
      CENTRAL_KEY,
      JSON.stringify({ analytics: false, at: Date.now() }),
    );
    window.localStorage.removeItem('wmid:av:v1');
  } catch {
    /* blocked storage */
  }
  for (const key of [
    'wmid:as:v1',
    'wmid:as:last:v1',
    'wmid_pending_conversions_v1',
  ]) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      /* blocked storage */
    }
  }
  // Leave the SDK tag with off flags until the clean-document reload.
  // Removing flags could reopen its analyticsAllowed() default.
  doc
    .getElementById(WEBMASTERID_SCRIPT_ID)
    ?.setAttribute('data-wmid-analytics', 'off');
}

export function syncWebmasterID(doc: Document, enabled: boolean): void {
  if (enabled && !privacyOptOut()) injectWebmasterID(doc);
  else removeWebmasterID(doc);
}
