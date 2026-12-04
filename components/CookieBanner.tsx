"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import {
  GOOGLE_ANALYTICS_ID,
  createConsentState,
  readConsent,
  saveConsent,
  type ConsentState,
} from "@/lib/consent";

import { syncWebmasterID, removeWebmasterID, privacyOptOut } from "@/lib/webmasterid";

type BannerView = "summary" | "customize";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __ecosciencehubGaInitialized?: boolean;
    __ecosciencehubLastPageView?: string;
    __ecosciencehubConsentDefaults?: boolean;
  }
}

const GA_SCRIPT_ID = "ecosciencehub-google-analytics";
const isDev = process.env.NODE_ENV !== "production";

function devLog(...args: unknown[]): void {
  if (!isDev) return;
  // eslint-disable-next-line no-console
  console.info("[analytics]", ...args);
}

function ensureGtagStub(): void {
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    // Mirror Google's canonical snippet exactly: push the Arguments
    // object (not a rest array) so gtag.js and Tag Assistant see the
    // shape they expect.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

// Pushed on every page load before any consent decision.
// No network calls happen here — Consent Mode v2 defaults are first-party
// dataLayer entries that gtag.js reads once it eventually loads.
function installConsentDefaults(): void {
  ensureGtagStub();
  if (window.__ecosciencehubConsentDefaults) return;
  window.gtag?.("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  window.__ecosciencehubConsentDefaults = true;
  devLog("Consent Mode v2 defaults set to denied");
}

function loadGoogleAnalytics(): boolean {
  if (GOOGLE_ANALYTICS_ID === "") return false;
  ensureGtagStub();

  window.gtag?.("consent", "update", {
    analytics_storage: "granted",
  });

  if (!window.__ecosciencehubGaInitialized) {
    window.gtag?.("js", new Date());
    // send_page_view: false — we dispatch page_view manually on every
    // client-side route change so SPA navigations are counted exactly once.
    window.gtag?.("config", GOOGLE_ANALYTICS_ID, {
      send_page_view: false,
    });
    window.__ecosciencehubGaInitialized = true;
    devLog("GA configured", GOOGLE_ANALYTICS_ID);
  }

  if (!document.getElementById(GA_SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
      GOOGLE_ANALYTICS_ID,
    )}`;
    script.addEventListener("load", () => devLog("gtag.js loaded"));
    document.head.appendChild(script);
    devLog("gtag.js injected");
  }

  return true;
}

function sendPageView(pagePath: string): void {
  if (window.__ecosciencehubLastPageView === pagePath) return;
  window.gtag?.("event", "page_view", {
    page_path: pagePath,
    page_location: window.location.href,
    page_title: document.title,
  });
  window.__ecosciencehubLastPageView = pagePath;
  devLog("page_view", pagePath);
}

export type CookieStrings = {
  aria: string;
  title: string;
  summary: string;
  necessary_label: string;
  necessary_body: string;
  analytics_label: string;
  analytics_body: string;
  customize: string;
  save: string;
  reject: string;
  accept: string;
};

/**
 * Consent UI. This is a client component, so it cannot read the
 * fs-backed message bundle; the localized strings are resolved in the
 * layout (a server component) and passed in. They were previously
 * hard-coded English, which meant the consent notice — the one piece of
 * UI a reader has to understand to give informed consent — was
 * untranslated on every non-English page.
 */
export function CookieBanner({ strings }: { strings: CookieStrings }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [ready, setReady] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [view, setView] = useState<BannerView>("summary");
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    installConsentDefaults();
    const stored = readConsent();
    setConsent(stored);
    setAnalyticsEnabled(stored?.analytics ?? false);
    setReady(true);
  }, []);

  const decide = (analytics: boolean) => {
    const next = createConsentState(analytics && !privacyOptOut());
    saveConsent(next);
    setConsent(next);
    setAnalyticsEnabled(next.analytics);
    setPreferencesOpen(false);
    if (!next.analytics) {
      removeWebmasterID(document);
      if (consent?.analytics && readConsent()?.analytics === false) window.location.reload();
    }
  };

  useEffect(() => {
    if (!ready) return;
    syncWebmasterID(document, consent?.analytics === true);
  }, [ready, consent]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== 'ecosciencehub.cookie-consent.v1') return;
      const next = readConsent();
      if (!next?.analytics) removeWebmasterID(document);
      setConsent(next);
      setAnalyticsEnabled(next?.analytics ?? false);
      if (consent?.analytics && !next?.analytics) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [consent]);

  const showBanner = ready && (consent === null || preferencesOpen);
  const loadAnalytics = ready && consent?.analytics === true && !privacyOptOut() && GOOGLE_ANALYTICS_ID !== "";

  useEffect(() => {
    if (!loadAnalytics) return;
    if (!loadGoogleAnalytics()) return;

    const query = window.location.search.replace(/^\?/, "");
    const pagePath = query ? `${pathname}?${query}` : pathname;
    sendPageView(pagePath);
  }, [loadAnalytics, pathname]);

  return (
    <>
      {ready && !showBanner && <button type="button" className="fixed bottom-3 left-3 z-50 max-w-[calc(100vw-24px)] rounded border border-ink-line bg-white px-3 py-2 text-sm" onClick={() => setPreferencesOpen(true)}>{strings.title}</button>}
      {showBanner && (
        <section
          aria-label={strings.aria}
          className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-line bg-white/95 shadow-[0_-16px_40px_rgba(26,36,33,0.12)] backdrop-blur"
        >
          <div className="container-page flex flex-col gap-5 py-5 md:flex-row md:items-start md:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold text-ink">
                {strings.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {strings.summary}
              </p>

              {view === "customize" && (
                <div className="mt-4 grid gap-3 rounded-lg border border-ink-line bg-ink-surface p-4 text-sm">
                  <label className="flex items-start gap-3">
                    <input
                      checked
                      disabled
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-ink-line"
                    />
                    <span>
                      <span className="block font-medium text-ink">
                        {strings.necessary_label}
                      </span>
                      <span className="block text-ink-muted">
                        {strings.necessary_body}
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3">
                    <input
                      checked={analyticsEnabled}
                      onChange={(event) =>
                        setAnalyticsEnabled(event.currentTarget.checked)
                      }
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-ink-line text-primary-700 focus:ring-primary-600"
                    />
                    <span>
                      <span className="block font-medium text-ink">
                        {strings.analytics_label}
                      </span>
                      <span className="block text-ink-muted">
                        {strings.analytics_body}
                      </span>
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row md:flex-col lg:flex-row">
              {view === "summary" ? (
                <button
                  type="button"
                  onClick={() => setView("customize")}
                  className="btn-outline whitespace-nowrap"
                >
                  {strings.customize}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => decide(analyticsEnabled)}
                  className="btn-outline whitespace-nowrap"
                >
                  {strings.save}
                </button>
              )}
              <button
                type="button"
                onClick={() => decide(false)}
                className="btn-outline whitespace-nowrap"
              >
                {strings.reject}
              </button>
              <button
                type="button"
                onClick={() => decide(true)}
                className="btn-outline whitespace-nowrap"
              >
                {strings.accept}
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
