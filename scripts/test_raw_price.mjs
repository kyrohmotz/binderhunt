// Headline raw price skips jumbo, metal, stamp, and signed rows when a
// standard printing exists. Prices are read from data/scrydex.json so a
// daily sync can change the dollars without breaking the rule.
// Run: npx -y node@22 scripts/test_raw_price.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Raw = require(resolve(root, "js/raw-price.js"));
const Market = require(resolve(root, "js/set-market.js"));
const Browse = require(resolve(root, "js/browse.js"));
const Value = require(resolve(root, "js/value.js"));
const Movers = require(resolve(root, "js/movers.js"));
const Budget = require(resolve(root, "js/budget.js"));
const Targets = require(resolve(root, "js/targets.js"));
const Daily = require(resolve(root, "js/daily-core.js"));
const Watch = require(resolve(root, "js/price-watch.js"));
const History = require(resolve(root, "js/price-history.js"));
const cards = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8")).cards;
const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");

assert.match(sw, /const VERSION = "bh-39"/);
assert.match(sw, /"js\/raw-price\.js"/);
assert.match(html, /js\/raw-price\.js/);
assert.doesNotMatch(readFileSync(resolve(root, "js/raw-price.js"), "utf8"), /api\.scrydex\.com|tcgdex\.net/);

assert.equal(Raw.isStandardPrinting("holofoil"), true);
assert.equal(Raw.isStandardPrinting("reverseHolofoil"), true);
assert.equal(Raw.isStandardPrinting("normal"), true);
assert.equal(Raw.isStandardPrinting("firstEditionShadowlessHolofoil"), true);
assert.equal(Raw.isStandardPrinting("unlimitedHolofoil"), true);
assert.equal(Raw.isStandardPrinting("firstEdition"), true);
assert.equal(Raw.isStandardPrinting("unlimited"), true);
assert.equal(Raw.isStandardPrinting("unlimitedShadowlessHolofoil"), true);
assert.equal(Raw.isStandardPrinting("firstEditionUnlimitedHolofoil"), true);
assert.equal(Raw.isStandardPrinting("crackedIceHolofoil"), true);
assert.equal(Raw.isStandardPrinting("cosmosHolofoil"), true);
assert.equal(Raw.isStandardPrinting("nonEReader"), true);
assert.equal(Raw.isStandardPrinting("jumbo"), false);
assert.equal(Raw.isStandardPrinting("metal"), false);
assert.equal(Raw.isStandardPrinting("playPokemonStampHolofoil"), false);
assert.equal(Raw.isStandardPrinting("leagueStamp"), false);
assert.equal(Raw.isStandardPrinting("jasonKlaczynski"), false);
assert.equal(Raw.isStandardPrinting("prereleaseStamp"), false);
assert.equal(Raw.variantTag("jumbo"), "Jumbo");
assert.equal(Raw.variantTag("metal"), "Metal");
assert.equal(Raw.variantTag("holofoil"), "");

function cheapestStandard(rec) {
  const rows = Raw.variantLatest(rec).filter(row => Raw.isStandardPrinting(row.variant));
  rows.sort((a, b) => a.price - b.price || b.points - a.points || a.variant.localeCompare(b.variant));
  return rows[0] || null;
}

function assertSamePrice(id) {
  const rec = cards[id];
  const quote = Raw.headline(rec);
  assert.equal(Market.latestRaw(rec), quote.price, id + " set market");
  assert.equal(Browse.latestPrice(rec), quote.price, id + " browse");
  const series = Value.seriesFor(rec);
  assert.equal(series.variant, quote.variant, id + " collection variant");
  assert.equal(series.latest.value, quote.price, id + " collection price");
  const mover = Movers.seriesFor(rec);
  assert.equal(mover.variant, quote.variant, id + " movers");
  assert.equal(mover.latest.value, quote.price, id + " movers price");
  const budget = Budget.quoteRecord(rec);
  assert.equal(budget.variant, quote.variant, id + " budget");
  assert.equal(budget.market, quote.price, id + " budget price");
  const target = Targets.quoteRecord(rec);
  assert.equal(target.variant, quote.variant, id + " deals");
  assert.equal(target.latest, quote.price, id + " deals price");
  return quote;
}

