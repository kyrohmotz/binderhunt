// Species and illustrator master-set chase math, pins, and wishlist undo.
// Uses the saved price file only. Run: npx -y node@22 scripts/test_chase.mjs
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
require(resolve(root, "js/browse.js"));
require(resolve(root, "js/art.js"));
const Chase = require(resolve(root, "js/chase.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/chase.js"), "utf8");
const ui = readFileSync(resolve(root, "js/chase-ui.js"), "utf8");
assert.match(sw, /const VERSION = "bh-46"/);
assert.match(sw, /"js\/chase\.js"/);
assert.match(sw, /"js\/chase-ui\.js"/);
assert.match(sw, /"css\/chase\.css"/);
assert.equal(html.includes("js/chase.js"), false, "chase stays off the first paint");
assert.equal(html.includes("js/chase-ui.js"), false, "chase ui stays off the first paint");
assert.equal(html.includes("css/chase.css"), false, "chase css stays off the first paint");
assert.match(app, /js\/chase\.js/);
assert.match(app, /js\/chase-ui\.js/);
assert.match(app, /css\/chase\.css/);
assert.equal(Chase.KEY, "bh.chase.v1");
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|fetch\(/);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

assert.equal(Chase.moneyText(NaN), "");
assert.equal(Chase.moneyText(0), "");
assert.equal(Chase.moneyText(-4), "");
assert.equal(Chase.moneyText(0.004), "");
assert.equal(Chase.moneyText(null), "");
assert.equal(Chase.compactMoney(0), "");
assert.ok(!/NaN|\$0/.test(Chase.moneyText(12.5)));
assert.equal(Chase.moneyText(12.5), "$12.50");
assert.equal(Chase.headlineOf({ history: [{ d: "2026/10/01", v: "holofoil", m: 0 }, { d: "2026/10/02", v: "holofoil", m: NaN }] }), null);
assert.equal(Chase.headlineOf({
  history: [{ d: "2026/10/01", v: "holofoil", m: 40 }],
  graded: [{ company: "PSA", grade: "10", market: 900 }]
}), 40);

const fixture = {
  "g1-1": { name: "Gengar", illustrator: "Tomokazu Komiya", history: [{ d: "2024/01/01", v: "holofoil", m: 40 }] },
  "g1-2": { name: "Gengar", illustrator: "Tomokazu Komiya", history: [{ d: "2025/06/01", v: "holofoil", m: 55 }] },
  "g1-3": { name: "Gengar", illustrator: "Ken Sugimori", history: [{ d: "2023/01/01", v: "normal", m: 0 }] },
  "g1-4": { name: "Gengar", illustrator: "Ken Sugimori", history: [{ d: "2022/01/01", v: "normal", m: 0 }] },
  "g1-5": { name: "Haunter", illustrator: "Tomokazu Komiya", history: [{ d: "2024/03/01", v: "holofoil", m: 18 }] },
  "e1-1": { name: "Espeon", illustrator: "Atsuko Nishida", history: [{ d: "2026/01/01", v: "holofoil", m: 22 }] },
  "e1-2": { name: "Espeon ex", illustrator: "5ban Graphics", history: [{ d: "2026/02/01", v: "holofoil", m: NaN }] },
  "e1-3": { name: "Espeon VMAX", illustrator: "PLANETA", history: [{ d: "2026/03/01", v: "holofoil", m: 0.004 }] },
  "train-1": { name: "Professor Juniper", history: [{ d: "2026/01/01", v: "normal", m: 3 }] }
};

const index = Chase.indexCatalog(fixture);
const gengars = Chase.cardsFor(index, "pokemon", "Gengar");
assert.equal(gengars.length, 4, "unpriced Gengar cards stay on the master set");
assert.ok(gengars.every(card => Chase.speciesOf(card.name) === "Gengar"));
const komiya = Chase.cardsFor(index, "artist", "Tomokazu Komiya");
assert.deepEqual(komiya.map(card => card.id).sort(), ["g1-1", "g1-2", "g1-5"]);
assert.equal(Chase.cardsFor(index, "illustrator", "Tomokazu Komiya").length, 3);
assert.equal(Chase.cardsFor(index, "pokemon", "Juniper").length, 0);
const opened = Chase.indexCatalog(fixture, [{ id: "swsh4-43", name: "Pikachu V", artist: "5ban Graphics", price: 12.33 }]);
assert.equal(Chase.cardsFor(opened, "pokemon", "Pikachu").some(card => card.id === "swsh4-43"), false, "opened cards stay off the species master set");
assert.equal(Chase.cardsFor(opened, "artist", "5ban Graphics").some(card => card.id === "swsh4-43"), true, "opened cards can join the illustrator shelf");

