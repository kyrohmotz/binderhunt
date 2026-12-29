// Since you were here: first visit stays quiet, a return visit after six
// hours lists real price and progress changes, a quiet visit stays tiny,
// and missing prices never print NaN, $0, or undefined.
// Run: npx -y node@22 scripts/test_welcome_back.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/raw-price.js"));
require(resolve(root, "js/value.js"));
require(resolve(root, "js/price-watch.js"));
require(resolve(root, "js/second-look.js"));
require(resolve(root, "js/daily-core.js"));
const Welcome = require(resolve(root, "js/welcome-back.js"));
const Look = require(resolve(root, "js/second-look.js"));
const Watch = require(resolve(root, "js/price-watch.js"));
const Raw = require(resolve(root, "js/raw-price.js"));
const Daily = require(resolve(root, "js/daily-core.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/welcome-back.js"), "utf8");
const ui = readFileSync(resolve(root, "js/welcome-back-ui.js"), "utf8");
const css = readFileSync(resolve(root, "css/welcome-back.css"), "utf8");

assert.match(sw, /const VERSION = "bh-45"/);
assert.match(sw, /"js\/welcome-back\.js"/);
assert.match(sw, /"js\/welcome-back-ui\.js"/);
assert.match(sw, /"css\/welcome-back\.css"/);
assert.equal(html.includes("js/welcome-back.js"), false, "welcome-back stays off the first paint");
assert.equal(html.includes("js/welcome-back-ui.js"), false, "welcome-back ui stays off the first paint");
assert.equal(html.includes("css/welcome-back.css"), false, "welcome-back css stays off the first paint");
assert.match(app, /js\/welcome-back\.js/);
assert.match(app, /js\/welcome-back-ui\.js/);
assert.match(app, /css\/welcome-back\.css/);
assert.match(app, /scheduleWelcomeBack/);
assert.match(app, /requestIdleCallback\(run, \{ timeout: 2600 \}\)/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|fetch\(/);
assert.match(ui, /aria-live/);
assert.match(css, /min-height:44px/);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /focus-visible/);
assert.equal(Welcome.KEY, "bh.lastvisit.v1");
assert.equal(Welcome.GAP_MS, 6 * 60 * 60 * 1000);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory(seed) {
  const bag = new Map(Object.entries(seed || {}));
  return {
    getItem(key) { return bag.has(key) ? bag.get(key) : null; },
    setItem(key, value) { bag.set(String(key), String(value)); },
    removeItem(key) { bag.delete(key); }
  };
}

function history(variant, price, day) {
  return [{ d: day || "2026/12/20", v: variant, m: price }];
}

function cardRec(name, variant, price) {
  return { name, history: history(variant, price) };
}

const NOW = Date.UTC(2026, 11, 29, 18, 0, 0);
const LAST = NOW - 7 * 60 * 60 * 1000;
const SOON = NOW - 2 * 60 * 60 * 1000;

assert.equal(Welcome.moneyText(NaN), "");
assert.equal(Welcome.moneyText(0), "");
assert.equal(Welcome.moneyText(null), "");
assert.equal(Welcome.moneyText(undefined), "");
assert.equal(Welcome.moneyText(12.5), "$12.50");
assert.doesNotMatch(Welcome.moneyText(12.5), /NaN|\$0|undefined/);

const cards = {
  "base1-4": cardRec("Charizard", "holofoil", 120),
  "base1-58": cardRec("Pikachu", "normal", 8),
  "sv03.5-199": cardRec("Charizard ex", "holofoil", 40),
  "sv01-1": { name: "Sprigatito", history: [] }
};

assert.equal(Raw.headline(cards["base1-4"]).price, 120);

