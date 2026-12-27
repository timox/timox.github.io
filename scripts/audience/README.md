# Optional audience probe

## Decision

Use the Umami HTTP API directly from a small local script, not a third-party tracker script. GitHub Pages cannot accept/store POST events. No collector, account, deployment, paid service or telemetry in audio software is included.

| | Umami | Custom collector |
|--|--|--|
| Cost | Hobby cloud free up to 100k events/month; self-hosted software free, hosting not necessarily free | Code free; hosting, storage and maintenance still needed |
| Useful stats | Page views, custom events, country, OS and referrer; dashboard ready | Exactly the dimensions implemented; country mapping and dashboard must be built |
| Privacy | No tracker cookies, but session ID derived from IP, User-Agent, website and rotating salt | Can aggregate counts without session IDs, at the cost of losing uniques and requiring server controls |
| Operations | Existing dashboard and API | Abuse/rate limits, data retention, storage, reporting, patching |

Recommend Umami initially for low operational cost. Prefer self-hosting if sovereignty and control matter more than convenience. A custom aggregate-only receiver is the stricter alternative if session measurements are unacceptable.

References: https://umami.is/pricing ; https://docs.umami.is/docs/api/sending-stats ; https://docs.umami.is/docs/sessions ; https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience

## Activation: Umami Cloud

The endpoint and public website ID supplied by the maintainer are configured in this proposed change. Merge/deploy only after completing the outstanding privacy and verification steps.

1. Choose and approve a collector (free plan or already-hosted instance); check current terms, data location, access, retention, server logs and data-processing arrangements. No automatic upgrade.
2. The public website UUID and HTTPS /api/send endpoint are configured in assets/audience.js. The Cloud endpoint documented by Umami is https://gateway.umami.is/api/send. For self-hosted, use the approved instance. Do not add tokens.
3. Confirm the selected account data region (Settings → Account), plan/retention and the site controller's privacy contact; complete privacy/index.html before deployment. See https://docs.umami.is/docs/cloud/faq and https://umami.is/privacy-faq. Before deploying default-on measurement, document the legitimate interest assessment and verify applicable consent exemptions for the configured Cloud service. Cookie-free requests alone do not establish an exemption.
4. Verify cross-origin POST access, successful ingestion and country/OS/referrer in the selected collector. Check automatic measurement, opt-out and DNT/GPC, and inspect payloads in browser devtools. No live collector was used for this PR; tests intercept requests locally.
5. To disable, empty either configuration field; no third-party requests then occur. Downloads are always normal links.

## Event semantics

- Page views: fixed allowlist of static HTML paths; no query strings, fragment, raw referrer, visitor ID, screen size or exact time zone in payload.
- timoxvasio_download / scmixer_download: activation of direct GitHub release binary links (.exe, .deb, .zip).
- timoxvasio_releases / scmixer_releases: release index or release notes link, not a binary download.
- timoxvasio_apt_guide / scmixer_apt_guide: explicitly marked project-specific Linux guide links, not package installations.
- language: the browser's main language (for example fr-FR), in Umami's language field; omitted if missing or malformed.
- tag: broad area of the browser time zone: tz-utc, tz-europe, tz-america, tz-asia, tz-africa, tz-australia, tz-pacific, tz-atlantic, tz-indian, tz-arctic, tz-antarctica or tz-other. A US city with tz-utc or tz-asia and no interaction suggests a server or VPN; no single signal is proof.
- automated: sent with the page view when `navigator.webdriver` is true. The browser declares that it is controlled by a program.
- interaction: first trusted pointer press, key press or wheel scroll of a page load, outside the opt-out panel. Sent at most once, without key, position or target. Never sent by a browser that declares itself automated.
- Referrer: origin only for a small allowlist (GitHub, Renoise, SuperCollider, common search/community sites); others and direct visits are unclassified.
- Umami receives ordinary IP and User-Agent through HTTP even with credentials omitted. It may derive pseudonymous sessions and approximate geography. Do not treat statistics as anonymous simply because there are no cookies.
- Opt-out only in localStorage, with existing sessionStorage refusals respected; no user tracking ID stored by the script. Requests already sent cannot be recalled.

Clicks and page views are lower bounds (opt-outs, blockers, navigation and delivery failures, context menu downloads), not unique users, successful downloads or installs. GitHub releases accessed directly and APT requests are invisible. No attempt is made to identify individual users and bot classification is only an estimate: a page view with neither automated nor interaction is undetermined (a bot, or a person who left without acting), and bots can hide automation or imitate input. No download is blocked or delayed for statistics. Generated APT browse pages are not instrumented.

## Test

`node --test scripts/audience/audience.test.cjs` from repository root; no dependencies.