const owned = ["g1-1"];
const wish = ["g1-2", "g1-1"];
const prog = Chase.progress(gengars, owned, wish);
assert.equal(prog.total, 4);
assert.equal(prog.owned, 1);
assert.equal(prog.wishlisted, 2);
assert.equal(prog.wishOnly, 1);
assert.equal(prog.missing, 3);
assert.equal(prog.pct, 25);
assert.equal(prog.complete, false);
const segs = Chase.barSegments(prog);
assert.ok(segs && segs.owned === 25 && segs.wish === 25);

const val = Chase.valuation(gengars, owned, wish);
assert.equal(val.priced, 2);
assert.equal(val.unpriced, 2);
assert.equal(val.total, 95);
assert.equal(val.ownedValue, 40);
assert.equal(val.remaining, 55);
assert.equal(val.totalLabel, "$95.00");
assert.equal(val.ownedLabel, "$40.00");
assert.equal(val.remainingLabel, "$55.00");
assert.match(val.note, /2 cards priced/);
assert.match(val.note, /2 unpriced/);
assert.ok(!/NaN|\$0/.test(val.totalLabel + val.ownedLabel + val.remainingLabel + val.note));

const espeon = Chase.cardsFor(index, "pokemon", "Espeon");
assert.equal(espeon.length, 3);
const espeonVal = Chase.valuation(espeon, [], []);
assert.equal(espeonVal.priced, 1);
assert.equal(espeonVal.unpriced, 2);
assert.equal(espeonVal.total, 22);
assert.equal(espeonVal.ownedValue, null);
assert.equal(espeonVal.ownedLabel, "");
assert.equal(espeonVal.remaining, 22);
assert.ok(!espeonVal.ownedLabel);

const nonePriced = Chase.valuation(Chase.cardsFor(index, "pokemon", "Missingno"), [], []);
assert.equal(nonePriced.total, null);
assert.equal(nonePriced.totalLabel, "");

const counts = Chase.filterCounts(gengars, owned, wish);
assert.deepEqual(counts, { all: 4, missing: 3, owned: 1, wishlisted: 2 });
assert.deepEqual(Chase.filterCards(gengars, "owned", owned, wish).map(card => card.id), ["g1-1"]);
assert.deepEqual(Chase.filterCards(gengars, "wishlisted", owned, wish).map(card => card.id).sort(), ["g1-1", "g1-2"]);
assert.equal(Chase.filterCards(gengars, "missing", owned, wish).length, 3);
assert.equal(Chase.filterCards(gengars, "all", owned, wish).length, 4);

const high = Chase.sortCards(gengars, "price-desc");
assert.deepEqual(high.map(card => card.id), ["g1-2", "g1-1", "g1-3", "g1-4"]);
const low = Chase.sortCards(gengars, "price-asc");
assert.deepEqual(low.map(card => card.id), ["g1-1", "g1-2", "g1-3", "g1-4"]);
const newest = Chase.sortCards(gengars, "newest");
assert.equal(newest[0].id, "g1-2");
const oldest = Chase.sortCards(gengars, "oldest");
assert.equal(oldest[0].id, "g1-4");
const eraCards = [
  { id: "bw1-115", name: "Pikachu", setId: "bw1", price: 1 },
  { id: "sv03.5-173", name: "Pikachu", setId: "sv03.5", price: 2 },
  { id: "me02.5-276", name: "Pikachu ex", setId: "me02.5", price: 3 },
  { id: "swsh4-170", name: "Pikachu V", setId: "swsh4", price: 4 }
];
assert.deepEqual(Chase.sortCards(eraCards, "newest").map(card => card.id), ["me02.5-276", "sv03.5-173", "swsh4-170", "bw1-115"]);
assert.deepEqual(Chase.sortCards(eraCards, "oldest").map(card => card.id), ["bw1-115", "swsh4-170", "sv03.5-173", "me02.5-276"]);
const named = Chase.sortCards(gengars, "name");
assert.ok(named.every((card, i) => i === 0 || named[i - 1].name.localeCompare(card.name) <= 0));

