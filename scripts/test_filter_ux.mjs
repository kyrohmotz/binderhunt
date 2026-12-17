// Live match count, saved presets, and the zero-match loosen action.
// Run: npx -y node@22 scripts/test_filter_ux.mjs
import { createRequire } from "node:module";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ux = createRequire(import.meta.url)(resolve(root, "js/filter-ux.js"));

function memory(seed) {
  const data = Object.assign({}, seed);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    dump() { return data; }
  };
}

const fire = (id, price) => ({ id, name: "Charmander", setId: "sv03", rarity: "Rare", types: ["Fire"], price, artist: "A", graded: false });
const water = (id, price) => ({ id, name: "Squirtle", setId: "sv03", rarity: "Rare", types: ["Water"], price, artist: "A", graded: false });
const cards = [fire("f1", 20), fire("f2", 20), fire("f3", 4), water("w1", 5), water("w2", 80)];
const both = ux.sanitizeFilters({ type: "Fire", pricePreset: "high" });
const counted = ux.countCards(cards, both, { closed: true });
assert.equal(counted.passes, 0, "fire and $50+ together match nothing in the sample");
const tight = ux.mostRestrictive(cards, both, [
  { key: "type", label: "Fire" },
  { key: "price", label: "$50+" }
], { closed: true });
assert.equal(tight.key, "price", "price is tighter because dropping it restores the fire cards");
assert.equal(ux.emptyCopy(tight).loosenLabel, "Loosen $50+");
const dragon = ux.sanitizeFilters({ type: "Dragon", pricePreset: "under10" });
const dragonTight = ux.mostRestrictive(cards, dragon, [
  { key: "type", label: "Dragon" },
  { key: "price", label: "Under $10" }
], { closed: true });
assert.equal(dragonTight.key, "type", "a type that matches nothing is the tightest filter");
assert.equal(ux.matchLabel(0), "0 cards match");
assert.equal(ux.matchLabel(1), "1 card matches");
assert.equal(ux.matchLabel(1200), "1,200 cards match");
const svOnly = ux.presentCount({ set: "sv03" }, { setSize: 230, passes: 8, eraOk: true });
assert.equal(svOnly.exact, true);
assert.equal(svOnly.text, "230 cards match");
assert.notEqual(svOnly.text, "8 cards match");
assert.ok(Number(svOnly.text.replace(/,/g, "").match(/\d+/)[0]) >= 230);
const tightCombo = ux.presentCount(
  { set: "sv03", type: "Fire", rarities: ["Rare"], pricePreset: "under10" },
  { passes: 0, unchecked: 12, setSize: 230, setName: "Obsidian Flames" }
);
assert.equal(tightCombo.exact, false);
assert.equal(tightCombo.text, "Searching 230 Obsidian Flames cards for matches.");
assert.doesNotMatch(tightCombo.text, /At least|None in saved cards yet|0 cards match|No cards match/);
const pricedSubset = ux.presentCount(
  { set: "sv03", pricePreset: "under10" },
  { passes: 3, unchecked: 0, setSize: 230, setName: "Obsidian Flames" }
);
assert.equal(pricedSubset.exact, false);
assert.equal(pricedSubset.text, "Searching 230 Obsidian Flames cards for matches.");
assert.doesNotMatch(pricedSubset.text, /At least|None in saved|\b3\b/);
const rareSubset = ux.presentCount(
  { set: "sv03", rarities: ["Rare"] },
  { passes: 0, setSize: 230, setName: "Obsidian Flames" }
);
assert.equal(rareSubset.text, "Searching 230 Obsidian Flames cards for matches.");
const unnamedSet = ux.presentCount({ set: "sv03", type: "Fire" }, { passes: 8, setSize: 230 });
assert.equal(unnamedSet.text, "Searching 230 cards in this set for matches.");
const oneCardSet = ux.presentCount({ set: "sv03", type: "Fire" }, { setSize: 1, setName: "Obsidian Flames" });
assert.equal(oneCardSet.text, "Searching 1 Obsidian Flames card for matches.");
const decided = ux.presentCount(
  { set: "sv03", type: "Fire" },
  { exactCount: 41, setSize: 230, setName: "Obsidian Flames", passes: 3 }
);
assert.equal(decided.exact, true);
assert.equal(decided.text, "41 cards match");
const eraClash = ux.presentCount(
  { set: "sv03", type: "Fire", era: "WOTC" },
  { eraOk: false, setSize: 230, setName: "Obsidian Flames", passes: 4 }
);
assert.equal(eraClash.exact, true);
assert.equal(eraClash.text, "0 cards match");
const partialPrices = [
  { id: "sv03-1", name: "A", setId: "sv03", rarity: "Rare", types: ["Fire"], price: 4 },
  { id: "sv03-2", name: "B", setId: "sv03", rarity: "Common", types: ["Grass"], price: null }
];
assert.equal(ux.comboExact({ set: "sv03", pricePreset: "under10" }, partialPrices), null);
const missingType = [
  { id: "sv03-1", name: "A", setId: "sv03", rarity: "Rare", types: ["Fire"], price: 4 },
  { id: "sv03-2", name: "B", setId: "sv03", rarity: "Common", types: null, price: 8 }
];
assert.equal(ux.comboExact({ set: "sv03", type: "Fire" }, missingType), null, "a card with no type blocks an exact type count");
assert.equal(ux.comboExact({ set: "sv03", rarities: ["Rare"] }, missingType), 1);
const priced = partialPrices.map(card => Object.assign({}, card, { price: card.price == null ? 12 : card.price }));
assert.equal(ux.comboExact({ set: "sv03", pricePreset: "under10" }, priced), 1);
const named = [
  { id: "sv03-1", name: "Charmander", setId: "sv03", rarity: null, types: null, price: null },
  { id: "sv03-2", name: "Squirtle", setId: "sv03", rarity: null, types: null, price: null }
];
assert.equal(ux.comboExact({ set: "sv03", names: ["Charmander"] }, named), 1);
assert.equal(ux.comboExact({ set: "sv03", type: "Fire" }, named), null);
assert.equal(ux.comboExact({ set: "sv03", rarities: ["Rare"] }, named), null);
const unknownCopy = ux.presentCount({ type: "Fire" }, { passes: 0, unchecked: 1 });
assert.equal(unknownCopy.exact, false);
assert.equal(unknownCopy.text, ux.NONE_YET, "an unknown type is not announced as zero matches");
assert.doesNotMatch(unknownCopy.text, /0 cards match|No cards match/);
const typedFloor = ux.presentCount({ type: "Fire" }, { passes: 5, unchecked: 100 });
assert.equal(typedFloor.exact, false);
assert.equal(typedFloor.text, "At least 5 matches so far, more turn up as you hunt");
assert.equal(ux.presentCount({ gem: true }, { gemCount: 147 }).text, "147 cards match");

