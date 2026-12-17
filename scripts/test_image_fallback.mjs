// Resilient card art: TCGdex, then a mapped pokemontcg.io file, then a
// cached image URL. A dead TCGdex host must not leave the hunt or the shelf
// on placeholders.
// Run: npx -y node@22 scripts/test_image_fallback.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Art = require(resolve(root, "js/art.js"));
const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");

assert.match(sw, /const VERSION = "bh-32"/);
assert.match(sw, /bh-img-host/);
assert.match(sw, /status >= 500/);
assert.match(sw, /response\.status >= 500/);
assert.match(sw, /js\/art\.js/);
assert.ok(html.indexOf('"js/art.js"') < html.indexOf('"js/app.js"'), "art.js loads before app.js");
Object.keys(Art.SET_OVERRIDE).forEach(key => {
  const value = Art.SET_OVERRIDE[key];
  const quoted = '"' + key + '": "' + value + '"';
  const bare = key + ': "' + value + '"';
  assert.ok(html.includes(quoted) || html.includes(bare), "head script keeps " + key);
});

const png = (id, file) => {
  assert.equal(Art.ptcgUrl(id.slice(0, id.lastIndexOf("-")), id.slice(id.lastIndexOf("-") + 1)), "https://images.pokemontcg.io/" + file);
};

const cases = [
  ["base1-4", "base1/4.png"],
  ["gym1-1", "gym1/1.png"],
  ["neo1-1", "neo1/1.png"],
  ["lc-1", "base6/1.png"],
  ["ecard1-14", "ecard1/14.png"],
  ["ecard2-H01", "ecard2/H1.png"],
  ["ecard3-H30", "ecard3/H30.png"],
  ["ex1-12", "ex1/12.png"],
  ["pop5-1", "pop5/1.png"],
  ["dp1-14", "dp1/14.png"],
  ["dp7-6", "dp7/6.png"],
  ["pl1-1", "pl1/1.png"],
  ["hgss1-1", "hgss1/1.png"],
  ["col1-10", "col1/10.png"],
  ["bw1-113", "bw1/113.png"],
  ["bw11-RC21", "bw11/RC21.png"],
  ["xy1-29", "xy1/29.png"],
  ["g1-12", "g1/12.png"],
  ["dc1-6", "dc1/6.png"],
  ["sm1-139", "sm1/139.png"],
  ["sm3.5-40", "sm35/40.png"],
  ["sm7.5-65", "sm75/65.png"],
  ["sm115-31", "sm115/31.png"],
  ["swsh12-186", "swsh12/186.png"],
  ["swsh3.5-74", "swsh35/74.png"],
  ["swsh4.5-17", "swsh45/17.png"],
  ["swsh4.5sv-SV107", "swsh45sv/SV107.png"],
  ["swsh10.5-072", "pgo/72.png"],
  ["swsh9tg-TG01", "swsh9tg/TG01.png"],
  ["swsh12.5-160", "swsh12pt5/160.png"],
  ["swsh12.5gg-GG35", "swsh12pt5gg/GG35.png"],
  ["cel25-25", "cel25/25.png"],
  ["cel25cc-CC002", "cel25c/4_A.png"],
  ["sv01-199", "sv1/199.png"],
  ["sv03.5-199", "sv3pt5/199.png"],
  ["sv03.5-006", "sv3pt5/6.png"],
  ["sv08-238", "sv8/238.png"],
  ["sv08.5-144", "sv8pt5/144.png"],
  ["sv10.5b-092", "zsv10pt5/92.png"],
  ["sv10.5w-089", "rsv10pt5/89.png"],
  ["me01-177", "me1/177.png"],
  ["me02-125", "me2/125.png"],
  ["me02.5-226", "me2pt5/226.png"]
];
cases.forEach(([id, file]) => png(id, file));