function memoryStorage(seed) {
  const bag = Object.assign({}, seed || {});
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : null; },
    setItem(key, value) { bag[key] = String(value); },
    bag
  };
}

const store = memoryStorage();
assert.deepEqual(Chase.readPins(store), { v: 1, pins: [] });
Chase.togglePin(store, "pokemon", "Gengar", 100);
Chase.togglePin(store, "artist", "Tomokazu Komiya", 200);
let pins = Chase.readPins(store).pins;
assert.equal(pins.length, 2);
assert.equal(pins[0].type, "artist");
assert.equal(pins[0].name, "Tomokazu Komiya");
assert.equal(pins[0].key, "tomokazu komiya");
assert.equal(pins[0].pinnedAt, 200);
assert.equal(Chase.isPinned(store, "pokemon", "Gengar"), true);
Chase.togglePin(store, "pokemon", "Gengar", 300);
assert.equal(Chase.isPinned(store, "pokemon", "gengar"), false);
assert.equal(Chase.readPins(store).pins.length, 1);

const capStore = memoryStorage();
for (let i = 0; i < 14; i++) Chase.togglePin(capStore, "pokemon", "Mon" + i, i + 1);
assert.equal(Chase.readPins(capStore).pins.length, 12);
assert.equal(Chase.readPins(capStore).pins[0].name, "Mon13");
assert.equal(Chase.readPins(capStore).pins.some(pin => pin.name === "Mon0"), false);

const corrupt = memoryStorage({ "bh.chase.v1": "{not json" });
assert.deepEqual(Chase.readPins(corrupt), { v: 1, pins: [] });
const weird = memoryStorage({ "bh.chase.v1": JSON.stringify({ v: 1, pins: [null, { type: "dragon" }, { type: "pokemon", name: "Eevee", pinnedAt: 9 }, { type: "pokemon", name: "Eevee" }] }) });
assert.equal(Chase.readPins(weird).pins.length, 1);
assert.equal(Chase.readPins(weird).pins[0].name, "Eevee");
const wrongVersion = memoryStorage({ "bh.chase.v1": JSON.stringify({ v: 2, pins: [{ type: "pokemon", name: "Mew" }] }) });
assert.deepEqual(Chase.readPins(wrongVersion).pins, []);
Chase.unpin(store, "artist", "Tomokazu Komiya");
assert.equal(Chase.readPins(store).pins.length, 0);

const missingPlan = Chase.wishlistMissing(gengars, owned, wish);
assert.deepEqual(missingPlan.add.map(card => card.id).sort(), ["g1-3", "g1-4"]);
assert.equal(missingPlan.count, 2);
const applied = Chase.applyWishlist([{ id: "g1-2", name: "Gengar" }], missingPlan.add);
assert.deepEqual(applied.added.sort(), ["g1-3", "g1-4"]);
assert.equal(applied.wish.length, 3);
const undone = Chase.undoWishlist(applied.wish.concat([{ id: "keep-1", name: "Keep" }]), applied.added);
assert.deepEqual(undone.map(card => card.id).sort(), ["g1-2", "keep-1"]);
const again = Chase.applyWishlist(applied.wish, missingPlan.add);
assert.deepEqual(again.added, []);

const cache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const live = Chase.indexCatalog(cache.cards);
const liveGengar = Chase.cardsFor(live, "pokemon", "Gengar");
assert.ok(liveGengar.length >= 8, "cached Gengar cards " + liveGengar.length);
const liveVal = Chase.valuation(liveGengar, [], []);
assert.ok(!/NaN/.test(liveVal.totalLabel + liveVal.remainingLabel + liveVal.note));
assert.ok(liveVal.priced <= liveGengar.length);
liveGengar.forEach(card => {
  const text = Chase.moneyText(card.price);
  assert.ok(!text || (!/NaN/.test(text) && text !== "$0.00" && text !== "$0"));
});

const PORT = 8841;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");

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
    } catch (e) {}
    await sleep(100);
  }
  throw new Error("local server did not start");
}