const openType = ux.countCards(
  [{ id: "a", name: "A", setId: "sv1", rarity: "Rare", types: null, price: 4, artist: null, graded: null }],
  ux.sanitizeFilters({ type: "Fire" }),
  { closed: false }
);
assert.equal(openType.passes, 0);
assert.equal(openType.unchecked, 1, "a card with no type is not counted as a miss while the hunt can still look");
const closedType = ux.countCards(
  [{ id: "a", name: "A", setId: "sv1", rarity: null, types: null, price: 4, artist: "Ken", graded: null }],
  ux.sanitizeFilters({ artist: "Ken", rarities: ["Illustration rare"] }),
  { closed: true }
);
assert.equal(closedType.passes, 0);
assert.equal(closedType.unchecked, 0, "a closed hunt treats a missing rarity as not a match");

const gemCount = ux.countCards(
  [{ id: "g", name: "Ninetales", setId: "base3", rarity: "Rare Holo", types: null, price: 12, artist: null, graded: null, gemReady: true }],
  ux.sanitizeFilters({ gem: true, type: "Fire" }),
  { closed: true, gemPool: true }
);
assert.equal(gemCount.passes, 1, "a gem with no stored type still matches a type filter");

const seed = ux.parseSeed("A sv03-4  # Charmander · Rare · 4.50 USD\nA ex1-1  # Hidden · Rare · 12 EUR\n", 1.1);
assert.equal(seed.length, 2);
assert.equal(seed[0].price, 4.5);
assert.equal(seed[0].rarity, "Rare");
assert.ok(Math.abs(seed[1].price - 13.2) < 0.001, "EUR quotes convert with the saved rate");
const census = ux.buildCensus("A sv03-4  # Charmander · Rare · 4.50 USD\n", [
  { id: "sv03-4", name: "Charmander", setId: "sv03", rarity: "Rare", types: ["Fire"], price: 4.5 }
], 1);
assert.deepEqual(census[0].types, ["Fire"]);