const first = memory({
  binderhuntWish: JSON.stringify([{ id: "base1-4", name: "Charizard" }, { id: "base1-58", name: "Pikachu" }]),
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["sv03.5-199"] })
});
const firstPlan = Welcome.plan({
  storage: first,
  now: NOW,
  cards,
  wishIds: ["base1-4", "base1-58"],
  ownedIds: ["sv03.5-199"],
  firstVisit: true,
  onboardBusy: true
});
assert.equal(firstPlan.show, false, "first visit shows nothing");
assert.equal(firstPlan.reason, "first");
assert.equal(firstPlan.lines.length, 0);
const firstSnap = Welcome.readSnapshot(first);
assert.ok(firstSnap && firstSnap.at === NOW);
assert.equal(firstSnap.wishTotal, 128);
assert.equal(firstSnap.prices["base1-4"], 120);
assert.doesNotMatch(JSON.stringify(firstPlan) + JSON.stringify(firstSnap), /NaN|undefined|\$0(?:\.00)?/);

const soonStore = memory({
  binderhuntWish: JSON.stringify([{ id: "base1-4" }]),
  "bh.lastvisit.v1": JSON.stringify({
    v: 1, rule: "std2", at: SOON, wishTotal: 100, prices: { "base1-4": 100 }, sets: {}, chase: {}, look: {}, watch: {}
  })
});
const soonPlan = Welcome.plan({
  storage: soonStore,
  now: NOW,
  cards,
  wishIds: ["base1-4"],
  ownedIds: [],
  firstVisit: false
});
assert.equal(soonPlan.show, false, "a visit inside six hours stays quiet");
assert.equal(soonPlan.reason, "soon");

const changedCards = {
  "base1-4": cardRec("Charizard", "holofoil", 120),
  "base1-58": cardRec("Pikachu", "normal", 10),
  "sv03.5-199": cardRec("Charizard ex", "holofoil", 36)
};
const changed = memory({
  binderhuntWish: JSON.stringify([{ id: "base1-4", name: "Charizard" }, { id: "base1-58", name: "Pikachu" }]),
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["sv03.5-199", "base1-2"] }),
  "bh.lastvisit.v1": JSON.stringify({
    v: 1,
    rule: "std2",
    at: LAST,
    wishTotal: 100,
    prices: { "base1-4": 100, "base1-58": 8 },
    sets: { base1: 0, "sv03.5": 1 },
    chase: { "pokemon:charizard": { name: "Charizard", owned: 0 } },
    look: {},
    watch: {},
    dailyIso: "2026-12-28"
  }),
  "bh.chase.v1": JSON.stringify({ v: 1, pins: [{ type: "pokemon", key: "charizard", name: "Charizard", pinnedAt: LAST }] }),
  "bh.daily.v1": JSON.stringify({ v: 1, current: 0, best: 0, lastPlayed: "", prompted: "", days: {} })
});
Watch.remember(changed, "base1-58", { price: 12, at: LAST });
Look.remember(changed, { id: "sv03.5-199", name: "Charizard ex", set: "151", price: 50, at: LAST }, LAST);

const changedPlan = Welcome.plan({
  storage: changed,
  now: NOW,
  cards: Object.assign({}, cards, changedCards, {
    "base1-2": { name: "Blastoise", history: history("holofoil", 30) }
  }),
  wishIds: ["base1-4", "base1-58"],
  ownedIds: ["sv03.5-199", "base1-2"],
  firstVisit: false
});
assert.equal(changedPlan.show, true, "return visit with changes shows the digest");
assert.equal(changedPlan.reason, "changed");
assert.ok(changedPlan.lines.length >= 2, JSON.stringify(changedPlan.lines));
assert.match(changedPlan.lines[0].text, /Wishlist up \$30\.00/);
assert.ok(changedPlan.lines.some(line => line.kind === "mover" && /Charizard/.test(line.text) && /\+\$20\.00/.test(line.detail || line.text)));
assert.ok(changedPlan.lines.some(line => line.kind === "watch"), "price-watch hit is listed");
assert.ok(changedPlan.lines.some(line => line.kind === "look" && /Second Look/.test(line.text)));
assert.ok(changedPlan.lines.some(line => line.kind === "daily"));
assert.ok(changedPlan.lines.some(line => line.kind === "set" || line.kind === "chase"));
assert.doesNotMatch(JSON.stringify(changedPlan.lines), /NaN|undefined|\$0(?:\.00)?/);
changedPlan.lines.forEach(line => {
  assert.ok(line.text);
  assert.doesNotMatch(line.text, /NaN|undefined/);
});