assert.equal(Art.artFor("base1-4").thumb, "https://assets.tcgdex.net/en/base/base1/4/low.webp");
assert.equal(Art.artFor("base1-4").backup, "https://images.pokemontcg.io/base1/4.png");
assert.equal(Art.artFor("ecard3-H30").thumb, "https://images.pokemontcg.io/ecard3/H30.png");
assert.equal(Art.artFor("g1-12").image, "https://assets.tcgdex.net/en/xy/g1/12");
assert.equal(Art.artFor("dc1-6").thumb, "https://assets.tcgdex.net/en/xy/dc1/6/low.webp");
assert.equal(Art.ptcgFromTcgdexUrl("https://assets.tcgdex.net/en/sv/sv03.5/199/low.webp"), "https://images.pokemontcg.io/sv3pt5/199.png");
assert.equal(Art.ptcgFromTcgdexUrl("https://assets.tcgdex.net/en/swsh/swsh12.5/160/high.webp"), "https://images.pokemontcg.io/swsh12pt5/160.png");
assert.equal(Art.ptcgUrl("swsh9tg", "TG1"), "https://images.pokemontcg.io/swsh9tg/TG1.png");
assert.notEqual(Art.ptcgUrl("swsh9tg", "TG01"), Art.ptcgUrl("swsh9tg", "TG1"));

Art.clearHosts();
const healthy = Art.chain({
  id: "sv03.5-199",
  image: "https://assets.tcgdex.net/en/sv/sv03.5/199"
}, { extra: ["https://images.scrydex.com/pokemon/sv3pt5-199/small"] });
assert.equal(healthy[0], "https://assets.tcgdex.net/en/sv/sv03.5/199/low.webp");
assert.ok(healthy.indexOf("https://assets.tcgdex.net/en/sv/sv03.5/199/high.webp") > 0);
assert.ok(healthy.indexOf("https://images.pokemontcg.io/sv3pt5/199.png") > healthy.indexOf(healthy[0]));
assert.equal(healthy[healthy.length - 1], "https://images.scrydex.com/pokemon/sv3pt5-199/small");

const cached = Art.urlsFromRecord({
  name: "Charizard",
  images: { small: "https://images.pokemontcg.io/base1/4.png", large: "https://images.pokemontcg.io/base1/4.png" },
  note: "https://evil.example/card.png"
});
assert.deepEqual(cached, ["https://images.pokemontcg.io/base1/4.png"]);

const t0 = Date.now();
Art.clearHosts();
Art.noteImageResult("https://assets.tcgdex.net/en/base/base1/4/low.webp", false, t0);
assert.equal(Art.hostDown("assets.tcgdex.net", t0), false);
Art.noteImageResult("https://assets.tcgdex.net/en/base/base1/5/low.webp", false, t0);
assert.equal(Art.hostDown("assets.tcgdex.net", t0), true);
const skipped = Art.chain({ id: "base1-4" });
assert.equal(skipped[0], "https://images.pokemontcg.io/base1/4.png");
assert.equal(skipped.some(url => url.includes("assets.tcgdex.net")), false);
assert.equal(Art.hostDown("assets.tcgdex.net", t0 + Art.DOWN_MS + 1), false);

Art.clearHosts();
Art.noteImageResult("https://assets.tcgdex.net/en/base/base1/4/low.webp", false, t0);
Art.noteImageResult("https://assets.tcgdex.net/en/base/base1/4/low.webp", true, t0);
Art.noteImageResult("https://assets.tcgdex.net/en/base/base1/4/low.webp", false, t0);
assert.equal(Art.hostDown("assets.tcgdex.net", t0), false);
Art.clearHosts();