const charizard = cards["base1-4"];
const zardRows = Raw.variantLatest(charizard);
const zardMetal = zardRows.find(row => row.variant === "metal");
const zardJumbo = zardRows.find(row => row.variant === "jumbo");
const zardUnlimited = zardRows.find(row => row.variant === "unlimitedHolofoil");
const zardShadow = zardRows.find(row => row.variant === "firstEditionShadowlessHolofoil");
const zard = assertSamePrice("base1-4");
assert.ok(zardMetal && zardJumbo && zardUnlimited && zardShadow, "base1-4 still has metal, jumbo, unlimited, and 1st edition shadowless rows");
assert.equal(zard.variant, "unlimitedHolofoil");
assert.equal(zard.price, zardUnlimited.price);
assert.ok(zardShadow.price <= zardUnlimited.price, "the cheap 1st edition shadowless row stays below unlimited");
assert.notEqual(zard.variant, cheapestStandard(charizard).variant);
assert.notEqual(zard.price, zardShadow.price);
assert.notEqual(zard.variant, "metal");
assert.notEqual(zard.variant, "jumbo");
assert.equal(zard.oddball, false);
assert.equal(zard.tag, "");
assert.ok(Raw.isStandardPrinting(zard.variant));
assert.notEqual(zard.price, zardMetal.price);

const kabutops = cards["ecard3-150"];
const kabRows = Raw.variantLatest(kabutops);
const kabHolo = kabRows.find(row => row.variant === "holofoil");
const kabJumbo = kabRows.find(row => row.variant === "jumbo");
const kab = assertSamePrice("ecard3-150");
assert.ok(kabHolo && kabJumbo, "skyridge kabutops has holofoil and jumbo");
assert.equal(kab.variant, "holofoil");
assert.equal(kab.price, kabHolo.price);
assert.equal(kab.price, cheapestStandard(kabutops).price);
assert.notEqual(kab.variant, "jumbo");
assert.notEqual(kab.price, kabJumbo.price);

const crobat = cards["ecard3-147"];
const crobatRows = Raw.variantLatest(crobat);
const crobatJumbo = crobatRows.find(row => row.variant === "jumbo");
const bat = assertSamePrice("ecard3-147");
assert.equal(crobatRows.length, 1);
assert.ok(crobatJumbo);
assert.equal(bat.variant, "jumbo");
assert.equal(bat.price, crobatJumbo.price);
assert.equal(bat.oddball, true);
assert.equal(bat.tag, "Jumbo");

const mixed = Raw.headline({
  graded: [{ variant: "holofoil", market: 900 }],
  history: [
    { d: "2026/10/01", v: "jumbo", m: 1 },
    { d: "2026/10/02", v: "metal", m: 2 },
    { d: "2026/10/03", v: "holofoil", m: 10 }
  ]
});
assert.equal(mixed.variant, "holofoil");
assert.equal(mixed.price, 10);
assert.equal(mixed.tag, "");
assert.equal(Raw.headline({ graded: [{ market: 99 }], history: [{ d: "2026/10/01", v: "a", m: 0 }] }), null);
assert.equal(Raw.headline({ history: [{ d: "2026/10/01", v: "jumbo", m: 4 }, { d: "2026/10/02", v: "metal", m: 9 }] }).variant, "jumbo");
assert.equal(Raw.headline({ history: [{ d: "2026/10/01", v: "jumbo", m: 4 }, { d: "2026/10/02", v: "metal", m: 9 }] }).price, 4);

const guarded = Raw.headline({
  history: [
    { d: "2026/12/01", v: "unlimitedHolofoil", m: 100 },
    { d: "2026/12/01", v: "firstEditionShadowlessHolofoil", m: 40 },
    { d: "2026/12/01", v: "firstEditionHolofoil", m: 100 },
    { d: "2026/12/01", v: "reverseHolofoil", m: 10 },
    { d: "2026/12/01", v: "jumbo", m: 40 }
  ]
});
assert.equal(guarded.variant, "unlimitedHolofoil");
assert.equal(guarded.price, 100);
assert.equal(guarded.tag, "");
assert.equal(Raw.headlineBeats(
  { variant: "firstEditionHolofoil", latest: 80, points: 9 },
  { variant: "holofoil", latest: 80, points: 1 }
), false);
assert.equal(Raw.headlineBeats(
  { variant: "holofoil", latest: 80, points: 1 },
  { variant: "firstEditionHolofoil", latest: 80, points: 9 }
), true);
assert.equal(Raw.headlineBeats(
  { variant: "unlimitedShadowlessHolofoil", latest: 1.29, points: 4 },
  { variant: "unlimitedHolofoil", latest: 31.13, points: 1 }
), false);
assert.equal(Raw.headline({ history: [{ d: "2026/12/01", v: "reverseHolofoil", m: 10 }, { d: "2026/12/01", v: "holofoil", m: 40 }] }).variant, "holofoil");
assert.equal(Raw.headline({ history: [{ d: "2026/12/01", v: "firstEditionHolofoil", m: 90 }] }).variant, "firstEditionHolofoil");
assert.equal(Raw.headline({ history: [{ d: "2026/12/01", v: "reverseHolofoil", m: 12 }] }).variant, "reverseHolofoil");