const quietStore = memory({
  binderhuntWish: JSON.stringify([{ id: "base1-4", name: "Charizard" }]),
  "bh.lastvisit.v1": JSON.stringify({
    v: 1,
    rule: "std2",
    at: LAST,
    wishTotal: 120,
    prices: { "base1-4": 120 },
    sets: {},
    chase: {},
    look: {},
    watch: {},
    dailyIso: Daily.nyDateISO(new Date(NOW))
  }),
  "bh.daily.v1": JSON.stringify({
    v: 1,
    days: { [Daily.nyDateISO(new Date(NOW))]: { done: true } }
  })
});
const quietPlan = Welcome.plan({
  storage: quietStore,
  now: NOW,
  cards,
  wishIds: ["base1-4"],
  ownedIds: [],
  firstVisit: false
});
assert.equal(quietPlan.show, true);
assert.equal(quietPlan.reason, "quiet");
assert.equal(quietPlan.lines.length, 0);
assert.equal(quietPlan.quiet, "All quiet. Your wishlist is $120.00.");
assert.doesNotMatch(quietPlan.quiet, /NaN|undefined|\$0(?:\.00)?/);

const missingStore = memory({
  binderhuntWish: JSON.stringify([{ id: "sv01-1", name: "Sprigatito" }, { id: "base1-4", name: "Charizard" }]),
  "bh.lastvisit.v1": JSON.stringify({
    v: 1,
    rule: "std2",
    at: LAST,
    wishTotal: 100,
    prices: { "base1-4": 100 },
    sets: {},
    chase: {},
    look: {},
    watch: {},
    dailyIso: Daily.nyDateISO(new Date(NOW))
  }),
  "bh.daily.v1": JSON.stringify({
    v: 1,
    days: { [Daily.nyDateISO(new Date(NOW))]: { done: true } }
  })
});
Look.remember(missingStore, { id: "sv01-1", name: "Sprigatito", price: 4, at: LAST }, LAST);
const missingPlan = Welcome.plan({
  storage: missingStore,
  now: NOW,
  cards,
  wishIds: ["sv01-1", "base1-4"],
  ownedIds: [],
  firstVisit: false
});
assert.equal(missingPlan.show, true);
assert.ok(missingPlan.lines.some(line => /Wishlist up \$20\.00/.test(line.text)), JSON.stringify(missingPlan.lines));
assert.equal(missingPlan.lines.some(line => /Sprigatito/.test(line.text)), false, "missing price hides that mover");
assert.equal(missingPlan.lines.some(line => line.kind === "look"), false, "Second Look hides a card with no current price");
assert.doesNotMatch(JSON.stringify(missingPlan), /NaN|undefined|\$0(?:\.00)?/);

const emptyQuiet = memory({
  binderhuntWish: JSON.stringify([{ id: "sv01-1", name: "Sprigatito" }]),
  "bh.lastvisit.v1": JSON.stringify({
    v: 1, rule: "std2", at: LAST, wishTotal: null, prices: {}, sets: {}, chase: {}, look: {}, watch: {},
    dailyIso: Daily.nyDateISO(new Date(NOW))
  }),
  "bh.daily.v1": JSON.stringify({
    v: 1,
    days: { [Daily.nyDateISO(new Date(NOW))]: { done: true } }
  })
});
const emptyPlan = Welcome.plan({
  storage: emptyQuiet,
  now: NOW,
  cards,
  wishIds: ["sv01-1"],
  ownedIds: [],
  firstVisit: false
});
assert.equal(emptyPlan.show, false, "no priced wishlist and no changes shows nothing");
assert.equal(emptyPlan.quiet, "");

