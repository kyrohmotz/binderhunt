// Trade Check totals, vendor credit, cash, unpriced cards, and bh.trade.v1.
// The module reads cached catalog prices only. Run: npx -y node@22 scripts/test_trade.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/raw-price.js"));
const Trade = require(resolve(root, "js/trade.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const ui = readFileSync(resolve(root, "js/trade-ui.js"), "utf8");
const core = readFileSync(resolve(root, "js/trade.js"), "utf8");
const valueUi = readFileSync(resolve(root, "js/value-ui.js"), "utf8");
assert.match(sw, /const VERSION = "bh-37"/);
assert.match(sw, /"js\/trade\.js"/);
assert.match(sw, /"js\/trade-ui\.js"/);
assert.match(sw, /"css\/trade\.css"/);
assert.equal(html.includes("js/trade.js"), false, "trade script stays out of the first paint");
assert.match(html, /id="tradeSheet"/);
assert.match(html, /id="tradeRoot"/);
assert.match(valueUi, /Trade Check/);
assert.match(valueUi, /openTradeCheck/);
assert.match(app, /profileTradeGive/);
assert.match(app, /profileTradeGet/);
assert.match(app, /bh\.trade\.v1|BinderTrade/);
assert.doesNotMatch(core, /scrydex\.com/i);
assert.doesNotMatch(ui, /scrydex\.com/i);
assert.doesNotMatch(core, /api\.tcgdex\.net|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex|scrydex\.com\/v/i);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory(seed) {
  const data = new Map(Object.entries(seed || {}));
  let writes = 0;
  return {
    get writes() { return writes; },
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { writes += 1; data.set(key, String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

function history(variant, price) {
  return [{ d: "2026/10/01", v: variant, m: price }];
}

const cards = {
  "base1-4": {
    name: "Charizard",
    history: history("holofoil", 100).concat([{ d: "2026/10/01", v: "firstEditionHolofoil", m: 400 }]),
    graded: [
      { company: "PSA", grade: "10", market: 800, variant: "holofoil", currency: "USD" },
      { company: "PSA", grade: "9", market: 250, variant: "holofoil", currency: "USD" },
      { company: "PSA", grade: "10", market: 0, variant: "holofoil", currency: "USD" },
      { company: "PSA", grade: "8", market: NaN, variant: "holofoil", currency: "USD" }
    ]
  },
  "base1-2": { name: "Blastoise", history: history("holofoil", 50) },
  "base1-25": { name: "Pikachu", history: history("normal", 20) },
  "base1-999": { name: "Missingno", history: [{ d: "2026/10/01", v: "holofoil", m: 0 }, { d: "nope", v: "holofoil", m: NaN }] },
  "sv08-1": { name: "Exeggcute", history: history("normal", 1.5) }
};

assert.equal(Trade.KEY, "bh.trade.v1");
assert.deepEqual(Trade.PRESETS, [100, 80, 75, 70]);
assert.equal(Trade.moneyText(0), "");
assert.equal(Trade.moneyText(NaN), "");
assert.equal(Trade.moneyText(Infinity), "");
assert.equal(Trade.moneyText(0.004), "");
assert.equal(Trade.moneyText(12.5), "$12.50");
assert.equal(Trade.totalText(0), "$0.00");
assert.equal(Trade.parseCash("$12.50"), 12.5);
assert.equal(Trade.parseCash("0"), null);
assert.equal(Trade.parseCash("NaN"), null);
assert.equal(Trade.parseCash("undefined"), null);
assert.equal(Trade.cents("nope"), null);

let state = Trade.emptyState();
assert.equal(state.tradeIn, 100);
state = Trade.addCard(state, "give", "base1-4");
state = Trade.addCard(state, "give", "base1-4");
state = Trade.addCard(state, "get", "base1-2");
assert.equal(state.give[0].qty, 2);
assert.equal(state.get[0].id, "base1-2");

let report = Trade.summarize(state, cards);
assert.equal(report.give.cardsMarket, 200);
assert.equal(report.give.total, 200);
assert.equal(report.get.total, 50);
assert.equal(report.meter.kind, "over");
assert.equal(report.meter.badge, "You're overpaying");
assert.equal(report.meter.delta, -150);
assert.ok(Number.isFinite(report.meter.pct));
assert.doesNotMatch(Trade.summaryText(report), /NaN|undefined|\$0\.00/);

state = Trade.setTradeIn(state, 80);
report = Trade.summarize(state, cards);
assert.equal(report.vendor, true);
assert.equal(report.give.cardsMarket, 200);
assert.equal(report.give.credit, 160);
assert.equal(report.give.total, 160);
assert.equal(Trade.applyTradeIn(200, 75), 150);
assert.equal(Trade.applyTradeIn(200, 70), 140);
assert.equal(Trade.applyTradeIn(NaN, 80), null);
assert.equal(Trade.clampTradeIn(50), 100);
assert.match(Trade.tradeInLabel(80), /Vendor credit · 80%/);
assert.match(Trade.summaryText(report), /80% vendor credit/);

state = Trade.setCash(state, "give", "10");
state = Trade.setCash(state, "get", 5);
report = Trade.summarize(state, cards);
assert.equal(report.give.cash, 10);
assert.equal(report.give.total, 170);
assert.equal(report.get.cash, 5);
assert.equal(report.get.total, 55);

state = Trade.setPrice(state, "give", 0, "grade:PSA:10:holofoil");
report = Trade.summarize(state, cards);
assert.equal(report.give.rows[0].unit, 800);
assert.equal(report.give.rows[0].lineTotal, 1600);
assert.equal(report.give.cardsMarket, 1600);
assert.equal(report.give.credit, 1280);

state = Trade.setPrice(state, "give", 0, "print:firstEditionHolofoil");
report = Trade.summarize(state, cards);
assert.equal(report.give.rows[0].unit, 400);
assert.equal(report.give.cardsMarket, 800);

const options = Trade.priceOptions(cards["base1-4"]);
assert.ok(options.some(opt => opt.key === "raw" && opt.price === 100));
assert.ok(options.some(opt => opt.key === "print:firstEditionHolofoil" && opt.price === 400));
assert.ok(options.some(opt => opt.key === "grade:PSA:10:holofoil" && opt.price === 800));
assert.equal(options.some(opt => opt.price === 0 || !Number.isFinite(opt.price) && opt.kind !== "raw"), false);

state = Trade.emptyState();
state = Trade.addCard(state, "give", "base1-999");
state = Trade.addCard(state, "get", "base1-25");
report = Trade.summarize(state, cards);
assert.equal(report.give.rows[0].priced, false);
assert.equal(report.give.unpriced, 1);
assert.equal(report.give.total, null);
assert.equal(report.get.total, 20);
assert.equal(report.meter.kind, "partial");
assert.equal(report.meter.badge, "Need a price to compare");
assert.doesNotMatch(JSON.stringify(report), /NaN/);
assert.match(Trade.summaryText(report), /Unpriced/);
assert.doesNotMatch(Trade.summaryText(report), /NaN|\$0\.00/);

state = Trade.addCard(state, "give", "base1-4");
report = Trade.summarize(state, cards);
assert.equal(report.give.priced, 1);
assert.equal(report.give.unpriced, 1);
assert.equal(report.give.total, 100);
assert.equal(report.meter.kind, "over");

state = Trade.setQty(state, "get", 0, 5);
report = Trade.summarize(state, cards);
assert.equal(report.get.rows[0].qty, 5);
assert.equal(report.get.total, 100);
assert.equal(report.meter.kind, "fair");
assert.equal(report.meter.badge, "Fair trade");

state = Trade.swap(state);
assert.equal(state.give[0].id, "base1-25");
assert.equal(state.get.some(line => line.id === "base1-4"), true);

const hits = Trade.searchCatalog(cards, "char", { filter: "all", ownedIds: ["base1-4"], wishIds: ["base1-25"], setName: id => id === "base1" ? "Base" : id });
assert.equal(hits[0].id, "base1-4");
assert.equal(Trade.searchCatalog(cards, "base", { filter: "all" }).some(row => row.id === "sv08-1"), false);
assert.equal(Trade.searchCatalog(cards, "25", { filter: "all" })[0].id, "base1-25");
assert.deepEqual(Trade.searchCatalog(cards, "", { filter: "owned", ownedIds: ["base1-2"] }).map(row => row.id), ["base1-2"]);
assert.deepEqual(Trade.searchCatalog(cards, "", { filter: "wish", wishIds: ["base1-25"] }).map(row => row.id), ["base1-25"]);
assert.equal(Trade.searchCatalog(cards, "", { filter: "all", ownedIds: ["base1-4"], wishIds: [] }).every(row => row.id === "base1-4"), true);

const store = memory({
  "bh.owned.v1": "{\"v\":1,\"ids\":[\"base1-4\"]}",
  "binderhuntWish": "[]",
  "bh.trade.v1": "{not json"
});
assert.deepEqual(Trade.read(store), Trade.emptyState());
assert.equal(Trade.write(store, Trade.addCard(Trade.emptyState(), "give", "base1-4")), true);
assert.equal(store.getItem("bh.owned.v1"), "{\"v\":1,\"ids\":[\"base1-4\"]}");
assert.equal(store.getItem("binderhuntWish"), "[]");
const saved = JSON.parse(store.getItem(Trade.KEY));
assert.equal(saved.v, 1);
assert.equal(saved.give[0].id, "base1-4");

store.setItem(Trade.KEY, JSON.stringify({
  v: 1,
  give: [{ id: "base1-4", qty: 2, price: "raw" }, { id: "sv08-192", qty: 1, name: "Exeggcute" }, { id: "???", qty: 3 }, null],
  get: [{ id: "base1-2", qty: 0, price: "grade:nope" }],
  giveCash: "nope",
  getCash: 7.5,
  tradeIn: 12
}));
const restored = Trade.read(store);
assert.equal(restored.give.length, 2);
assert.equal(restored.give[0].qty, 2);
assert.equal(restored.give[1].id, "sv08-192");
assert.equal(restored.give[1].name, "Exeggcute");
const uncached = Trade.summarize(restored, cards);
assert.equal(uncached.give.rows[1].priced, false);
assert.equal(uncached.give.rows[1].name, "Exeggcute");
assert.doesNotMatch(JSON.stringify(uncached), /NaN/);
assert.equal(restored.get[0].qty, 1);
assert.equal(restored.get[0].price, "raw");
assert.equal(restored.giveCash, null);
assert.equal(restored.getCash, 7.5);
assert.equal(restored.tradeIn, 100);

store.setItem(Trade.KEY, JSON.stringify({ v: 2, give: [{ id: "base1-4" }] }));
assert.deepEqual(Trade.read(store), Trade.emptyState());

const blank = Trade.summarize(Trade.emptyState(), cards);
assert.equal(blank.meter.kind, "empty");
assert.equal(blank.give.total, 0);
assert.equal(blank.get.total, 0);
assert.doesNotMatch(JSON.stringify(blank), /NaN/);

const even = Trade.summarize(Trade.addCard(Trade.addCard(Trade.emptyState(), "give", "base1-2"), "get", "base1-2"), cards);
assert.equal(even.meter.kind, "fair");

const favor = Trade.summarize(Trade.addCard(Trade.addCard(Trade.emptyState(), "give", "base1-25"), "get", "base1-4"), cards);
assert.equal(favor.meter.kind, "favor");
assert.equal(favor.meter.badge, "In your favor");

const highCards = {
  "base1-4": {
    name: "Charizard",
    history: history("holofoil", 5000),
    graded: [
      { company: "PSA", grade: "10", market: 1062339.66, variant: "firstEditionShadowlessHolofoil", currency: "USD" }
    ]
  },
  "pl-garchomp": {
    name: "Garchomp LV.X",
    history: history("holofoil", 80),
    graded: [
      { company: "PSA", grade: "10", market: 538594.81, variant: "holofoil", currency: "USD" }
    ]
  },
  "subcent-4": { name: "SpeckFour", history: [{ d: "2026/10/01", v: "normal", m: 0.004 }] },
  "subcent-5": { name: "SpeckFive", history: [{ d: "2026/10/01", v: "normal", m: 0.005 }] }
};

assert.equal(Trade.cents(1062339.66), 1062339.66);
assert.equal(Trade.cents(0.004), null);
assert.equal(Trade.cents(0.005), null);
assert.equal(Trade.moneyText(1062339.66), "$1,062,339.66");
assert.equal(Trade.moneyText(1077189.62), "$1,077,189.62");

const zardOptions = Trade.priceOptions(highCards["base1-4"]);
assert.ok(zardOptions.some(opt => opt.key === "grade:PSA:10:firstEditionShadowlessHolofoil" && opt.price === 1062339.66), "high-end PSA 10 stays selectable");
let high = Trade.addCard(Trade.emptyState(), "give", "base1-4");
high = Trade.setPrice(high, "give", 0, "grade:PSA:10:firstEditionShadowlessHolofoil");
let highReport = Trade.summarize(high, highCards);
assert.equal(highReport.give.rows[0].priced, true);
assert.equal(highReport.give.rows[0].unit, 1062339.66);
assert.equal(highReport.give.rows[0].lineTotal, 1062339.66);
assert.equal(highReport.give.total, 1062339.66);
assert.match(Trade.moneyText(highReport.give.total), /^\$1,062,339\.66$/);
assert.doesNotMatch(Trade.summaryText(highReport), /Unpriced|NaN/);

let garchomp = Trade.addCard(Trade.emptyState(), "give", "pl-garchomp");
garchomp = Trade.setPrice(garchomp, "give", 0, "grade:PSA:10:holofoil");
garchomp = Trade.setQty(garchomp, "give", 0, 2);
garchomp = Trade.setTradeIn(garchomp, 80);
const garchompReport = Trade.summarize(garchomp, highCards);
assert.equal(garchompReport.give.rows[0].priced, true);
assert.equal(garchompReport.give.rows[0].unit, 538594.81);
assert.equal(garchompReport.give.rows[0].qty, 2);
assert.equal(garchompReport.give.rows[0].lineTotal, 1077189.62);
assert.equal(garchompReport.give.cardsMarket, 1077189.62);
assert.equal(garchompReport.give.credit, 861751.70);
assert.equal(garchompReport.give.total, 861751.70);
assert.doesNotMatch(JSON.stringify(garchompReport), /NaN/);
const garchompText = Trade.summaryText(garchompReport);
assert.match(garchompText, /\$1,077,189\.62/);
assert.match(garchompText, /80% vendor credit/);
assert.doesNotMatch(garchompText, /Unpriced|NaN/);

["subcent-4", "subcent-5"].forEach(id => {
  const tiny = Trade.summarize(Trade.addCard(Trade.emptyState(), "get", id), highCards);
  assert.equal(tiny.get.rows[0].priced, false, id + " stays unpriced");
  assert.equal(tiny.get.rows[0].unit, null);
  assert.equal(tiny.get.total, null);
  assert.match(Trade.summaryText(tiny), /Unpriced/);
  assert.doesNotMatch(JSON.stringify(tiny), /NaN/);
});

const manyGrades = [];
for (let grade = 10; grade >= 1; grade--) {
  manyGrades.push({ company: "PSA", grade: String(grade), market: 1000 + grade, variant: "unlimitedHolofoil", currency: "USD" });
  manyGrades.push({ company: "PSA", grade: String(grade), market: 2000 + grade, variant: "unlimitedShadowlessHolofoil", currency: "USD" });
}
manyGrades.push({ company: "PSA", grade: "10", market: 1062339.66, variant: "firstEditionShadowlessHolofoil", currency: "USD" });
assert.ok(manyGrades.length > 12);
const multiCards = {
  "base1-4": {
    name: "Charizard",
    history: history("unlimitedHolofoil", 1019.67),
    graded: manyGrades
  }
};
const multiOptions = Trade.priceOptions(multiCards["base1-4"]);
assert.ok(multiOptions.filter(opt => opt.kind === "grade").length > 12, "every valid graded row stays selectable");
assert.ok(multiOptions.some(opt => opt.key === "grade:PSA:10:firstEditionShadowlessHolofoil" && opt.price === 1062339.66));
assert.ok(multiOptions.some(opt => opt.key === "grade:PSA:10:unlimitedHolofoil"));
assert.ok(multiOptions.some(opt => opt.key === "grade:PSA:10:unlimitedShadowlessHolofoil"));

const catalog = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const liveZard = catalog.cards["base1-4"];
const liveRow = (liveZard.graded || []).find(row => row.company === "PSA" && String(row.grade) === "10" && row.variant === "firstEditionShadowlessHolofoil");
assert.ok(liveRow, "catalog Charizard has PSA 10 1st Edition Shadowless");
assert.equal(Math.round(liveRow.market * 100) / 100, 1062339.66);
const liveOptions = Trade.priceOptions(liveZard);
assert.ok(liveOptions.filter(opt => opt.kind === "grade").length > 12);
assert.ok(liveOptions.some(opt => opt.key === "grade:PSA:10:firstEditionShadowlessHolofoil" && opt.price === 1062339.66), "live Charizard PSA 10 1st Edition Shadowless stays selectable");
let liveState = Trade.addCard(Trade.emptyState(), "give", "base1-4");
liveState = Trade.setPrice(liveState, "give", 0, "grade:PSA:10:firstEditionShadowlessHolofoil");
const liveReport = Trade.summarize(liveState, { "base1-4": liveZard });
assert.equal(liveReport.give.rows[0].price, "grade:PSA:10:firstEditionShadowlessHolofoil");
assert.equal(liveReport.give.rows[0].unit, 1062339.66);
assert.equal(liveReport.give.rows[0].priced, true);
assert.notEqual(liveReport.give.rows[0].unit, 1019.67);
const liveStore = memory();
assert.equal(Trade.write(liveStore, liveState), true);
const reloaded = Trade.read(liveStore);
assert.equal(reloaded.give[0].price, "grade:PSA:10:firstEditionShadowlessHolofoil");
const reloadedReport = Trade.summarize(reloaded, { "base1-4": liveZard });
assert.equal(reloadedReport.give.rows[0].price, "grade:PSA:10:firstEditionShadowlessHolofoil");
assert.equal(reloadedReport.give.rows[0].unit, 1062339.66);
assert.equal(reloadedReport.give.total, 1062339.66);
assert.doesNotMatch(Trade.summaryText(reloadedReport), /Unpriced|NaN|\$1,019\.67/);

console.log("trade checks passed");