const quote = Daily.profileUsd([
  { key: "metal", label: "Metal", market: 20 },
  { key: "holofoil", label: "Holofoil", market: 40 },
  { key: "jumbo", label: "Jumbo", market: 5 }
]);
assert.equal(quote.variant, "holofoil");
assert.equal(quote.price, 40);
assert.equal(quote.alts, 3);
assert.equal(Daily.profileUsd([{ key: "jumbo", label: "Jumbo", market: 12 }]).variant, "jumbo");
const guardedDaily = Daily.profileUsd([
  { key: "firstEditionShadowlessHolofoil", label: "1st Edition Shadowless Holofoil", market: 350 },
  { key: "unlimitedHolofoil", label: "Unlimited Holofoil", market: 991.32 },
  { key: "jumbo", label: "Jumbo", market: 350 }
]);
assert.equal(guardedDaily.variant, "unlimitedHolofoil");
assert.equal(guardedDaily.price, 991.32);
assert.equal(Daily.profileUsd([
  { key: "holofoil", label: "Holofoil", market: 80 },
  { key: "firstEditionHolofoil", label: "1st Edition Holofoil", market: 80 }
]).variant, "holofoil");
assert.equal(Daily.profileUsd([
  { key: "reverseHolofoil", label: "Reverse Holofoil", market: 10 },
  { key: "holofoil", label: "Holofoil", market: 40 }
]).variant, "holofoil");

const py = spawnSync("python3", ["-c", `
import importlib.util
spec = importlib.util.spec_from_file_location("build_daily", "scripts/build_daily.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
assert mod.is_standard_printing("firstEditionShadowlessHolofoil")
assert not mod.is_standard_printing("jumbo")
assert not mod.is_standard_printing("playPokemonStampHolofoil")
assert not mod.is_standard_printing("jasonKlaczynski")
price, key, alts = mod.choose_price({"pricing": {"tcgplayer": {
    "metal": {"marketPrice": 10},
    "holofoil": {"marketPrice": 40},
    "jumbo": {"marketPrice": 5}
}}})
assert (price, key, alts) == (40, "holofoil", 3)
only, only_key, only_alts = mod.choose_price({"pricing": {"tcgplayer": {"jumbo": {"marketPrice": 12}}}})
assert (only, only_key, only_alts) == (12, "jumbo", 1)
guarded_price, guarded_key, guarded_alts = mod.choose_price({"pricing": {"tcgplayer": {
    "firstEditionShadowlessHolofoil": {"marketPrice": 350},
    "unlimitedHolofoil": {"marketPrice": 991.32},
    "jumbo": {"marketPrice": 350}
}}})
assert (guarded_price, guarded_key, guarded_alts) == (991.32, "unlimitedHolofoil", 3)
equal_price, equal_key, equal_alts = mod.choose_price({"pricing": {"tcgplayer": {
    "holofoil": {"marketPrice": 80},
    "firstEditionHolofoil": {"marketPrice": 80}
}}})
assert (equal_price, equal_key, equal_alts) == (80, "holofoil", 2)
reverse_price, reverse_key, _reverse_alts = mod.choose_price({"pricing": {"tcgplayer": {
    "reverseHolofoil": {"marketPrice": 10},
    "holofoil": {"marketPrice": 40}
}}})
assert (reverse_price, reverse_key) == (40, "holofoil")
only_premium, only_premium_key, _only_alts = mod.choose_price({"pricing": {"tcgplayer": {
    "firstEditionHolofoil": {"marketPrice": 90}
}}})
assert (only_premium, only_premium_key) == (90, "firstEditionHolofoil")
print("py ok")
`], { cwd: root, encoding: "utf8" });
assert.equal(py.status, 0, py.stdout + py.stderr);