const capped = memory();
const many = {};
const manyCards = {};
for (let i = 0; i < 120; i++) {
  const id = "sv01-" + (i + 10);
  many[id] = 5 + i;
  manyCards[id] = cardRec("Card " + i, "normal", 5 + i);
}
Welcome.writeSnapshot(capped, {
  v: 1,
  rule: "std2",
  at: NOW,
  wishTotal: 40,
  prices: many,
  sets: {},
  chase: {},
  look: {},
  watch: {}
});
const cappedSnap = Welcome.readSnapshot(capped);
assert.ok(Object.keys(cappedSnap.prices).length <= Welcome.PRICE_CAP);
assert.ok((capped.getItem("bh.lastvisit.v1") || "").length < 18000);

console.log("welcome-back math ok", {
  first: firstPlan.reason,
  changed: changedPlan.lines.map(line => line.kind),
  quiet: quietPlan.quiet
});

const PORT = 8845;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");

mkdirSync("/opt/cursor/artifacts/screenshots", { recursive: true });
mkdirSync("/opt/cursor/artifacts", { recursive: true });
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const problems = [];
const consoleErrors = [];
let browser;
function note(ok, name, extra) {
  if (ok) console.log("ok", name);
  else {
    problems.push(name + (extra ? " — " + extra : ""));
    console.log("FAIL", name, extra || "");
  }
}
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
    } catch (e) {}
    await sleep(100);
  }
  throw new Error("local server did not start");
}

function watchPage(page) {
  page.on("pageerror", err => consoleErrors.push(String(err && err.message || err)));
  page.on("console", msg => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
}

async function brokenImages(page) {
  return page.evaluate(() => [...document.images].filter(img => img.complete && img.naturalWidth === 0 && img.src).map(img => img.currentSrc || img.src || img.alt));
}

async function clipped(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const off = [];
    const nodes = [
      document.getElementById("welcomeBack"),
      document.getElementById("deck"),
      document.getElementById("viewHunt"),
      document.querySelector(".tabs"),
      document.getElementById("welcomeBackDismiss")
    ].filter(Boolean);
    nodes.forEach(node => {
      if (node.hidden) return;
      const r = node.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) return;
      if (r.left < -1 || r.right > vw + 1) off.push((node.id || node.className) + " x " + Math.round(r.left) + "-" + Math.round(r.right));
      if (node.id === "welcomeBack" && (r.top < -1 || r.bottom > vh + 1)) off.push("welcomeBack y " + Math.round(r.top) + "-" + Math.round(r.bottom));
    });
    const digest = document.getElementById("welcomeBack");
    if (digest && !digest.hidden) {
      const text = digest.innerText || "";
      if (/NaN|undefined/.test(text) || /\$0(?:\.00)?\b/.test(text)) off.push("bad digest text " + text);
      digest.querySelectorAll(".welcome-back-line, .welcome-back-quiet, .welcome-back-dismiss").forEach(el => {
        const box = el.getBoundingClientRect();
        const parent = digest.getBoundingClientRect();
        if (box.bottom > parent.bottom + 1 || box.top < parent.top - 1) off.push("digest child clipped " + (el.textContent || "").slice(0, 40));
        if (el.scrollHeight > el.clientHeight + 2) off.push("digest child overflow " + (el.textContent || "").slice(0, 40));
      });
    }
    return off;
  });
}

async function waitDeck(page) {
  await page.waitForSelector("#deck .card", { timeout: 25000 });
}

async function waitCache(page) {
  await page.waitForFunction(() => typeof scrydex !== "undefined" && scrydex && scrydex.ready, { timeout: 30000 });
}

const bootQuiet = `(() => {
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],min:null,max:null,pricePreset:"",graded:false}));
  localStorage.setItem("binderhuntWish","[]");
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[]}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"off",currency:"USD"}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:[],sets:{},celebrated:[],seeded:true}));
  window.__imgErrors = [];
  window.addEventListener("error", (event) => {
    const target = event.target;
    if (target && target.tagName === "IMG") window.__imgErrors.push(target.currentSrc || target.src || target.alt || "img");
  }, true);
})();`;

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});

const firstPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
watchPage(firstPage);
await firstPage.addInitScript(bootQuiet);
await firstPage.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
await waitDeck(firstPage);
await waitCache(firstPage);
await firstPage.waitForTimeout(2800);
const firstUi = await firstPage.evaluate(() => {
  const node = document.getElementById("welcomeBack");
  return { hidden: !node || node.hidden, text: node ? node.innerText : "", snap: localStorage.getItem("bh.lastvisit.v1") };
});
note(firstUi.hidden, "first visit shows no welcome-back card", JSON.stringify(firstUi));
note(!!firstUi.snap, "first visit still stores a snapshot", firstUi.snap || "");
await firstPage.close();

const onboardPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
watchPage(onboardPage);
await onboardPage.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
await onboardPage.waitForSelector("#onboard:not([hidden])", { timeout: 20000 });
await onboardPage.waitForTimeout(2800);
const onboardUi = await onboardPage.evaluate(() => {
  const digest = document.getElementById("welcomeBack");
  const onboard = document.getElementById("onboard");
  return {
    onboard: !!(onboard && !onboard.hidden),
    digestHidden: !digest || digest.hidden,
    title: (document.getElementById("onboardTitle") || {}).textContent || ""
  };
});
note(onboardUi.onboard && onboardUi.digestHidden, "digest does not fight Start your hunt", JSON.stringify(onboardUi));
await onboardPage.close();

const live = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
function livePrice(id) {
  const quote = Raw.headline(live.cards[id]);
  return quote && quote.price;
}
const charizard = livePrice("base1-4");
const pikaId = "bw1-115";
const pika = livePrice(pikaId);
assert.ok(charizard > 1, "cached Charizard has a headline price");

const returnSeed = {
  wish: [
    { id: "base1-4", name: "Charizard" },
    { id: pikaId, name: "Pikachu" }
  ],
  last: {
    v: 1,
    rule: "std2",
    at: Date.now() - 7 * 60 * 60 * 1000,
    wishTotal: Math.round((charizard - 20 + (pika || 8) - 1) * 100) / 100,
    prices: { "base1-4": Math.round((charizard - 20) * 100) / 100, [pikaId]: Math.round(((pika || 8) - 1) * 100) / 100 },
    sets: {},
    chase: {},
    look: {},
    watch: {},
    dailyIso: "2026-12-01"
  }
};

async function openReturn(viewport) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    isMobile: viewport.width < 800,
    hasTouch: true
  });
  watchPage(page);
  await page.addInitScript(({ boot, seed }) => {
    eval(boot);
    localStorage.setItem("binderhuntWish", JSON.stringify(seed.wish));
    localStorage.setItem("bh.lastvisit.v1", JSON.stringify(seed.last));
    const bag = {};
    new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
    const iso = bag.year + "-" + bag.month + "-" + bag.day;
    localStorage.setItem("bh.daily.v1", JSON.stringify({ v: 1, current: 0, best: 0, lastPlayed: "", prompted: iso, days: {} }));
  }, { boot: bootQuiet, seed: returnSeed });
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await waitDeck(page);
  await waitCache(page);
  await page.waitForSelector("#welcomeBack:not([hidden])", { timeout: 20000 });
  return page;
}