const boot = `(() => {
  window.__bhFreezeBrowse = true;
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  const iso = bag.year + "-" + bag.month + "-" + bag.day;
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("binderhuntWish","[]");
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[]}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"off",currency:"USD"}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:["g1-1"],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
  localStorage.removeItem("bh.chase.v1");
})();`;

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", err => errors.push(String(err && err.message || err).split("\n")[0]));
page.on("console", msg => {
  if (msg.type() !== "error") return;
  const text = msg.text();
  if (!text || /logo\.webp|symbol\.webp|Failed to load resource/i.test(text)) return;
  errors.push(text.split("\n")[0]);
});
page.on("request", req => {
  if (/scrydex\.com/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
});
await page.addInitScript(boot);
await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => typeof openBrowse === "function" && typeof meta !== "undefined" && meta.ready && typeof scrydex !== "undefined" && scrydex.ready);

const problems = [];
function note(ok, name, extra) {
  if (ok) console.log("ok", name);
  else {
    problems.push(name + (extra ? " — " + extra : ""));
    console.log("FAIL", name, extra || "");
  }
}

await page.evaluate(cards => {
  browseBuildStarted = true;
  const bag = JSON.parse(JSON.stringify(cards));
  scrydex = { ready: true, cards: bag };
  window.__bhChaseCards = JSON.parse(JSON.stringify(cards));
  browseIndex = BinderBrowse.buildIndex(bag);
  browseReady = true;
  ownedIds.clear();
  ownedIds.add("g1-1");
}, fixture);

await page.evaluate(() => openBrowse("pokemon", "Gengar"));
await page.waitForSelector("#chaseSort");
const shelf = await page.evaluate(() => ({
  title: (document.getElementById("browseTitle") || {}).textContent || "",
  counts: (document.querySelector(".chase-counts") || {}).textContent || "",
  money: [...document.querySelectorAll(".chase-money-item b")].map(node => node.textContent),
  note: (document.querySelector(".chase-note") || {}).textContent || "",
  filters: [...document.querySelectorAll("[data-chase-filter]")].map(btn => btn.textContent),
  sort: (document.getElementById("chaseSort") || {}).value || "",
  pin: (document.getElementById("chasePin") || {}).textContent || "",
  wish: (document.getElementById("chaseWishMissing") || {}).textContent || "",
  prices: [...document.querySelectorAll(".tile-price")].map(node => node.textContent),
  strip: !!document.querySelector(".chase-strip"),
  body: document.body.innerText
}));
note(shelf.title === "Gengar", "Gengar chase opens", JSON.stringify(shelf.title));
note(/1 \/ 4 owned/.test(shelf.counts) && /0 wishlisted/.test(shelf.counts) && /3 missing/.test(shelf.counts), "summary counts owned, wishlisted, and missing", shelf.counts);
note(shelf.money[0] === "$95.00" && shelf.money[1] === "$40.00" && shelf.money[2] === "$55.00", "price-first totals skip unpriced cards", JSON.stringify(shelf.money));
note(/2 cards priced/.test(shelf.note) && /2 unpriced/.test(shelf.note) && !/NaN|\$0(?:\.00)?\b/.test(shelf.body), "unpriced cards are noted and never shown as NaN or $0", shelf.note);
note(shelf.filters.join("|") === "All (4)|Missing (3)|Owned (1)|Wishlisted (0)", "filter chips carry live counts", JSON.stringify(shelf.filters));
note(shelf.sort === "price-desc", "default sort is price high to low", shelf.sort);
note(shelf.pin === "Pin chase", "pin chase starts unpinned", shelf.pin);
note(shelf.wish === "Wishlist missing (3)", "wishlist missing counts cards not already saved", shelf.wish);
note(shelf.prices[0] === "$55.00" && shelf.prices[1] === "$40.00" && shelf.prices.slice(2).every(text => text === "No price yet"), "shelf stays price first and labels unpriced cards", JSON.stringify(shelf.prices));
note(!shelf.strip, "My Chases stays hidden until a chase is pinned");

await page.locator("[data-chase-filter='missing']").click();
const missingOnly = await page.locator(".price-tile").count();
note(missingOnly === 3, "Missing filter hides the owned card", String(missingOnly));
await page.locator("#chaseSort").selectOption("name");
const namedTiles = await page.locator(".tile-name").allInnerTexts();
note(namedTiles.length === 3, "Name sort keeps the filtered cards", JSON.stringify(namedTiles));