function money(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

console.log("headline prices");
console.log("base1-4", zard.variant, money(zard.price), "metal", money(zardMetal.price), "jumbo", money(zardJumbo.price));
console.log("ecard3-150", kab.variant, money(kab.price), "jumbo", money(kabJumbo.price));
console.log("ecard3-147", bat.variant, money(bat.price), bat.tag);

const notables = ["base1-2", "dp3-131", "ex10-105", "base5-8", "swsh7-215"];
notables.forEach(id => {
  const rec = cards[id];
  if (!rec) return;
  const rows = Raw.variantLatest(rec);
  rows.sort((a, b) => a.price - b.price || a.variant.localeCompare(b.variant));
  const quoteRow = Raw.headline(rec);
  const old = rows[0];
  console.log(id, rec.name, "was", old.variant, money(old.price), "now", quoteRow.variant, money(quoteRow.price), quoteRow.tag || "");
});

function memoryStore() {
  const bag = {};
  return {
    bag,
    getItem(key) { return Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : null; },
    setItem(key, value) { bag[key] = String(value); }
  };
}

const vintageOld = {
  "base1-4": 290.27,
  "base5-8": 39.27,
  "ecard3-150": 180,
  "gym1-9": 20.32,
  "pop7-2": 4.69
};
assert.equal(Math.round(Object.values(vintageOld).reduce((sum, price) => sum + price, 0) * 100) / 100, 534.55);
const vintageIds = Object.keys(vintageOld);
const vintage = Value.build({ cards, ownedIds: vintageIds, wishIds: [] });
assert.notEqual(vintage.owned.total, 534.55);
const valueStore = memoryStore();
valueStore.setItem(Value.KEY, JSON.stringify({
  v: 1,
  at: Date.now() - 86400000,
  ownedTotal: 534.55,
  wishTotal: null,
  ownedKey: vintage.owned.key,
  wishKey: ""
}));
const oldVisit = Value.visitDelta(Value.readSnapshot(valueStore), vintage);
const oldLine = Value.visitLine(oldVisit, "owned");
assert.equal(oldVisit.kind, "reset");
assert.match(oldLine, /Prices now use the standard printing/);
assert.doesNotMatch(oldLine, /Up \$|Down \$|since your last visit/);
assert.equal(Value.writeSnapshot(valueStore, vintage, Date.now()), true);
const markedValue = JSON.parse(valueStore.getItem(Value.KEY));
assert.equal(markedValue.rule, "std2");
assert.equal(markedValue.ownedTotal, vintage.owned.total);
assert.match(Value.visitLine(Value.visitDelta(Value.readSnapshot(valueStore), vintage), "owned"), /Unchanged since your last visit/);
const staleRule = Value.visitDelta({
  v: 1,
  rule: "std1",
  at: 10,
  ownedTotal: Math.round((vintage.owned.total - 10) * 100) / 100,
  wishTotal: null,
  ownedKey: vintage.owned.key,
  wishKey: ""
}, vintage);
assert.equal(staleRule.kind, "reset");
const staleLine = Value.visitLine(staleRule, "owned");
assert.match(staleLine, /Prices now use the standard printing/);
assert.doesNotMatch(staleLine, /Up \$|Down \$|since your last visit/);
const bumped = Value.visitDelta({
  v: 1,
  rule: "std2",
  at: 10,
  ownedTotal: Math.round((vintage.owned.total - 10) * 100) / 100,
  wishTotal: null,
  ownedKey: vintage.owned.key,
  wishKey: ""
}, vintage);
assert.match(Value.visitLine(bumped, "owned"), /Up \$10\.00 since your last visit/);

const historyFile = JSON.parse(readFileSync(resolve(root, "data/price-history.json"), "utf8")).cards;
function seriesPoints(id) {
  const quote = Raw.headline(cards[id]);
  const packed = historyFile[id] && historyFile[id][quote.variant];
  assert.ok(Array.isArray(packed), id + " " + quote.variant);
  const points = History.unpack(packed);
  assert.ok(points.length >= 2, id);
  return points;
}
const watchStore = memoryStore();
const savedWatches = { "base1-4": 290.27, "dp3-131": 28.39, "ex10-105": 137.32 };
const watchAt = Date.UTC(2026, 8, 1);
watchStore.setItem(Watch.KEY, JSON.stringify({
  v: 1,
  cards: Object.fromEntries(Object.entries(savedWatches).map(([id, price]) => [id, { at: watchAt, price }]))
}));
Object.entries(savedWatches).forEach(([id, oldPrice]) => {
  const points = seriesPoints(id);
  const fake = Watch.move({ points, savedPrice: oldPrice, savedAt: watchAt });
  assert.ok(fake && fake.pct >= 3, id + " old price would have looked like a move");
  const anchored = Watch.anchor(watchStore, id, points);
  const latest = points[points.length - 1].value;
  assert.equal(anchored.rule, "std2");
  assert.equal(anchored.price, Math.round(latest * 100) / 100);
  assert.notEqual(anchored.price, oldPrice);
  const after = Watch.move({ points, savedPrice: anchored.price, savedAt: anchored.at });
  assert.equal(after, null, id + " re-anchored watch stays quiet");
  const again = Watch.anchor(watchStore, id, points);
  assert.equal(again.price, anchored.price);
});
const storedWatches = JSON.parse(watchStore.getItem(Watch.KEY));
assert.equal(storedWatches.rule, "std2");
Object.keys(savedWatches).forEach(id => assert.equal(storedWatches.cards[id].rule, "std2"));

const dropPoints = [
  { t: Date.UTC(2026, 8, 1), value: 100 },
  { t: Date.UTC(2026, 9, 15), value: 100 },
  { t: Date.UTC(2026, 10, 1), value: 80 }
];
const dropStore = memoryStore();
dropStore.setItem(Watch.KEY, JSON.stringify({ v: 1, cards: { "drop-1": { at: Date.UTC(2026, 8, 2), price: 100 } } }));
const kept = Watch.anchor(dropStore, "drop-1", dropPoints);
assert.equal(kept.price, 100);
assert.equal(kept.rule, "std2");
const genuine = Watch.move({ points: dropPoints, savedPrice: kept.price, savedAt: kept.at });
assert.equal(genuine.dir, "down");
assert.ok(genuine.pct >= 3);
const markedDrop = Watch.anchor(dropStore, "drop-1", dropPoints);
assert.equal(markedDrop.price, 100);
const still = Watch.move({ points: dropPoints, savedPrice: markedDrop.price, savedAt: markedDrop.at });
assert.equal(still.dir, "down");
assert.ok(still.pct >= 3);

const flatPoints = [
  { t: Date.UTC(2026, 8, 1), value: 100 },
  { t: Date.UTC(2026, 9, 1), value: 100, bridge: "flat" },
  { t: Date.UTC(2026, 10, 1), value: 90, bridge: "gap" }
];
const flatStore = memoryStore();
flatStore.setItem(Watch.KEY, JSON.stringify({ v: 1, cards: { "flat-1": { at: Date.UTC(2026, 8, 15), price: 100 } } }));
const held = Watch.anchor(flatStore, "flat-1", flatPoints);
assert.equal(held.price, 100, "a flat day on this printing keeps the saved price");
const heldMove = Watch.move({ points: flatPoints, savedPrice: held.price, savedAt: held.at });
assert.equal(heldMove && heldMove.dir, "down");

const farPoints = [
  { t: Date.UTC(2026, 5, 1), value: 100 },
  { t: Date.UTC(2026, 10, 1), value: 80 }
];
const farStore = memoryStore();
farStore.setItem(Watch.KEY, JSON.stringify({ v: 1, cards: { "far-1": { at: Date.UTC(2026, 8, 2), price: 100, note: "stamp" } } }));
const far = Watch.anchor(farStore, "far-1", farPoints);
assert.equal(far.price, 80, "a matching dollar amount on a different day is not this printing");
assert.equal(far.rule, "std2");
assert.equal(Watch.move({ points: farPoints, savedPrice: far.price, savedAt: far.at }), null);
assert.equal(JSON.parse(farStore.getItem(Watch.KEY)).cards["far-1"].note, "stamp");

const keepStore = memoryStore();
keepStore.setItem(Watch.KEY, JSON.stringify({
  v: 1,
  note: "snapshot",
  cards: {
    "base1-4": { at: watchAt, price: 290.27, note: "grail", target: 200 },
    "dp3-131": { at: watchAt, price: 28.39, rule: "std1", note: "keep" },
    "gone-1": { at: watchAt, price: 12.5, note: "still here" },
    partial: { price: 3, note: "no day" }
  }
}));
const migrated = Watch.anchor(keepStore, "base1-4", seriesPoints("base1-4"));
assert.equal(migrated.rule, "std2");
assert.notEqual(migrated.price, 290.27);
const keptRaw = JSON.parse(keepStore.getItem(Watch.KEY));
assert.equal(keptRaw.note, "snapshot");
assert.equal(keptRaw.cards["base1-4"].note, "grail");
assert.equal(keptRaw.cards["base1-4"].target, 200);
assert.equal(keptRaw.cards["dp3-131"].note, "keep");
assert.equal(keptRaw.cards["dp3-131"].price, 28.39);
assert.equal(keptRaw.cards["gone-1"].note, "still here");
assert.equal(keptRaw.cards["gone-1"].price, 12.5);
assert.equal(keptRaw.cards.partial.note, "no day", "a partial entry is not deleted");
const keepBefore = keepStore.getItem(Watch.KEY);
assert.equal(Watch.anchor(keepStore, "base1-4", []).price, migrated.price);
assert.equal(keepStore.getItem(Watch.KEY), keepBefore, "a missing series does not rewrite a marked entry");

const quietStore = memoryStore();
quietStore.setItem(Watch.KEY, JSON.stringify({ v: 1, cards: { "base1-4": { at: watchAt, price: 290.27, note: "grail" }, "other-1": { at: watchAt, price: 10, target: 8 } } }));
const quietBefore = quietStore.getItem(Watch.KEY);
const quiet = Watch.anchor(quietStore, "base1-4", []);
assert.equal(quiet.price, 290.27);
assert.equal(quiet.rule, undefined);
assert.equal(quietStore.getItem(Watch.KEY), quietBefore, "no series does not stamp or wipe");
assert.equal(Watch.anchor(quietStore, "base1-4", []).price, 290.27);
assert.equal(quietStore.getItem(Watch.KEY), quietBefore, "an empty series does not write on the next visit");
assert.equal(Watch.remember(quietStore, "sv01-1", { at: Date.now(), price: 5 }), true);
const afterRemember = JSON.parse(quietStore.getItem(Watch.KEY));
assert.equal(afterRemember.cards["base1-4"].note, "grail");
assert.equal(afterRemember.cards["base1-4"].price, 290.27);
assert.equal(afterRemember.cards["other-1"].target, 8);
assert.equal(afterRemember.cards["sv01-1"].rule, "std2");
console.log("snapshot repair ok", vintage.owned.total);

const PORT = 8893;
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
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  const iso = bag.year + "-" + bag.month + "-" + bag.day;
  localStorage.setItem("bh.onboard.v1", JSON.stringify({ done:true, skipped:true }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({ set:"", rarities:[], era:"", type:"", names:[], artist:"", min:null, max:null, pricePreset:"", graded:false, gem:false }));
  localStorage.setItem("bh.settings.v1", JSON.stringify({ sound:false, haptics:false, reduce:"on", currency:"USD" }));
  localStorage.setItem("bh.owned.v1", JSON.stringify({ v:1, ids:[], sets:{}, celebrated:[], seeded:true }));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.pwa.v1", JSON.stringify({ swipes:0, dismissed:true }));
  localStorage.setItem("binderhuntWish", JSON.stringify([]));
  localStorage.setItem("bh.binders.v1", JSON.stringify({ discoveryId:"", binders:[] }));
})();`;

await waitServer();
mkdirSync("/opt/cursor/artifacts", { recursive: true });
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});

const shots = [
  { id: "base1-4", file: "profile_charizard_390x844.png", width: 390, height: 844, tag: "" },
  { id: "base1-4", file: "profile_charizard_1440x900.png", width: 1440, height: 900, tag: "" },
  { id: "ecard3-147", file: "profile_crobat_390x844.png", width: 390, height: 844, tag: "Jumbo" },
  { id: "ecard3-147", file: "profile_crobat_1440x900.png", width: 1440, height: 900, tag: "Jumbo" }
];

try {
  {
    const probe = await browser.newPage();
    await probe.addInitScript(boot);
    await probe.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
    await probe.waitForFunction(() => typeof scrydex !== "undefined" && scrydex && scrydex.ready && window.BinderRawPrice && typeof usdOf === "function", null, { timeout: 120000 });
    const catalog = await probe.evaluate(() => {
      function check(id, variants) {
        variantChoice.delete(id);
        const quote = BinderRawPrice.headline(scrydex.cards[id]);
        const card = { id, name: scrydex.cards[id].name, variants };
        const variant = headlineVariant(card);
        return {
          id,
          usd: usdOf(card),
          key: variant && variant.key,
          market: variant && variant.market,
          tag: variant && variant.tag || "",
          quote: quote.price,
          qv: quote.variant,
          qtag: quote.tag || ""
        };
      }
      return [
        check("base1-4", [{ key: "holofoil", label: "Holofoil", market: 991.32 }]),
        check("ecard3-150", [{ key: "reverse-holofoil", label: "Reverse Holofoil", market: 590.48 }]),
        check("ecard3-147", [{ key: "holofoil", label: "Holofoil", market: 239.99 }, { key: "reverse-holofoil", label: "Reverse Holofoil", market: 416.25 }])
      ];
    });
    catalog.forEach(row => {
      assert.equal(row.usd, row.quote, row.id + " usd ignores a different catalog row");
      assert.equal(row.market, row.quote, row.id + " headline market");
      assert.equal(row.key, row.qv, row.id + " headline printing");
      assert.equal(row.tag, row.qtag, row.id + " tag");
    });
    await probe.close();
  }
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", err => errors.push(String(err)));
    page.on("console", msg => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (/Failed to load resource|net::ERR|favicon|logo\.webp|symbol\.webp/i.test(text)) return;
      errors.push(text);
    });
    await page.addInitScript(boot);
    await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof openProfile === "function" && typeof scrydex !== "undefined", null, { timeout: 20000 });
    await page.waitForFunction(() => scrydex && scrydex.ready && window.BinderRawPrice, null, { timeout: 120000 });
    const view = await page.evaluate(id => {
      variantChoice.delete(id);
      const rec = scrydex.cards[id];
      const quote = BinderRawPrice.headline(rec);
      const setId = id.slice(0, id.lastIndexOf("-"));
      const catalog = id === "ecard3-147"
        ? [{ key: "holofoil", label: "Holofoil", market: 239.99 }, { key: "reverse-holofoil", label: "Reverse Holofoil", market: 416.25 }]
        : [];
      openProfile({
        id: id,
        name: rec.name,
        set: setId === "base1" ? "Base Set" : "Skyridge",
        setId: setId,
        number: id.slice(setId.length + 1),
        variants: catalog,
        rarity: "Rare Holo"
      });
      const price = (document.querySelector(".market-price") || {}).textContent || "";
      const tag = (document.querySelector(".variant-tag") || {}).textContent || "";
      const name = (document.querySelector(".pname") || {}).textContent || "";
      const fine = (document.querySelector(".market .fine") || {}).textContent || "";
      const box = document.querySelector(".variant-tag");
      const rect = box ? box.getBoundingClientRect() : null;
      return {
        quote: quote,
        price: price,
        tag: tag,
        name: name,
        fine: fine,
        rect: rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null,
        vw: innerWidth,
        vh: innerHeight
      };
    }, shot.id);
    const expected = money(view.quote.price);
    assert.equal(view.price, expected, shot.file + " price " + view.price);
    assert.equal(view.tag, shot.tag, shot.file + " tag");
    assert.equal(view.name, cards[shot.id].name);
    if (shot.tag) {
      assert.match(view.fine, /Jumbo/);
      assert.ok(view.rect && view.rect.width > 20 && view.rect.height >= 16, shot.file + " tag box");
      assert.ok(view.rect.left >= 0 && view.rect.right <= view.vw + 1 && view.rect.top >= 0 && view.rect.bottom <= view.vh, shot.file + " tag on screen " + JSON.stringify(view.rect));
    } else {
      assert.equal(view.rect, null);
      assert.equal(view.quote.variant, "unlimitedHolofoil");
      assert.doesNotMatch(view.price, /290\.27/);
      assert.doesNotMatch(view.price, /\$350\.00/);
    }
    assert.deepEqual(errors, [], shot.file + " console " + errors.join(" | "));
    await page.waitForFunction(() => {
      const img = document.querySelector("#profileThumb img");
      const pending = /Checking saved prices/.test((document.querySelector("#profile") || {}).innerText || "");
      return !!(img && img.complete && img.naturalWidth > 40) && !pending;
    }, null, { timeout: 20000 }).catch(() => {});
    await page.screenshot({ path: "/opt/cursor/artifacts/" + shot.file });
    await page.close();
  }
  console.log("profile screenshots ok");
  await shutdown(0);
} catch (err) {
  console.error(err);
  await shutdown(1);
}