const phone = await openReturn({ width: 390, height: 844 });
const phoneDigest = await phone.evaluate(() => {
  const node = document.getElementById("welcomeBack");
  const dismiss = document.getElementById("welcomeBackDismiss");
  const line = node && node.querySelector(".welcome-back-line");
  return {
    hidden: !node || node.hidden,
    live: node && node.getAttribute("aria-live"),
    text: node ? node.innerText : "",
    dismissH: dismiss ? dismiss.getBoundingClientRect().height : 0,
    lineH: line ? line.getBoundingClientRect().height : 0
  };
});
note(!phoneDigest.hidden && /since you were here/i.test(phoneDigest.text), "return visit shows the digest at 390x844", phoneDigest.text.slice(0, 240));
note(phoneDigest.live === "polite", "digest is aria-live polite", phoneDigest.live);
note(phoneDigest.dismissH >= 44 && phoneDigest.lineH >= 44, "digest controls meet 44px touch targets", JSON.stringify(phoneDigest));
note(!/NaN|undefined/.test(phoneDigest.text) && !/\$0(?:\.00)?\b/.test(phoneDigest.text), "digest text has no NaN, $0, or undefined", phoneDigest.text);
await phone.screenshot({ path: "/opt/cursor/artifacts/screenshots/welcome_back_390x844.png", fullPage: false });
await phone.screenshot({ path: "/opt/cursor/artifacts/welcome_back_390x844.png", fullPage: false });
let broken = await brokenImages(phone);
note(!broken.length, "no broken images at 390x844", broken.slice(0, 4).join(" | "));
let off = await clipped(phone);
note(!off.length, "nothing clipped at 390x844", off.join(" | "));

await phone.locator("#welcomeBackDismiss").focus();
const focused = await phone.evaluate(() => document.activeElement && document.activeElement.id);
note(focused === "welcomeBackDismiss", "dismiss is keyboard reachable", focused);

const swipes = await phone.evaluate(async () => {
  const problems = [];
  const before = pile.map(card => card.id);
  function swipe(el, dx, pointerType) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const pid = pointerType === "touch" ? 7 : 3;
    const opts = cx => ({ pointerId: pid, clientX: cx, clientY: y, pointerType, bubbles: true, button: 0, buttons: 1, isPrimary: true });
    el.dispatchEvent(new PointerEvent("pointerdown", opts(x)));
    window.dispatchEvent(new PointerEvent("pointermove", opts(x + dx / 3)));
    window.dispatchEvent(new PointerEvent("pointermove", opts(x + dx)));
    window.dispatchEvent(new PointerEvent("pointerup", Object.assign(opts(x + dx), { buttons: 0 })));
  }
  const mouseTop = topCard();
  if (!mouseTop) return ["no card to swipe"];
  swipe(mouseTop, -180, "mouse");
  await new Promise(r => setTimeout(r, 450));
  if (pile.some(card => card.id === before[0])) problems.push("mouse swipe did not pass " + before[0]);
  const touchTop = topCard();
  if (!touchTop) return problems.concat(["no card for the touch swipe"]);
  const touchId = touchTop.card && touchTop.card.id;
  swipe(touchTop, 180, "touch");
  await new Promise(r => setTimeout(r, 450));
  if (pile.some(card => card.id === touchId)) problems.push("touch swipe did not save " + touchId);
  if (!document.querySelector("#deck .card")) problems.push("no card left on the table");
  return problems;
});
note(!swipes.length, "deck still swipes by touch and mouse", (swipes || []).join(" | "));
await phone.close();

const desk = await openReturn({ width: 1440, height: 900 });
const deskDigest = await desk.evaluate(() => {
  const node = document.getElementById("welcomeBack");
  return { hidden: !node || node.hidden, text: node ? node.innerText : "" };
});
note(!deskDigest.hidden && /since you were here/i.test(deskDigest.text), "return visit shows the digest at 1440x900", deskDigest.text.slice(0, 240));
await desk.screenshot({ path: "/opt/cursor/artifacts/screenshots/welcome_back_1440x900.png", fullPage: false });
await desk.screenshot({ path: "/opt/cursor/artifacts/welcome_back_1440x900.png", fullPage: false });
broken = await brokenImages(desk);
note(!broken.length, "no broken images at 1440x900", broken.slice(0, 4).join(" | "));
off = await clipped(desk);
note(!off.length, "nothing clipped at 1440x900", off.join(" | "));
await desk.close();

note(!consoleErrors.length, "0 console errors", consoleErrors.slice(0, 8).join(" | "));

if (problems.length) {
  console.error("welcome-back checks failed:\n" + problems.join("\n"));
  await shutdown(1);
} else {
  console.log("welcome-back checks passed");
  await shutdown(0);
}
