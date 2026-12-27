const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const original = fs.readFileSync(path.join(root, "assets/audience.js"), "utf8");
const configPattern = /endpoint: "[^"]*", website: "[^"]*"/;
assert.match(original, configPattern);
const disabled = original.replace(configPattern, 'endpoint: "", website: ""');
const configured = original.replace(configPattern,
  'endpoint: "https://stats.example.test/api/send", website: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"');
function run({ code = configured, host = "timox.github.io", pathname = "/timoxvasio/index.html",
  consent = null, optOut = false, unavailable = false, navigator = {}, zone = "Europe/Paris", referrer = "https://forum.renoise.com/t/test?secret=abc#x" } = {}) {
  const calls = [], handlers = {}, storage = new Map(), nodes = [];
  const session = new Map();
  if (optOut) storage.set("timox-audience-consent", "no");
  if (consent) session.set("timox-audience-consent", consent);
  const el = tag => ({ tag, style: {}, events: {}, setAttribute() {}, append() {}, contains(node) { return node === this || nodes.includes(node); },
    addEventListener(name, callback) { this.events[name] = callback; } });
  const doc = { referrer, documentElement: {lang:"en"}, body: {append() {}},
    createElement(tag) { const node = el(tag); nodes.push(node); return node; },
    createTextNode(value) { return value; },
    addEventListener(name, callback) { handlers[name] = callback; } };
  vm.runInNewContext(code, { URL, Intl: {DateTimeFormat: () => ({resolvedOptions: () => { if (!zone) throw new Error("unavailable"); return {timeZone: zone}; }})}, location: { hostname: host, pathname, origin: "https://" + host,
    search:"?secret", hash:"#secret" }, navigator, window: {addEventListener() {}}, document: doc,
    sessionStorage: {getItem: k => session.get(k), setItem: (k,v) => session.set(k,v), removeItem: k => session.delete(k)},
    localStorage: unavailable ? undefined : {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k)},
    fetch(url, req) { calls.push({url, req, data:JSON.parse(req.body)}); return Promise.resolve(); } });
  const click = (href, audience, opts = {}) => {
    const type = opts.type || "click";
    handlers[type]?.({ type, isTrusted: true, button: type === "auxclick" ? 1 : 0,
      target: {closest: () => ({href, dataset:{audience}})}, ...opts });
  };
  const input = (type, opts = {}) => handlers[type]?.({ type, isTrusted: true, target: {}, ...opts });
  return { input, calls, handlers, storage, nodes, click, toggle: () => nodes.find(x => x.tag === "button").events.click() };
}
test("disabled configuration, previews, invalid URLs and privacy signals are silent", () => {
  for (const opts of [{code: disabled},{host:"localhost"},{navigator:{globalPrivacyControl:true}},
    {navigator:{doNotTrack:"1"}},{pathname:"/unlisted.html"},
    {code:configured.replace("https://stats", "http://stats")}]) {
    const r=run({...opts, consent:"yes"}); assert.equal(r.calls.length,0); assert.equal(r.nodes.length,0);
  }
});
test("saved and legacy objections prevent all events until re-enabled", () => {
  for (const opts of [{optOut:true}, {consent:"no"}]) {
    const r=run(opts);
    r.click("https://github.com/timox/TimoxVasio/releases");
    assert.equal(r.calls.length,0);
    r.toggle();
    assert.equal(r.calls.length,1);
  }
  assert.equal(run({unavailable:true}).calls.length,0);
});
test("automatic page view, minimized payload and revocation", () => {
  const r=run();
  assert.equal(r.calls.length,1);
  assert.equal(r.storage.size,0);
  assert.deepEqual(r.calls[0].data,{type:"event",payload:{
    website:"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",hostname:"timox.github.io",
    url:"/timoxvasio/",referrer:"https://forum.renoise.com",tag:"tz-europe"}});
  assert.equal(r.calls[0].req.credentials,"omit"); assert.equal(r.calls[0].req.referrerPolicy,"no-referrer");
  assert.equal(r.calls[0].req.keepalive,true);
  r.toggle(); r.click("https://github.com/timox/TimoxVasio/releases/download/v1/setup.exe");
  assert.equal(r.calls.length,1); assert.equal(r.storage.get("timox-audience-consent"),"no");
  r.toggle(); assert.equal(r.calls.length,1);
});
test("direct downloads, release navigation, APT intent and ignored links", () => {
  const r=run({consent:"yes"});
  r.click("https://github.com/timox/TimoxVasio/releases/download/v1/setup.exe");
  r.click("https://github.com/timox/SCMixer/releases/download/v2/package.deb",null,{type:"auxclick"});
  r.click("https://github.com/timox/SCMixer/releases/tag/v2");
  r.click("https://github.com/timox/TimoxVasio/releases");
  r.click("https://timox.github.io/apt/#unstable","timoxvasio_apt_guide");
  r.click("https://timox.github.io/apt/","scmixer_apt_guide");
  r.click("https://github.com/timox/SC-VST/releases/download/v2/setup.exe");
  r.click("https://github.com/timox/SCMixer/releases/download/v2/SHA256SUMS.txt");
  r.click("https://evil.example/apt/","scmixer_apt_guide");
  r.click("https://github.com/timox/SCMixer/releases",{},{isTrusted:false});
  r.click("https://github.com/timox/SCMixer/releases",{},{defaultPrevented:true});
  assert.deepEqual(r.calls.slice(1).map(x=>x.data.payload.name),
    ["timoxvasio_download","scmixer_download","scmixer_releases","timoxvasio_releases","timoxvasio_apt_guide","scmixer_apt_guide"]);
});
test("first real interaction is sent once, without input details", () => {
  for (const type of ["pointerdown","keydown","wheel"]) {
    const r=run();
    r.input(type,{isTrusted:false}); assert.equal(r.calls.length,1);
    r.input(type,{key:"s",clientX:12}); r.input("keydown"); r.input("wheel");
    assert.equal(r.calls.length,2);
    assert.deepEqual(r.calls[1].data.payload,{...r.calls[0].data.payload,name:"interaction"});
  }
});
test("opt-out panel and objections never send an interaction", () => {
  const r=run();
  r.input("pointerdown",{target:r.nodes.find(x=>x.tag==="button")});
  assert.equal(r.calls.length,1);
  r.toggle(); r.input("keydown"); assert.equal(r.calls.length,1);
  const saved=run({optOut:true}); saved.input("wheel"); assert.equal(saved.calls.length,0);
});
test("declared automation is reported with the page view and never as an interaction", () => {
  const r=run({navigator:{webdriver:true}});
  r.input("pointerdown");
  assert.deepEqual(r.calls.map(x=>x.data.payload.name),[undefined,"automated"]);
  assert.equal(run({navigator:{webdriver:true},optOut:true}).calls.length,0);
});
test("time zone is reduced to a broad area", () => {
  for (const [zone,tag] of [["America/New_York","tz-america"],["America/Argentina/Salta","tz-america"],
    ["UTC","tz-utc"],["Etc/UTC","tz-utc"],["Etc/GMT","tz-utc"],["Etc/GMT+5","tz-other"],
    ["Asia/Tokyo","tz-asia"],["Private/Place","tz-other"],[null,"tz-other"]]) {
    const r=run({zone}); assert.equal(r.calls[0].data.payload.tag,tag);
    assert.ok(!r.calls[0].req.body.includes("York"));
  }
});
test("language is sent only when well formed", () => {
  for (const language of ["fr","fr-FR","zh-Hant-TW"])
    assert.equal(run({navigator:{language}}).calls[0].data.payload.language,language);
  for (const language of [undefined,"","C","en-US@posix","x".repeat(60)])
    assert.ok(!("language" in run({navigator:{language}}).calls[0].data.payload));
});
test("unknown referrer is not transmitted", () => {
  const r=run({consent:"yes",referrer:"https://private.example/user?id=secret"});
  assert.equal(r.calls[0].data.payload.referrer,"");
});
test("all existing HTML pages reference local probe exactly once; privacy page is untracked", () => {
  const pages=["index.html","apt/index.html","credits/index.html","sc-dsp/index.html","sc-vst/index.html",
    "scmixer/index.html","scmixer/module/index.html","timoxvasio/index.html","timoxvasio/latency/index.html",
    "timoxvasio/latency/fr.html","updates/index.html"];
  for (const page of pages) {
    const html=fs.readFileSync(path.join(root,page),"utf8");
    const matches=[...html.matchAll(/<script defer src="([^"]*audience\.js)"><\/script>/g)];
    assert.equal(matches.length,1,page);
    assert.equal(path.resolve(root,path.dirname(page),matches[0][1]),path.join(root,"assets/audience.js"),page);
  }
  assert.ok(!fs.readFileSync(path.join(root,"privacy/index.html"),"utf8").includes("audience.js"));
});

test("production configuration uses the selected website and sends a page view by default", () => {
  const r = run({code: original});
  assert.equal(r.calls.length, 1);
  assert.equal(r.calls[0].url, "https://gateway.umami.is/api/send");
  assert.equal(r.calls[0].data.payload.website, "7f725552-5c91-4edb-9fb2-fd576abdaffe");
});