const live = [
  ["https://assets.tcgdex.net/en/base/base1/4/low.webp", "base"],
  ["https://images.pokemontcg.io/neo1/1.png", "neo"],
  ["https://images.pokemontcg.io/ecard3/H30.png", "ecard"],
  ["https://images.pokemontcg.io/ex1/12.png", "ex"],
  ["https://images.pokemontcg.io/dp7/6.png", "dp"],
  ["https://images.pokemontcg.io/bw11/RC21.png", "bw"],
  ["https://images.pokemontcg.io/xy1/29.png", "xy"],
  ["https://images.pokemontcg.io/sm35/40.png", "sm"],
  ["https://images.pokemontcg.io/swsh12pt5/160.png", "swsh"],
  ["https://images.pokemontcg.io/pgo/72.png", "pgo"],
  ["https://images.pokemontcg.io/sv3pt5/199.png", "sv"],
  ["https://images.pokemontcg.io/sv8/238.png", "sv8"],
  ["https://images.pokemontcg.io/cel25c/4_A.png", "cel"],
  ["https://images.pokemontcg.io/me2/125.png", "me"]
];
for (const [url, era] of live) {
  let res;
  let last = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-32" }, signal: AbortSignal.timeout(20000) });
      if (res.ok || res.status === 206) break;
      last = String(res.status);
    } catch (error) {
      last = String(error && error.message || error);
      res = null;
    }
    await sleep(400);
  }
  assert.ok(res && (res.ok || res.status === 206), era + " " + url + " " + last);
  assert.match(res.headers.get("content-type") || "", /image\//, era);
}
console.log("image fallback mapping ok");

const PORT = 8824;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");
mkdirSync("/opt/cursor/artifacts", { recursive: true });

const charizard = {
  id: "base1-4", name: "Charizard", set: "Base", setId: "base1", number: "4", rarity: "Rare Holo",
  img: "https://assets.tcgdex.net/en/base/base1/4/high.webp",
  thumb: "https://assets.tcgdex.net/en/base/base1/4/low.webp",
  image: "https://assets.tcgdex.net/en/base/base1/4"
};
const pikachu = {
  id: "base1-25", name: "Pikachu", set: "Base", setId: "base1", number: "25", rarity: "Common",
  img: "https://assets.tcgdex.net/en/base/base1/25/high.webp",
  thumb: "https://assets.tcgdex.net/en/base/base1/25/low.webp",
  image: "https://assets.tcgdex.net/en/base/base1/25"
};
const venusaur = {
  id: "base1-15", name: "Venusaur", set: "Base", setId: "base1", number: "15", rarity: "Rare Holo",
  img: "https://assets.tcgdex.net/en/base/base1/15/high.webp",
  thumb: "https://assets.tcgdex.net/en/base/base1/15/low.webp",
  image: "https://assets.tcgdex.net/en/base/base1/15"
};
const boot = `(() => {
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  const iso = bag.year + "-" + bag.month + "-" + bag.day;
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"on",currency:"USD"}));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:[],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("binderhuntWish", ${JSON.stringify(JSON.stringify([charizard, pikachu, venusaur]))});
  localStorage.setItem("bh.binders.v1", JSON.stringify({
    discoveryId: "",
    binders: [{ id: "shelf-1", name: "Jungle", color: "E9D5C0", charm: "", cards: ${JSON.stringify([charizard, pikachu, venusaur])} }]
  }));
})();`;

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
let browser;
function shutdown(code) {
  return (browser ? browser.close().catch(() => {}) : Promise.resolve()).finally(() => {
    try { server.kill(); } catch (e) {}
    process.exit(code);
  });
}
process.on("exit", () => { try { server.kill(); } catch (e) {} });

async function waitServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch("http://127.0.0.1:" + PORT + "/index.html", { signal: AbortSignal.timeout(500) });
      if (res.ok) { await res.arrayBuffer(); return; }
      await res.arrayBuffer();
    } catch (e) {}
    await sleep(100);
  }
  throw new Error("local server did not start");
}

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});

const problems = [];
function note(ok, name, extra) {
  console.log((ok ? "ok " : "FAIL ") + name + (ok || !extra ? "" : " — " + extra));
  if (!ok) problems.push(name);
}