await page.locator("[data-chase-filter='all']").click();
await page.locator("#chasePin").click();
const pinned = await page.evaluate(() => ({
  label: (document.getElementById("chasePin") || {}).textContent || "",
  stored: JSON.parse(localStorage.getItem("bh.chase.v1") || "null"),
  strip: (document.querySelector(".chase-strip-title") || {}).textContent || "",
  pinName: (document.querySelector(".chase-pin-name") || {}).textContent || ""
}));
note(pinned.label === "Pinned" && pinned.stored && pinned.stored.pins && pinned.stored.pins[0].name === "Gengar", "pin persists under bh.chase.v1", JSON.stringify(pinned));
note(pinned.strip === "My Chases" && pinned.pinName === "Gengar", "My Chases strip appears after pinning", JSON.stringify(pinned));

await page.locator("#chaseWishMissing").click();
await page.waitForSelector("#binderToast:not([hidden])");
const wished = await page.evaluate(() => ({
  ids: wish.map(card => card.id).sort(),
  toast: (document.querySelector("#binderToast span") || {}).textContent || "",
  undo: !!(document.querySelector("#binderToast button")),
  button: document.getElementById("chaseWishMissing")
}));
note(wished.ids.join("|") === "g1-2|g1-3|g1-4" && /Wishlisted 3 missing/.test(wished.toast) && wished.undo && !wished.button, "wishlist missing adds only unsaved cards and offers undo", JSON.stringify(wished));
await page.locator("#binderToast button").click();
const undoneUi = await page.evaluate(() => wish.map(card => card.id));
note(undoneUi.length === 0, "undo removes only the cards added by that click", JSON.stringify(undoneUi));

await page.locator("#browseBack").click();
await page.waitForSelector(".chase-strip");
await page.locator(".chase-pin-open").click();
await page.waitForFunction(() => (document.getElementById("browseTitle") || {}).textContent === "Gengar");
note(true, "pinned chase opens from My Chases");
await page.locator(".chase-pin-unpin").click();
const unpinned = await page.evaluate(() => ({
  strip: !!document.querySelector(".chase-strip"),
  pins: JSON.parse(localStorage.getItem("bh.chase.v1") || "{}").pins || []
}));
note(!unpinned.strip && unpinned.pins.length === 0, "quick unpin clears My Chases", JSON.stringify(unpinned));

await page.evaluate(() => openBrowse("illustrator", "Tomokazu Komiya"));
await page.waitForSelector("#chaseSort");
const artist = await page.evaluate(() => ({
  title: (document.getElementById("browseTitle") || {}).textContent || "",
  counts: (document.querySelector(".chase-counts") || {}).textContent || "",
  tiles: document.querySelectorAll(".price-tile").length
}));
note(artist.title === "Tomokazu Komiya" && /1 \/ 3 owned/.test(artist.counts) && artist.tiles === 3, "illustrator chase uses the same tracker", JSON.stringify(artist));

async function edges() {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const nodes = [...document.querySelectorAll(".chase-summary, .chase-tools, .chase-pin, .price-tile, #chasePin, #chaseSort")].map(el => {
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right, width: box.width };
    });
    return { vw, doc: document.documentElement.scrollWidth, nodes };
  });
}
let box = await edges();
note(box.doc <= box.vw + 1 && box.nodes.every(node => node.left >= -1 && node.right <= box.vw + 1), "390 chase layout stays inside the screen", JSON.stringify(box));

await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForFunction(() => document.getElementById("browseTitle") && document.getElementById("browseTitle").textContent === "Tomokazu Komiya");
box = await edges();
note(box.doc <= box.vw + 1 && box.nodes.every(node => node.left >= -1 && node.right <= box.vw + 1), "1440 chase layout stays inside the screen", JSON.stringify(box));

await page.locator("#setsScroll #chasePin").focus();
await page.keyboard.press("Enter");
const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
note(focused === "chasePin", "pin chase keeps keyboard focus", focused);

if (errors.length) problems.push("page errors: " + [...new Set(errors)].slice(0, 6).join(" | "));
if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
}
console.log("chase tracker ok", liveGengar.length);
await shutdown(0);