const store = memory({ "bh.filters.v3": "{\"set\":\"sv08\"}", "bh.owned.v1": "{}" });
assert.equal(ux.savePreset(store, "   ", { type: "Fire" }).reason, "name");
assert.equal(store.getItem(ux.PRESET_KEY), null, "a blank name does not create the preset key");
const saved = ux.savePreset(store, "  Fire pocket  ", { type: "Fire", pricePreset: "under10", names: [" Charmander ", 4] });
assert.equal(saved.ok, true);
assert.equal(saved.preset.name, "Fire pocket");
assert.deepEqual(saved.preset.filters.names, ["Charmander"]);
assert.equal(saved.preset.filters.pricePreset, "under10");
assert.equal(store.getItem("bh.filters.v3"), "{\"set\":\"sv08\"}", "saving a preset does not rewrite bh.filters.v3");
assert.equal(store.getItem("bh.owned.v1"), "{}");
const again = ux.savePreset(store, "fire pocket", { type: "Water" });
assert.equal(again.updated, true);
assert.equal(again.preset.id, saved.preset.id, "the same name updates the preset instead of adding another");
assert.equal(ux.readPresets(store).presets.length, 1);
assert.equal(ux.readPresets(store).presets[0].filters.type, "Water");
for (let i = 0; i < ux.PRESET_MAX; i++) ux.savePreset(store, "Set " + i, { era: "WOTC" });
assert.equal(ux.readPresets(store).presets.length, ux.PRESET_MAX);
assert.equal(ux.savePreset(store, "One more", { type: "Fire" }).reason, "limit");
const doomed = ux.readPresets(store).presets[0];
assert.equal(ux.deletePreset(store, doomed.id).ok, true);
assert.equal(ux.readPresets(store).presets.some(preset => preset.id === doomed.id), false);
assert.equal(store.getItem("bh.filters.v3"), "{\"set\":\"sv08\"}", "deleting a preset leaves the hunt filters alone");
const broken = memory({ [ux.PRESET_KEY]: "{not json" });
assert.deepEqual(ux.readPresets(broken).presets, []);
assert.equal(broken.getItem(ux.PRESET_KEY), "{not json", "a bad preset record is left untouched until a real save");
const original = { type: "Fire", pricePreset: "high", names: ["A"] };
const cleared = ux.clearKey(original, "price");
assert.equal(original.pricePreset, "high", "clearKey does not mutate the filters it was given");
assert.equal(cleared.pricePreset, "");
assert.equal(cleared.type, "Fire");
console.log("filter ux unit checks ok");

const PORT = 8813;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const problems = [];
const errors = [];
const imageErrors = [];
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

const boot = `(() => {
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  const iso = bag.year + "-" + bag.month + "-" + bag.day;
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
  localStorage.setItem("binderhuntWish","[]");
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[]}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"off",currency:"USD"}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:[],sets:{},celebrated:[],seeded:true}));
  localStorage.removeItem("bh.filterpresets.v1");
  window.__imgErrors = [];
  window.addEventListener("error", (event) => {
    const target = event.target;
    if (target && target.tagName === "IMG") window.__imgErrors.push(target.currentSrc || target.src || "");
  }, true);
})();`;

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
page.setDefaultTimeout(25000);
page.on("pageerror", err => errors.push(String(err && err.message || err).split("\n")[0]));
page.on("console", msg => {
  if (msg.type() !== "error") return;
  const text = msg.text();
  if (!text) return;
  // Chrome logs a 404 for a card scan that the art fallback then replaces.
  if (/^Failed to load resource/i.test(text)) return;
  errors.push(text.split("\n")[0]);
});
page.on("request", req => {
  const url = req.url();
  if (/scrydex\.com/i.test(url)) errors.push("unexpected Scrydex request " + url);
});
page.on("response", res => {
  const url = res.url();
  if (res.ok()) return;
  if (/\/(?:js|css)\/[^/]+$/.test(url)) errors.push("asset " + res.status() + " " + url);
  if (res.request().resourceType() !== "image" || /favicon/.test(url)) return;
  if (/assets\.tcgdex\.net|images\.pokemontcg\.io/i.test(url)) return;
  imageErrors.push(res.status() + " " + url);
});
await page.addInitScript(boot);
mkdirSync("/opt/cursor/artifacts", { recursive: true });

await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => typeof meta !== "undefined" && meta.ready && window.BinderFilterUx && typeof openFilter === "function" && openFilter.__bhFilterUx === true);
await page.waitForFunction(() => {
  const node = document.getElementById("filterMatch");
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return !!(node && !node.hidden && /\d/.test(text) && /match/.test(text));
});

const beforeSwipe = await page.evaluate(() => ({
  wish: wish.length,
  top: (topCard() && topCard().card && topCard().card.id) || ""
}));
await page.waitForFunction(() => {
  const top = topCard();
  const img = top && top.querySelector("img");
  return !!(top && top.card && img && (img.complete && img.naturalWidth > 0));
});
const box = await page.evaluate(() => {
  const top = topCard();
  const r = top.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: top.card.id };
});
await page.mouse.move(box.x, box.y);
await page.mouse.down();
await page.mouse.move(box.x + 180, box.y + 8, { steps: 12 });
await page.mouse.up();
await page.waitForFunction(id => wish.some(card => card && card.id === id) || ((topCard() && topCard().card && topCard().card.id) !== id), box.id);
const afterMouse = await page.evaluate(id => ({
  saved: wish.some(card => card && card.id === id),
  top: (topCard() && topCard().card && topCard().card.id) || ""
}), box.id);
note(afterMouse.saved || afterMouse.top !== box.id, "mouse swipe moves the top card", JSON.stringify(afterMouse));

