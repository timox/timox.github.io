/* Optional site-only audience measurement. Enabled by default unless the visitor opts out. */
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

  // Persist only an objection, never an analytics identifier.
  const key = "timox-audience-consent";
  function enabled() {
    try {
      return !blocked() && localStorage.getItem(key) !== "no" &&
        sessionStorage.getItem(key) !== "no";
    } catch { return false; }
  }
  let allowed = enabled();
  let viewed = false;
  // Browsers under WebDriver control declare it; many bots hide it.
  const automated = navigator.webdriver === true;
  let interacted = false;

  // Compared with the IP-based city in Umami, these help spot servers and VPNs.
  // Only the continent-level zone is sent, never the exact time zone.
  function coarseZone() {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (/^(?:Etc\/)?(?:UTC|UCT|GMT|Universal|Zulu|Greenwich)$/.test(zone)) return "tz-utc";
      const area = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.exec(zone);
      return area ? "tz-" + area[1].toLowerCase() : "tz-other";
    } catch { return "tz-other"; }
  }
  const tag = coarseZone();
  const language = /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,3}$/i.test(navigator.language || "") ?
    navigator.language : "";

  function send(name) {
    if (!allowed || !enabled()) return;
    const payload = { website: config.website, hostname: "timox.github.io", url: page, referrer, tag };
    if (language) payload.language = language;
    if (name) payload.name = name;
    // Do not attach full URLs, cookies, identifiers, screen or exact time zone.
    // The browser's normal IP and User-Agent are still visible to the receiver.
    try {
      fetch(endpoint.href, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "event", payload }) }).catch(() => {});
    } catch { /* download/navigation must never depend on analytics */ }
  }
  function pageview() {
    if (viewed || !allowed || blocked()) return;
    viewed = true;
    send();
    if (automated) send("automated");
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

  // Opt-out; option remains accessible on every instrumented page.
  const fr = document.documentElement.lang === "fr";
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", fr ? "Mesure d’audience" : "Audience measurement");
  panel.style.cssText = "padding:1rem;margin:1rem auto;max-width:70rem;font:inherit";
  const info = document.createElement("p");
  info.textContent = fr ?
    "Umami mesure par défaut les pages vues et certains clics, sans cookies. Umami reçoit votre adresse IP et les informations du navigateur. Vous pouvez désactiver la mesure dans ce navigateur." :
    "Umami counts page views and selected clicks by default without cookies. It receives your IP address and browser details. You can disable analytics in this browser.";
  const notice = document.createElement("a");
  notice.href = "/privacy/";
  notice.textContent = fr ? "Confidentialité" : "Privacy details";
  const button = document.createElement("button");
  button.type = "button";
  function label() {
    button.textContent = allowed ? (fr ? "Désactiver la mesure" : "Disable analytics") :
      (fr ? "Autoriser la mesure" : "Enable analytics");
    button.setAttribute("aria-pressed", String(allowed));
  }
  button.addEventListener("click", () => {
    const enable = !allowed;
    allowed = false;
    try {
      if (enable) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      } else {
        localStorage.setItem(key, "no");
      }
      allowed = enabled();
    } catch {
      try { sessionStorage.setItem(key, "no"); } catch { /* current page only */ }
      info.textContent = fr ? "Mesure désactivée. Impossible de mémoriser le choix dans ce navigateur." :
        "Analytics disabled. Could not save your choice in this browser.";
    }
    label();
    pageview();
  });
  label();

  // One fixed event per page load, without input details. Input on the opt-out
  // panel itself does not count.
  function onInteraction(event) {
    if (interacted || automated || !viewed || !allowed || !event.isTrusted ||
        panel.contains(event.target)) return;
    interacted = true;
    send("interaction");
  }
  for (const type of ["pointerdown", "keydown", "wheel"])
    document.addEventListener(type, onInteraction, { passive: true });

  function refresh() {
    allowed = enabled();
    label();
  }
  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  panel.append(info, notice, document.createTextNode(" "), button);
  document.body.append(panel);
  pageview();
})();
