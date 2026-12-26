/* Optional site-only audience measurement. Requires visitor opt-in. */
(() => {
  "use strict";
  const config = Object.freeze({ endpoint: "https://gateway.umami.is/api/send", website: "7f725552-5c91-4edb-9fb2-fd576abdaffe" });
  // Empty either field to disable all analytics requests, storage and UI.
  if (!config.endpoint || !config.website || location.hostname !== "timox.github.io") return;
  let endpoint;
  try { endpoint = new URL(config.endpoint); } catch { return; }
  if (endpoint.protocol !== "https:" || endpoint.pathname !== "/api/send" ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(config.website)) return;

  const blocked = () => navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" || navigator.doNotTrack === "yes" ||
    window.doNotTrack === "1";
  if (blocked()) return;

  const paths = new Set(["/", "/apt/", "/credits/", "/sc-dsp/", "/sc-vst/",
    "/scmixer/", "/scmixer/module/", "/timoxvasio/", "/timoxvasio/latency/",
    "/timoxvasio/latency/fr.html", "/updates/"]);
  const page = location.pathname.replace(/\/index\.html$/, "/");
  if (!paths.has(page)) return;

  const sources = new Set(["github.com", "forum.renoise.com", "scsynth.org",
    "www.google.com", "www.google.fr", "www.bing.com", "duckduckgo.com",
    "www.reddit.com", "reddit.com", "www.kvraudio.com"]);
  let referrer = "";
  try {
    const source = new URL(document.referrer);
    if (sources.has(source.hostname) && ["https:", "http:"].includes(source.protocol))
      referrer = "https://" + source.hostname;
  } catch { /* direct or unavailable */ }

  // This storage is a consent preference only (no visitor ID or analytics history).
  const key = "timox-audience-consent";
  let allowed = false;
  try { allowed = sessionStorage.getItem(key) === "yes"; } catch { /* fail closed */ }
  let viewed = false;

  function send(name) {
    if (!allowed || blocked()) return;
    const payload = { website: config.website, hostname: "timox.github.io", url: page, referrer };
    if (name) payload.name = name;
    // Do not attach full URLs, cookies, identifiers, screen or language.
    // The browser's normal IP and User-Agent are still visible to the receiver.
    try {
      fetch(endpoint.href, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "event", payload }) }).catch(() => {});
    } catch { /* download/navigation must never depend on analytics */ }
  }
  function pageview() {
    if (!viewed && allowed && !blocked()) { viewed = true; send(); }
  }

  function classify(link) {
    let url;
    try { url = new URL(link.href); } catch { return ""; }
    const explicit = link.dataset.audience;
    if (url.origin === location.origin && url.pathname === "/apt/" &&
        ["timoxvasio_apt_guide", "scmixer_apt_guide"].includes(explicit)) return explicit;
    if (url.origin !== "https://github.com") return "";
    const match = url.pathname.match(/^\/timox\/(TimoxVasio|SCMixer)\/releases(?:\/(.*))?$/i);
    if (!match) return "";
    const product = match[1].toLowerCase();
    const target = match[2] || "";
    if (/^download\/[^/]+\/[^/]+\.(exe|deb|zip)$/i.test(target))
      return product + "_download";
    if (!target || target === "latest" || /^tag\/[^/]+$/.test(target))
      return product + "_releases";
    return "";
  }

  // Delegated click handling covers keyboard activation and middle-click.
  function onClick(event) {
    if (!event.isTrusted || event.defaultPrevented ||
        (event.type === "auxclick" ? event.button !== 1 : event.button !== 0)) return;
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    const name = classify(link);
    if (name) send(name);
  }
  document.addEventListener("click", onClick);
  document.addEventListener("auxclick", onClick);

  // Explicit opt-in; option remains accessible on every instrumented page.
  const fr = document.documentElement.lang === "fr";
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", fr ? "Mesure d’audience" : "Audience measurement");
  panel.style.cssText = "padding:1rem;margin:1rem auto;max-width:70rem;font:inherit";
  const info = document.createElement("p");
  info.textContent = fr ?
    "Mesure facultative de l’audience et des clics via Umami. Sans cookies ; IP et navigateur traités par le collecteur. Le choix vaut pour cet onglet." :
    "Optional page and download-click statistics via Umami. No cookies; IP and browser are processed by the collector. Your choice applies to this tab.";
  const notice = document.createElement("a");
  notice.href = "/privacy/";
  notice.textContent = fr ? "Confidentialité" : "Privacy details";
  const button = document.createElement("button");
  button.type = "button";
  function label() {
    button.textContent = allowed ? (fr ? "Désactiver la mesure" : "Disable analytics") :
      (fr ? "Autoriser la mesure" : "Allow analytics");
    button.setAttribute("aria-pressed", String(allowed));
  }
  button.addEventListener("click", () => {
    allowed = !allowed && !blocked();
    try { sessionStorage.setItem(key, allowed ? "yes" : "no"); } catch { /* current page only */ }
    label();
    pageview();
  });
  label();
  panel.append(info, notice, document.createTextNode(" "), button);
  document.body.append(panel);
  pageview();
})();