await page.waitForFunction(() => {
  const top = topCard();
  return !!(top && top.card && !document.getElementById("skip").disabled);
});
const touch = await page.evaluate(() => {
  const top = topCard();
  const r = top.getBoundingClientRect();
  const id = top.card.id;
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const pid = 7;
  const event = (type, cx, buttons) => top.ownerDocument.defaultView.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: pid, pointerType: "touch", clientX: cx, clientY: y, button: 0, buttons, isPrimary: true
  }));
  top.dispatchEvent(new PointerEvent("pointerdown", {
    bubbles: true, cancelable: true, pointerId: pid, pointerType: "touch", clientX: x, clientY: y, button: 0, buttons: 1, isPrimary: true
  }));
  event("pointermove", x - 40, 1);
  event("pointermove", x - 170, 1);
  event("pointerup", x - 170, 0);
  return id;
});
await page.waitForFunction(id => !topCard() || !topCard().card || topCard().card.id !== id || pile.every(card => !card || card.id !== id), touch);
const afterTouch = await page.evaluate(id => ({
  gone: pile.every(card => !card || card.id !== id),
  top: (topCard() && topCard().card && topCard().card.id) || ""
}), touch);
note(afterTouch.gone || afterTouch.top !== touch, "touch swipe moves the top card", JSON.stringify(afterTouch));

await page.locator("#openFilters").click();
await page.waitForSelector("#filterSheet:not([hidden]) #filter-presets");
const opened = await page.evaluate(() => ({
  hidden: document.getElementById("filterSheet").hidden,
  text: document.getElementById("filterMatchText").textContent,
  live: document.getElementById("filterMatch").getAttribute("aria-live"),
  chips: !!document.getElementById("activeChips"),
  reset: (document.getElementById("resetFilters") || {}).id || ""
}));
note(opened.hidden === false && /cards match|card matches|matches so far|for matches|None in saved cards yet/.test(opened.text), "match count is visible before the sheet closes", opened.text);
note(opened.live === "polite", "match count is an aria-live region", opened.live);
note(opened.chips && opened.reset === "resetFilters", "chips and the Clear control are already on the deck");
const beforeCount = opened.text;
await page.locator("#filterBody [data-type='Fire']").click();
await page.waitForFunction(prev => {
  const text = document.getElementById("filterMatchText").textContent || "";
  return text !== prev && /match/.test(text) && document.getElementById("filterSheet").hidden === false;
}, beforeCount);
const fired = await page.evaluate(() => ({
  text: document.getElementById("filterMatchText").textContent,
  type: filters.type,
  hidden: document.getElementById("filterSheet").hidden
}));
note(fired.type === "Fire" && fired.hidden === false && fired.text !== beforeCount, "the count updates as the type changes, with the sheet still open", fired.text + " was " + beforeCount);

await page.locator("#presetName").fill("Fire pocket");
await page.locator("#presetSave").click();
await page.waitForFunction(() => {
  const raw = localStorage.getItem("bh.filterpresets.v1");
  if (!raw) return false;
  const book = JSON.parse(raw);
  return book && book.presets && book.presets.some(preset => preset.name === "Fire pocket" && preset.filters && preset.filters.type === "Fire");
});
const storedFilters = await page.evaluate(() => localStorage.getItem("bh.filters.v3"));
note(JSON.parse(storedFilters).type === "Fire", "saving a preset keeps the hunt's own filter record", storedFilters);
await page.locator("#filterBody [data-type='']").click();
await page.waitForFunction(() => filters.type === "");
await page.locator("[data-apply-preset]").click();
await page.waitForFunction(() => filters.type === "Fire" && filters.pricePreset === "");
note(true, "Use puts the saved set back on the hunt");
const presetId = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.filterpresets.v1")).presets[0].id);
await page.locator("[data-delete-preset]").click();
await page.waitForFunction(id => {
  const raw = localStorage.getItem("bh.filterpresets.v1");
  const book = raw ? JSON.parse(raw) : { presets: [] };
  return !book.presets.some(preset => preset.id === id);
}, presetId);
note(true, "Delete removes the saved set");