async function shoot(page, name) {
  const file = "/opt/cursor/artifacts/" + name + ".png";
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

async function openSized(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 800 });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", err => {
    const text = String(err && err.message || err).split("\n")[0];
    if (/assets\.tcgdex\.net|Failed to load resource|net::ERR/i.test(text)) return;
    errors.push(text);
  });
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!text) return;
    if (/assets\.tcgdex\.net|Failed to load resource|net::ERR|favicon|abacus\.jasoncameron/i.test(text)) return;
    errors.push(text.split("\n")[0]);
  });
  await page.context().route("https://assets.tcgdex.net/**", route => route.fulfill({
    status: 503,
    contentType: "text/plain",
    headers: { "cache-control": "no-store", "access-control-allow-origin": "*" },
    body: "down"
  }));
  await page.addInitScript(boot);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  return { page, errors };
}

async function realImage(page, selector) {
  await page.waitForFunction(sel => {
    const img = document.querySelector(sel);
    const src = img && (img.currentSrc || img.src) || "";
    return !!(img && img.complete && img.naturalWidth > 40 && /images\.pokemontcg\.io\//.test(src) && !/assets\.tcgdex\.net/.test(src));
  }, selector, { timeout: 25000 });
  return page.evaluate(sel => {
    const img = document.querySelector(sel);
    return { src: img.currentSrc || img.src, w: img.naturalWidth, h: img.naturalHeight };
  }, selector);
}

const phone = await openSized(390, 844);
const phoneHunt = await realImage(phone.page, "#deck .card img");
note(/images\.pokemontcg\.io\/sv\d/.test(phoneHunt.src) && phoneHunt.w > 40, "phone hunt renders a real fallback scan", JSON.stringify(phoneHunt));
await shoot(phone.page, "fallback-hunt-phone");
await phone.page.locator(".tabbtn[data-tab='binders']:visible").click();
const phoneShelf = await realImage(phone.page, "#shelf .cover-peek img, .wish-peek img");
note(/images\.pokemontcg\.io\/base1\/(?:4|15|25)\.png/.test(phoneShelf.src) && phoneShelf.w > 40, "phone shelf renders a real fallback scan", JSON.stringify(phoneShelf));
await phone.page.locator("#shelf").scrollIntoViewIfNeeded();
await shoot(phone.page, "fallback-shelf-phone");
note(!phone.errors.length, "phone console stays quiet", phone.errors.slice(0, 4).join(" | "));

const desk = await openSized(1440, 900);
const deskHunt = await realImage(desk.page, "#deck .card img");
note(/images\.pokemontcg\.io\/sv\d/.test(deskHunt.src) && deskHunt.w > 40, "desktop hunt renders a real fallback scan", JSON.stringify(deskHunt));
await shoot(desk.page, "fallback-hunt-desktop");
await desk.page.locator(".tabbtn[data-tab='binders']:visible").click();
const deskShelf = await realImage(desk.page, "#shelf .cover-peek img, .wish-peek img");
note(/images\.pokemontcg\.io\/base1\/(?:4|15|25)\.png/.test(deskShelf.src) && deskShelf.w > 40, "desktop shelf renders a real fallback scan", JSON.stringify(deskShelf));
await shoot(desk.page, "fallback-shelf-desktop");
note(!desk.errors.length, "desktop console stays quiet", desk.errors.slice(0, 4).join(" | "));

const cached503 = await desk.page.evaluate(async () => {
  const names = await caches.keys();
  const bad = [];
  for (const name of names) {
    if (!name.startsWith("bh-img-")) continue;
    const cache = await caches.open(name);
    const keys = await cache.keys();
    for (const request of keys) {
      const response = await cache.match(request);
      if (response && (response.status < 200 || response.status >= 300)) bad.push(response.status + " " + request.url);
    }
  }
  return { names, bad };
});
note(!cached503.bad.length, "the service worker did not keep a failed image", JSON.stringify(cached503));

await phone.page.close();
await desk.page.close();
if (problems.length) {
  console.log(problems.length + " failed");
  await shutdown(1);
}
console.log("image fallback browser ok");
await shutdown(0);
