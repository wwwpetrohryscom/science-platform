import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Layout } from "@/components/Layout";
import { buildMetadata } from "@/lib/seo";
import {
  DEFAULT_LOCALE,
  isLocale,
  localizedPath,
  type Locale,
} from "@/lib/i18n";

type Props = { params: { locale: string } };

export function generateMetadata({ params }: Props): Metadata {
  if (!isLocale(params.locale)) return {};
  return buildMetadata({
    updatedDate: "2026-12-04",
    title: "Cookie Policy",
    description:
      "Cookie Policy for EcoScienceHub, including necessary storage, optional analytics, consent controls, and GDPR-related cookie information.",
    path: "/cookie-policy",
    locale: params.locale,
    // The policy text is English only. Advertising a French or Russian
    // alternate for a page that serves English is a false hreflang
    // claim, so non-EN renders are excluded from the index and the
    // alternate set is EN alone. Translating a legal document badly is
    // worse than not translating it; see /en/editorial-standards.
    availableLocales: [DEFAULT_LOCALE],
    noIndex: params.locale !== DEFAULT_LOCALE,
  });
}

export default function CookiePolicyPage({ params }: Props) {
  if (!isLocale(params.locale)) notFound();
  const locale: Locale = params.locale;

  return (
    <Layout locale={locale}>
      <article className="container-page py-16">
        <div className="max-w-reader">
          <p className="eyebrow">Legal</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">
            Cookie Policy
          </h1>
          <p className="mt-5 text-lg leading-8 text-ink-muted">
            This Cookie Policy explains how EcoScienceHub uses necessary storage
            and optional analytics cookies or similar technologies.
          </p>
          <p className="mt-4 text-sm text-ink-subtle">
            Last updated: December 4, 2026
          </p>

          <div className="prose-article mt-12">
            <h2>Optional WebmasterID measurement</h2>
            <p>
              WebmasterID loads only after you explicitly allow analytics in this
              site’s existing privacy choices. It measures page visits,
              interactions and visible active-time intervals. DNT and Global
              Privacy Control disable collection. Reopen privacy choices using
              the persistent button at the bottom of every page to withdraw.
              Withdrawal disables collection, clears the analytics identifiers
              and pending delivery, and reloads the document.
            </p>
            <p>
              Necessary choices remain on this origin for up to 180 days in
              ecosciencehub.cookie-consent.v1 and, after analytics has been
              enabled, wmid:consent:v1:wm_2e43kf5u8ntbtlvn. They are shared
              across this site’s languages and are not copied to other domains.
              Only after consent, WebmasterID uses wmid:av:v1 in localStorage,
              wmid:as:v1 and wmid:as:last:v1 in sessionStorage, and may use
              wmid_pending_conversions_v1 for pending browser conversion delivery.
              This integration does not set advertising cookies. Compatible SDK
              updates arrive centrally on later document loads, subject to caching.
              Data already received is not erased by changing this browser choice.
            </p>

            <h2>Data Controller</h2>
            <p>
              The data controller is HELPERG LLC. Contact:
              <a href="mailto:info@helperg.com">info@helperg.com</a>. Privacy
              contact email placeholder:
              <a href="mailto:privacy@ecosciencehub.com">
                privacy@ecosciencehub.com
              </a>
              .
            </p>

            <h2>Cookie Categories</h2>
            <h3>Necessary</h3>
            <p>
              Necessary storage is always enabled. It is used to remember your
              consent choice and support basic website operation, security, and
              accessibility.
            </p>

            <h3>Analytics</h3>
            <p>
              Analytics is optional and disabled by default. If you accept
              analytics, EcoScienceHub loads WebmasterID. Google Analytics is also
              loaded only when a measurement property is configured.
            </p>

            <h2>Consent Behavior</h2>
            <p>
              On first visit, the banner lets you accept all cookies, reject
              non-essential cookies, or customize your choice. The choice is
              stored in localStorage under a versioned consent key.
            </p>
            <p>
              Analytics scripts are not loaded before consent. Rejecting
              non-essential cookies keeps analytics disabled.
            </p>

            <h2>Managing Your Choice</h2>
            <p>
              You can change your preference at any time using the persistent
              privacy-choice button at the bottom of every page.
            </p>

            <h2>Data Processed Through Analytics</h2>
            <p>
              If analytics is accepted, processed data may include page views,
              referrers, approximate location, device/browser information, and
              interaction timing. We use this for aggregate measurement, content
              planning, performance monitoring, and product improvement.
            </p>

            <h2>GDPR Rights</h2>
            <p>
              You may have rights to access, rectify, erase, restrict, port, or
              object to processing of personal data. Contact
              <a href="mailto:info@helperg.com">info@helperg.com</a> to exercise
              rights.
            </p>

            <h2>Sources</h2>
            <ul>
              <li>
                <a href="https://commission.europa.eu/law/law-topic/data-protection/information-individuals_en">
                  European Commission: GDPR information for individuals
                </a>
              </li>
              <li>
                <a href="https://www.edpb.europa.eu/sme-data-protection-guide/faq-frequently-asked-questions/answer/how-can-i-respect-individuals-data_en">
                  European Data Protection Board: respecting individual rights
                </a>
              </li>
            </ul>

            <p>
              Related pages:{" "}
              <a href={localizedPath(locale, "/privacy-policy")}>
                Privacy Policy
              </a>
              {" and "}
              <a href={localizedPath(locale, "/terms-of-use")}>Terms of Use</a>.
            </p>
          </div>
        </div>
      </article>
    </Layout>
  );
}