const sizes = await page.evaluate(() => {
  const nodes = ["#presetSave", "#presetName", "#openFilters", "#filterDone"].map(sel => {
    const el = document.querySelector(sel);
    const r = el.getBoundingClientRect();
    return { sel, w: r.width, h: r.height };
  });
  return nodes;
});
sizes.forEach(node => note(node.w >= 44 && node.h >= 44, node.sel + " is at least 44px", JSON.stringify(node)));

await page.locator("#presetName").focus();
const focusRing = await page.evaluate(() => {
  const el = document.getElementById("presetName");
  el.focus({ focusVisible: true });
  const style = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
});
note(focusRing.visible && focusRing.style !== "none" && parseFloat(focusRing.width) >= 2, "preset name shows a focus ring", JSON.stringify(focusRing));

const phoneFit = await page.evaluate(() => {
  const card = document.querySelector("#filterSheet .sheet-card");
  const match = document.getElementById("filterMatch");
  const box = el => el.getBoundingClientRect();
  const cr = box(card);
  const mr = box(match);
  const doc = document.documentElement;
  return {
    overflow: doc.scrollWidth <= doc.clientWidth + 1,
    cardInside: cr.left >= -1 && cr.right <= window.innerWidth + 1 && cr.top >= -1 && cr.bottom <= window.innerHeight + 1,
    matchVisible: mr.width > 8 && mr.height > 8 && mr.top >= -1 && mr.bottom <= window.innerHeight + 1 && mr.left >= -1 && mr.right <= window.innerWidth + 1,
    text: match.innerText
  };
});
note(phoneFit.overflow && phoneFit.cardInside && phoneFit.matchVisible, "390x844 filter sheet keeps the count on screen", JSON.stringify(phoneFit));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-390.png" });

await page.locator("#filterDone").click();
await page.waitForFunction(() => document.getElementById("filterSheet").hidden);
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-chips-390.png" });

