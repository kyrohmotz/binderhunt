// Second Look pile: persist passed cards, cap, dedupe, undo/save removal,
// and delta math that stays blank when a price is missing.
// Run: npx -y node@22 scripts/test_second_look.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Look = require(resolve(root, "js/second-look.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/second-look.js"), "utf8");
const ui = readFileSync(resolve(root, "js/second-look-ui.js"), "utf8");

assert.match(sw, /const VERSION = "bh-51"/);
assert.match(sw, /"js\/second-look\.js"/);
assert.match(sw, /"js\/second-look-ui\.js"/);
assert.match(sw, /"css\/second-look\.css"/);
assert.equal(html.includes("js/second-look.js"), false, "second look stays off the first paint");
assert.equal(html.includes("js/second-look-ui.js"), false, "second look ui stays off the first paint");
assert.equal(html.includes("css/second-look.css"), false, "second look css stays off the first paint");
assert.match(app, /js\/second-look\.js/);
assert.match(app, /js\/second-look-ui\.js/);
assert.match(app, /css\/second-look\.css/);
assert.match(app, /id="openSecondLook"/);
assert.match(app, /bh\.passed\.v1|BinderSecondLook/);
assert.match(app, /function notePassed\(/);
assert.match(app, /function forgetPassed\(/);
assert.match(app, /notePassed\(card\)/);
assert.match(app, /if \(last\.dir < 0\) forgetPassed/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|tcgdex\.net/);
assert.equal(Look.KEY, "bh.passed.v1");
assert.equal(Look.CAP, 150);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory() {
  const bag = new Map();
  return {
    getItem(key) { return bag.has(key) ? bag.get(key) : null; },
    setItem(key, value) { bag.set(String(key), String(value)); },
    removeItem(key) { bag.delete(key); }
  };
}

function card(id, extra) {
  return Object.assign({
    id,
    name: extra && extra.name || id,
    set: extra && extra.set || "Base",
    img: "https://assets.tcgdex.net/en/base/base1/4/low.webp",
    price: extra && Object.prototype.hasOwnProperty.call(extra, "price") ? extra.price : 10,
    at: extra && extra.at || 1_700_000_000_000
  }, extra);
}

assert.equal(Look.moneyText(NaN), "");
assert.equal(Look.moneyText(0), "");
assert.equal(Look.moneyText(-4), "");
assert.equal(Look.moneyText(0.004), "");
assert.equal(Look.moneyText(null), "");
assert.equal(Look.moneyText(undefined), "");
assert.equal(Look.moneyText(12.5), "$12.50");
assert.ok(!/NaN|\$0|undefined/.test(Look.moneyText(12.5)));

assert.equal(Look.delta(null, 10), null);
assert.equal(Look.delta(10, null), null);
assert.equal(Look.delta(undefined, 8), null);
assert.equal(Look.delta(10, undefined), null);
assert.equal(Look.delta(NaN, 8), null);
assert.equal(Look.delta(10, NaN), null);
assert.equal(Look.delta(0, 8), null);
assert.equal(Look.delta(10, 0), null);
assert.equal(Look.delta(10, 10), null);
assert.equal(Look.delta("nope", 8), null);

const drop = Look.delta(12.5, 9.3);
assert.ok(drop && drop.dir === "down" && drop.money === "$3.20");
assert.equal(drop.chip, "▼ $3.20 since you passed");
assert.equal(drop.shortChip, "▼ $3.20");
assert.equal(drop.label, "Down $3.20 since you passed");
assert.doesNotMatch(drop.chip, /NaN|undefined|\$0\.00/);
assert.doesNotMatch(drop.shortChip, /NaN|undefined|\$0\.00/);

const rise = Look.delta(8, 9.1);
assert.ok(rise && rise.dir === "up" && rise.chip === "▲ $1.10 since you passed");
assert.equal(rise.shortChip, "▲ $1.10");
assert.equal(rise.label, "Up $1.10 since you passed");

const bothPrices = Look.priceDisplay(92.38, 73.90);
assert.equal(bothPrices.main, "$73.90");
assert.equal(bothPrices.passedAt, "Passed at $92.38");
assert.equal(bothPrices.showChip, true);
const missingPass = Look.priceDisplay(null, 73.90);
assert.equal(missingPass.main, "$73.90");
assert.equal(missingPass.passedAt, "");
assert.equal(missingPass.showChip, false);
const missingNow = Look.priceDisplay(92.38, null);
assert.equal(missingNow.main, "$92.38");
assert.equal(missingNow.passedAt, "");
assert.equal(missingNow.showChip, false);
const missingBoth = Look.priceDisplay(null, null);
assert.equal(missingBoth.main, "");
assert.equal(missingBoth.passedAt, "");
assert.doesNotMatch(JSON.stringify([bothPrices, missingPass, missingNow, missingBoth]), /NaN|undefined|\$0\.00/);
assert.match(core, /Passed at/);
assert.match(ui, /second-look-passed/);
assert.match(ui, /shortChip/);
assert.match(ui, /priceDisplay/);

assert.equal(Look.gotCheaper(10, 9.5), true);
assert.equal(Look.gotCheaper(10, 10), false);
assert.equal(Look.gotCheaper(10, null), false);
assert.equal(Look.gotCheaper(null, 8), false);
assert.equal(Look.droppedTen(10, 9), true);
assert.equal(Look.droppedTen(10, 9.01), false);
assert.equal(Look.droppedTen(10, null), false);
assert.equal(Look.droppedTen(null, 8), false);
assert.equal(Look.cheaperLabel(0), "");
assert.equal(Look.cheaperLabel(1), "1 got cheaper");
assert.equal(Look.cheaperLabel(3), "3 got cheaper");

const store = memory();
assert.deepEqual(Look.read(store), []);

Look.remember(store, card("base1-4", { name: "Charizard", price: 20, at: 1_700_000_000_100 }), 1_700_000_000_100);
Look.remember(store, card("base1-25", { name: "Pikachu", price: 4, at: 1_700_000_000_200 }), 1_700_000_000_200);
let pile = Look.read(store);
assert.equal(pile.length, 2);
assert.equal(pile[0].id, "base1-25", "newest first");
assert.equal(pile[1].id, "base1-4");
assert.equal(pile[1].price, 20);
assert.equal(pile[1].name, "Charizard");

Look.remember(store, card("base1-4", { name: "Charizard", price: 18, at: 1_700_000_000_300 }), 1_700_000_000_300);
pile = Look.read(store);
assert.equal(pile.length, 2, "dedupe by card id");
assert.equal(pile[0].id, "base1-4");
assert.equal(pile[0].price, 18);
assert.equal(pile.filter(row => row.id === "base1-4").length, 1);

Look.forget(store, "base1-4");
pile = Look.read(store);
assert.equal(pile.length, 1);
assert.equal(pile[0].id, "base1-25", "undo or save removes that card");

Look.remember(store, card("base1-25", { name: "Pikachu", price: 4, at: 1_700_000_000_400 }), 1_700_000_000_400);
Look.forget(store, "base1-25");
assert.equal(Look.read(store).length, 0, "wishlist save removes the passed card");

const capStore = memory();
for (let i = 0; i < 160; i++) {
  Look.remember(capStore, card("sv01-" + i, { name: "Card " + i, price: 1 + i, at: 1_700_000_100_000 + i }), 1_700_000_100_000 + i);
}
const capped = Look.read(capStore);
assert.equal(capped.length, 150, "cap at the newest 150");
assert.equal(capped[0].id, "sv01-159");
assert.equal(capped[149].id, "sv01-10");
assert.equal(capped.some(row => row.id === "sv01-9"), false);

const overflow = memory();
const dumped = [];
for (let i = 0; i < 160; i++) {
  dumped.push(card("sv02-" + i, { name: "Stored " + i, price: 2 + i, at: 1_700_000_400_000 + i }));
}
overflow.setItem("bh.passed.v1", JSON.stringify({ v: 1, cards: dumped }));
assert.equal(JSON.parse(overflow.getItem("bh.passed.v1")).cards.length, 160, "seed leaves 160 rows in storage");
const trimmed = Look.read(overflow);
assert.equal(trimmed.length, 150, "read returns the newest 150");
const persisted = JSON.parse(overflow.getItem("bh.passed.v1"));
assert.equal(persisted.cards.length, 150, "read writes the capped pile back to storage");
assert.equal(persisted.cards[0].id, "sv02-159");
assert.equal(persisted.cards.some(row => row.id === "sv02-9"), false);
assert.equal(new Set(persisted.cards.map(row => row.id)).size, 150, "persisted pile stays deduped");

Look.remember(capStore, card("sv01-10", { name: "Card 10", price: 3, at: 1_700_000_200_000 }), 1_700_000_200_000);
const moved = Look.read(capStore);
assert.equal(moved.length, 150);
assert.equal(moved[0].id, "sv01-10", "passing the same card again keeps one row and moves it to newest");

const viewStore = memory();
Look.remember(viewStore, card("a-1", { name: "Alpha", price: 20, at: 1_700_000_300_100 }), 1_700_000_300_100);
Look.remember(viewStore, card("b-2", { name: "Beta", price: 8, at: 1_700_000_300_200 }), 1_700_000_300_200);
Look.remember(viewStore, card("c-3", { name: "Gamma", price: null, at: 1_700_000_300_300 }), 1_700_000_300_300);
const prices = { "a-1": 16, "b-2": 8.5, "c-3": 3 };
const newest = Look.view(viewStore, prices, { sort: "newest" });
assert.deepEqual(newest.map(row => row.id), ["c-3", "b-2", "a-1"]);
assert.equal(newest[0].delta, null, "missing pass price hides the delta");
assert.equal(newest[2].delta.chip, "▼ $4.00 since you passed");
assert.doesNotMatch(JSON.stringify(newest), /NaN|undefined|\$0\.00/);

const drops = Look.view(viewStore, prices, { sort: "drop" });
assert.equal(drops[0].id, "a-1", "biggest drop first");

const byPrice = Look.view(viewStore, prices, { sort: "price" });
assert.deepEqual(byPrice.map(row => row.id), ["a-1", "b-2", "c-3"]);

const cheaper = Look.view(viewStore, prices, { sort: "newest", cheaperOnly: true });
assert.deepEqual(cheaper.map(row => row.id), ["a-1"]);

assert.equal(Look.cheaperCount(Look.read(viewStore), prices), 1, "only a 10% drop counts for the badge");
assert.equal(Look.cheaperCount(Look.read(viewStore), { "a-1": 19, "b-2": 8, "c-3": 3 }), 0);

Look.clear(viewStore);
assert.equal(Look.read(viewStore).length, 0);

const raw = JSON.parse(store.getItem("bh.passed.v1") || "null");
assert.equal(raw.v, 1);
assert.ok(Array.isArray(raw.cards));

console.log("second look checks passed");