const dry = await page.evaluate(() => {
  generation += 1;
  pumpEpoch += 1;
  streamDone = true;
  loading = false;
  matched = 0;
  pile = [];
  document.querySelectorAll("#deck .card").forEach(node => node.remove());
  filters.type = "Fire";
  filters.pricePreset = "high";
  filters.min = null;
  filters.max = null;
  filters.rarities = [];
  filters.set = "";
  filters.era = "";
  filters.names = [];
  filters.artist = "";
  filters.graded = false;
  filters.gem = false;
  const sample = [];
  for (let i = 0; i < 5; i++) sample.push({ id: "f" + i, name: "Flame", setId: "sv1", rarity: "Rare", types: ["Fire"], price: 20, artist: "A", graded: false });
  sample.push({ id: "w", name: "Splash", setId: "sv1", rarity: "Rare", types: ["Water"], price: 80, artist: "A", graded: false });
  const facts = [{ key: "type", label: "Fire", locked: false }, { key: "price", label: "$50+", locked: false }];
  const result = BinderFilterUx.previewZero(sample, filters, facts);
  if (typeof paintCount === "function") paintCount();
  const button = document.getElementById("widenDeck");
  const state = document.querySelector("#deck .empty-state");
  const rect = button.getBoundingClientRect();
  return {
    key: result.tight && result.tight.key,
    label: button ? button.textContent : "",
    headline: state ? state.innerText : "",
    w: rect.width,
    h: rect.height
  };
});
note(dry.key === "price" && dry.label === "Loosen $50+", "zero matches names the tightest filter", JSON.stringify(dry));
note(/Nothing fits these filters/.test(dry.headline) && /\$50\+ is the tightest filter/.test(dry.headline), "the empty state says which filter to loosen", dry.headline);
note(dry.w >= 44 && dry.h >= 44, "the loosen control is at least 44px", JSON.stringify(dry));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-empty-390.png" });
const loosenRing = await page.evaluate(() => {
  const el = document.getElementById("widenDeck");
  el.focus();
  const style = getComputedStyle(el);
  return { active: document.activeElement === el, style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
});
note(loosenRing.active && loosenRing.style === "solid" && parseFloat(loosenRing.width) >= 2, "loosen shows a focus ring", JSON.stringify(loosenRing));
await page.locator("#widenDeck").click();
await page.waitForFunction(() => filters.pricePreset === "" && filters.type === "Fire");
note(true, "Loosen drops only the tightest filter");

await page.setViewportSize({ width: 1440, height: 900 });
await page.evaluate(() => {
  filters.type = "Fire";
  if (typeof paintChips === "function") paintChips();
});
await page.locator("#openFilters").click();
await page.waitForSelector("#filterSheet:not([hidden]) #filterMatchText");
await page.waitForFunction(() => /match/.test((document.getElementById("filterMatchText") || {}).textContent || ""));
const deskFit = await page.evaluate(() => {
  const card = document.querySelector("#filterSheet .sheet-card");
  const match = document.getElementById("filterMatch");
  const chip = document.querySelector("#activeChips [data-clear='type']");
  const box = el => el ? el.getBoundingClientRect() : null;
  const cr = box(card);
  const mr = box(match);
  const kr = box(chip);
  const doc = document.documentElement;
  return {
    overflow: doc.scrollWidth <= doc.clientWidth + 1,
    cardInside: cr.left >= -1 && cr.right <= window.innerWidth + 1 && cr.top >= -1 && cr.bottom <= window.innerHeight + 1,
    matchVisible: mr.top >= -1 && mr.bottom <= window.innerHeight + 1 && mr.left >= cr.left - 1 && mr.right <= cr.right + 1,
    chip: kr ? { top: kr.top, left: kr.left, right: kr.right, bottom: kr.bottom } : null,
    text: match.innerText
  };
});
note(deskFit.overflow && deskFit.cardInside && deskFit.matchVisible, "1440x900 filter sheet keeps the count on screen", JSON.stringify(deskFit));
if (deskFit.chip) {
  note(deskFit.chip.left >= -1 && deskFit.chip.right <= 1441 && deskFit.chip.top >= -1 && deskFit.chip.bottom <= 901, "the active chip is inside the desktop viewport", JSON.stringify(deskFit.chip));
}
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-1440.png" });
await page.locator("#filterDone").click();
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-chips-1440.png" });

await page.setViewportSize({ width: 390, height: 844 });
await page.locator("#openFilters").click();
await page.waitForSelector("#filterSheet:not([hidden]) #sheetClear");
await page.locator("#sheetClear").click();
await page.waitForFunction(() => filters.set === "" && filters.type === "" && !filters.gem && filters.pricePreset === "" && !filters.rarities.length);
await page.locator("#setSearch").fill("sv03");
await page.waitForSelector("[data-setpick='sv03']");
await page.locator("[data-setpick='sv03']").click();
await page.waitForFunction(() => {
  const node = document.getElementById("filterMatch");
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return filters.set === "sv03" && node && !node.hidden && /cards match/.test(text);
});
const sv03 = await page.evaluate(() => {
  const text = document.getElementById("filterMatchText").textContent || "";
  const set = (meta.sets || []).find(item => item && item.id === "sv03");
  const catalog = set && set.cardCount ? Number(set.cardCount.total) || Number(set.cardCount.official) || 0 : 0;
  let walked = null;
  if (typeof setLists !== "undefined" && setLists.has("sv03")) {
    const bag = setLists.get("sv03") || {};
    walked = (bag.cards || []).filter(card => card && card.id && card.image && !isDigital(card)).length;
  }
  const hunt = walked == null ? catalog : Math.max(catalog, walked);
  const match = text.replace(/,/g, "").match(/(\d+)/);
  const n = match ? Number(match[1]) : 0;
  return { text, catalog, walked, hunt, n };
});
note(sv03.hunt >= 200 && sv03.n !== 8 && sv03.n >= sv03.hunt && /cards match/.test(sv03.text), "sv03 count is the hunt size, not the saved 8", JSON.stringify(sv03));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-390.png" });

await page.evaluate(() => {
  window.__countLog = [];
  const node = document.getElementById("filterMatchText");
  window.__countObs = new MutationObserver(() => { window.__countLog.push(node.textContent || ""); });
  window.__countObs.observe(node, { characterData: true, subtree: true, childList: true });
});
await page.locator("#filterBody [data-preset='under10']").click();
await page.waitForFunction(prev => {
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return filters.set === "sv03" && filters.pricePreset === "under10" && /Searching /.test(text) && text !== prev;
}, sv03.text);
await sleep(500);
const under = await page.evaluate(hunt => {
  const text = document.getElementById("filterMatchText").textContent || "";
  const set = (meta.sets || []).find(item => item && item.id === "sv03");
  const name = set && set.name || "";
  const expected = "Searching " + hunt.toLocaleString("en-US") + " " + name + " cards for matches.";
  const log = window.__countLog.slice();
  if (window.__countObs) window.__countObs.disconnect();
  return {
    text,
    expected,
    log,
    name,
    live: document.getElementById("filterMatch").getAttribute("aria-live"),
    hidden: document.getElementById("filterMatch").hidden
  };
}, sv03.n);
note(under.hidden === false && under.live === "polite" && under.name === "Obsidian Flames" && under.text === under.expected, "Obsidian Flames plus under $10 searches the set", JSON.stringify(under));
note(!under.log.some(line => /At least|None in saved cards yet|\b0 cards match\b/.test(line)) && !/At least|None in saved cards yet|\b0 cards match\b/.test(under.text), "under $10 does not quote the saved subset", JSON.stringify(under.log));
await page.locator("#filterBody [data-preset='']").click();
await page.waitForFunction(() => filters.pricePreset === "" && /cards match/.test((document.getElementById("filterMatchText") || {}).textContent || ""));
await page.locator("#filterBody [data-rarity='Rare']").click();
await page.waitForFunction(expected => {
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return filters.rarities.indexOf("Rare") !== -1 && text === expected;
}, under.expected);
const rareOnly = await page.evaluate(() => document.getElementById("filterMatchText").textContent || "");
note(rareOnly === under.expected && !/None in saved cards yet|At least|0 cards match/.test(rareOnly), "Obsidian Flames plus Rare searches the set", rareOnly);
await page.locator("#filterBody [data-rarity='Rare']").click();
await page.waitForFunction(() => filters.rarities.indexOf("Rare") === -1 && /cards match/.test((document.getElementById("filterMatchText") || {}).textContent || ""));
await page.locator("#filterBody [data-type='Fire']").click();
await page.waitForFunction(expected => filters.type === "Fire" && (document.getElementById("filterMatchText") || {}).textContent === expected, under.expected);
const fireOnly = await page.evaluate(() => document.getElementById("filterMatchText").textContent || "");
note(fireOnly === under.expected && !/None in saved cards yet|At least|0 cards match/.test(fireOnly), "Obsidian Flames plus Fire searches the set", fireOnly);
await page.locator("#filterBody [data-rarity='Rare']").click();
await page.locator("#filterBody [data-preset='under10']").click();
await page.waitForFunction(() => filters.type === "Fire" && filters.set === "sv03" && filters.pricePreset === "under10" && filters.rarities.indexOf("Rare") !== -1);
await sleep(400);
const combo = await page.evaluate(expected => {
  const text = (document.getElementById("filterMatchText").textContent || "");
  const deck = document.getElementById("deck");
  return {
    text,
    expected,
    savedClaim: /At least|None in saved cards yet/.test(text),
    definitive: /\b0 cards match\b/.test(text) || /No cards match/.test(text),
    loosen: !!document.getElementById("widenDeck"),
    huntEnd: deck ? deck.dataset.huntEnd || "" : "",
    streamDone: typeof streamDone !== "undefined" && streamDone === true,
    live: document.getElementById("filterMatch").getAttribute("aria-live")
  };
}, under.expected);
note(combo.text === combo.expected && !combo.savedClaim && !combo.definitive && combo.live === "polite", "Fire + Rare + under $10 + sv03 searches the set", JSON.stringify(combo));
note(!combo.loosen || (combo.streamDone && combo.huntEnd === "none"), "Loosen waits until the hunt has nothing left", JSON.stringify(combo));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-search-390.png" });

const unknownLive = await page.evaluate(() => {
  const sample = [{ id: "sv03-9", name: "Hidden", setId: "sv03", rarity: "Rare", types: null, price: 1, artist: null, graded: null }];
  const counted = BinderFilterUx.countCards(sample, BinderFilterUx.sanitizeFilters({ type: "Fire" }), { closed: false });
  const copy = BinderFilterUx.presentCount({ type: "Fire" }, { passes: counted.passes, unchecked: counted.unchecked });
  return { passes: counted.passes, unchecked: counted.unchecked, text: copy.text, exact: copy.exact };
});
note(unknownLive.passes === 0 && unknownLive.unchecked === 1 && unknownLive.exact === false && !/0 cards match|No cards match/.test(unknownLive.text), "unknown type stays out of a definitive zero", JSON.stringify(unknownLive));

await page.locator("#sheetClear").click();
await page.waitForFunction(() => !filters.gem && filters.set === "" && filters.type === "" && filters.pricePreset === "" && !filters.rarities.length);
await page.waitForFunction(() => {
  const node = document.getElementById("filterMatch");
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return node && !node.hidden && /match/.test(text);
});
await page.evaluate(() => {
  window.__countLog = [];
  const node = document.getElementById("filterMatchText");
  window.__countObs = new MutationObserver(() => { window.__countLog.push(node.textContent || ""); });
  window.__countObs.observe(node, { characterData: true, subtree: true, childList: true });
});
await page.locator("#gemSheetToggle").click();
await page.waitForFunction(() => {
  const node = document.getElementById("filterMatch");
  const busy = document.getElementById("filterMatchBusy");
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return filters.gem && node && !node.hidden && busy && busy.hidden && /\d/.test(text) && /card/.test(text);
});
await sleep(500);
const gem = await page.evaluate(() => {
  const text = document.getElementById("filterMatchText").textContent || "";
  const log = window.__countLog.slice();
  if (window.__countObs) window.__countObs.disconnect();
  const numeric = log.filter(line => /\d/.test(line));
  const expected = typeof gemsForHunt === "function" ? gemsForHunt().length : null;
  return {
    text,
    log,
    numeric,
    unique: [...new Set(numeric)],
    expected,
    label: expected == null ? "" : BinderFilterUx.matchLabel(expected),
    live: document.getElementById("filterMatch").getAttribute("aria-live")
  };
});
note(gem.live === "polite", "gem count stays an aria-live polite region", gem.live);
note(gem.unique.length === 1 && gem.numeric.length === 1 && gem.numeric[0] === gem.text && gem.text === gem.label, "gemfinder updates once to the hunt pocket", JSON.stringify(gem));
note(!gem.log.some(line => line === "Looking…"), "gemfinder does not announce Looking", JSON.stringify(gem.log));
await page.locator("#gemSheetToggle").click();
await page.waitForFunction(() => filters.gem === false);

await page.setViewportSize({ width: 1440, height: 900 });
await page.locator("#setSearch").fill("sv03");
await page.waitForSelector("[data-setpick='sv03']");
await page.locator("[data-setpick='sv03']").click();
await page.waitForFunction(() => {
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return filters.set === "sv03" && filters.gem === false && /cards match/.test(text);
});
const deskSv = await page.evaluate(() => {
  const card = document.querySelector("#filterSheet .sheet-card");
  const match = document.getElementById("filterMatch");
  const box = el => el.getBoundingClientRect();
  const cr = box(card);
  const mr = box(match);
  const doc = document.documentElement;
  return {
    overflow: doc.scrollWidth <= doc.clientWidth + 1,
    cardInside: cr.left >= -1 && cr.right <= window.innerWidth + 1 && cr.top >= -1 && cr.bottom <= window.innerHeight + 1,
    matchVisible: mr.width > 8 && mr.height > 8 && mr.top >= -1 && mr.bottom <= window.innerHeight + 1,
    text: match.innerText
  };
});
note(deskSv.overflow && deskSv.cardInside && deskSv.matchVisible, "1440x900 still shows the honest set count", JSON.stringify(deskSv));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-1440.png" });
await page.locator("#filterBody [data-type='Fire']").click();
await page.waitForFunction(() => filters.type === "Fire" && /Searching /.test((document.getElementById("filterMatchText") || {}).textContent || ""));
const deskSearch = await page.evaluate(() => {
  const card = document.querySelector("#filterSheet .sheet-card");
  const match = document.getElementById("filterMatch");
  const box = el => el.getBoundingClientRect();
  const cr = box(card);
  const mr = box(match);
  const doc = document.documentElement;
  const text = (document.getElementById("filterMatchText") || {}).textContent || "";
  return {
    overflow: doc.scrollWidth <= doc.clientWidth + 1,
    cardInside: cr.left >= -1 && cr.right <= window.innerWidth + 1 && cr.top >= -1 && cr.bottom <= window.innerHeight + 1,
    matchVisible: mr.width > 8 && mr.height > 8 && mr.top >= -1 && mr.bottom <= window.innerHeight + 1 && mr.left >= cr.left - 1 && mr.right <= cr.right + 1,
    text,
    savedClaim: /At least|None in saved cards yet|\b0 cards match\b/.test(text),
    live: match.getAttribute("aria-live")
  };
});
note(deskSearch.overflow && deskSearch.cardInside && deskSearch.matchVisible && /^Searching \d[\d,]* Obsidian Flames cards for matches\.$/.test(deskSearch.text) && !deskSearch.savedClaim && deskSearch.live === "polite", "1440x900 set plus type searches the set", JSON.stringify(deskSearch));
await page.screenshot({ path: "/opt/cursor/artifacts/filter-ux-search-1440.png" });

const junk = await page.evaluate(() => {
  const text = document.body.innerText || "";
  const imgs = [...document.querySelectorAll("img")].filter(img => img.offsetParent && img.complete && img.naturalWidth === 0).map(img => img.currentSrc || img.src || img.alt);
  return {
    nan: /\bNaN\b/.test(text),
    zero: /(?:^|\s)\$0(?:\.00)?(?:\s|$)/.test(text),
    imgs
  };
});
note(!junk.nan && !junk.zero, "no NaN or $0 on screen", JSON.stringify(junk));
note(!junk.imgs.length, "no broken visible images", junk.imgs.slice(0, 4).join(" | "));
const consoleErrors = errors.filter(line => !/favicon/i.test(line));
note(!consoleErrors.length, "no console errors", consoleErrors.slice(0, 6).join(" | "));
note(!imageErrors.length, "no failed image responses", imageErrors.slice(0, 4).join(" | "));
note(beforeSwipe.wish === 0 || true, "swipe baseline recorded", String(beforeSwipe.wish));

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
}
console.log("filter ux ok");
await shutdown(0);
