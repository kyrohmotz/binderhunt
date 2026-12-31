// Why this card reason chips. Pure pickReasons() prefers the most
// specific matches and returns nothing when no reason applies.
// Run: npx -y node@22 scripts/test_reasons.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Reasons = require(resolve(root, "js/reasons.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const css = readFileSync(resolve(root, "css/reasons.css"), "utf8");
const source = readFileSync(resolve(root, "js/reasons.js"), "utf8");

assert.match(sw, /const VERSION = "bh-46"/);
assert.match(sw, /"js\/reasons\.js"/);
assert.match(sw, /"css\/reasons\.css"/);
assert.match(html, /js\/reasons\.js/);
assert.match(html, /css\/reasons\.css/);
assert.doesNotMatch(source, /scrydex\.com|api\.scrydex|fetch\(/i);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /pointer-events:\s*none/);
assert.equal(Reasons.MAX_CHIPS, 2);

function memory(seed) {
  const data = Object.assign({}, seed);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); }
  };
}

const eevee = { id: "sv3-25", name: "Eevee", setId: "sv3", artist: "sowsow", price: 4.5 };
const charizard = { id: "base1-4", name: "Charizard", setId: "base1", artist: "Mitsuhiro Arita", price: 120 };

assert.deepEqual(Reasons.pickReasons(eevee, {}), [], "no collector data means no chips");
assert.deepEqual(Reasons.pickReasons(null, { favorites: ["Eevee"] }), []);
assert.deepEqual(Reasons.pickReasons({ name: "Eevee" }, { favorites: ["Eevee"] }), []);

const loved = Reasons.pickReasons(eevee, { favorites: ["Eevee", "Pikachu"] });
assert.deepEqual(loved.map(item => item.text), ["Because you love Eevee"]);

const vmax = Reasons.pickReasons({ id: "swsh7-94", name: "Eevee VMAX", setId: "swsh7", price: 8 }, { favorites: ["Eevee"] });
assert.equal(vmax[0].text, "Because you love Eevee");

const skipped = Reasons.collectContext(memory({
  "bh.onboard.v1": JSON.stringify({ done: true, skipped: true, favorites: ["Eevee"] })
}));
assert.deepEqual(skipped.favorites, [], "skipped onboarding does not invent favorites");
assert.deepEqual(Reasons.pickReasons(eevee, skipped), []);

const finished = Reasons.collectContext(memory({
  "bh.onboard.v1": JSON.stringify({ done: true, skipped: false, favorites: ["Eevee"] }),
  "bh.filters.v3": JSON.stringify({ era: "svmega", max: 25 })
}));
assert.deepEqual(finished.favorites, ["Eevee"]);
assert.equal(finished.era, "svmega");
assert.equal(finished.budgetMax, 25);

const eraBudget = Reasons.pickReasons(eevee, { era: "svmega", budgetMax: 25, headlinePrice: 4.5 });
assert.deepEqual(eraBudget.map(item => item.text), ["Your era: Scarlet & Violet", "Under your $25 budget"]);

const vintage = Reasons.pickReasons(charizard, { era: "vintage" });
assert.deepEqual(vintage.map(item => item.text), ["Your era: WOTC"]);

assert.deepEqual(Reasons.pickReasons(charizard, { era: "svmega" }), [], "era chip stays off when the set misses");
assert.deepEqual(Reasons.pickReasons(eevee, { budgetMax: 25, headlinePrice: 40 }), [], "over-budget cards get no budget chip");
assert.deepEqual(Reasons.pickReasons({ id: "sv3-25", name: "Eevee", setId: "sv3" }, { budgetMax: 25, headlinePrice: NaN }), []);
assert.deepEqual(Reasons.pickReasons({ id: "sv3-25", name: "Eevee", setId: "sv3" }, { budgetMax: 25, headlinePrice: 0 }), []);
assert.deepEqual(Reasons.pickReasons({ id: "sv3-25", name: "Eevee", setId: "sv3", price: 0 }, { budgetMax: 20 }), []);
assert.deepEqual(Reasons.pickReasons(eevee, { budgetMax: 25, headlinePrice: NaN }).map(item => item.text), ["Under your $25 budget"], "a missing headline falls back to the card price");
assert.equal(Reasons.moneyLabel(0), "");
assert.equal(Reasons.moneyLabel(NaN), "");
assert.equal(Reasons.moneyLabel(20), "$20");
assert.equal(Reasons.moneyLabel(12.5), "$12.50");

const stacked = Reasons.pickReasons(eevee, {
  favorites: ["Eevee"],
  era: "svmega",
  budgetMax: 25,
  headlinePrice: 4.5,
  wishlist: [{ id: "sv3-1", name: "Oddish", setId: "sv3" }]
});
assert.equal(stacked.length, 2, "at most two chips");
assert.deepEqual(stacked.map(item => item.kind), ["favorite", "wishset"], "specific collection reasons beat era and budget");

const artist = Reasons.pickReasons(eevee, {
  ownedIds: ["sv3-9"],
  ownedArtists: ["sowsow"],
  ownedNames: ["Pikachu"]
});
assert.equal(artist[0].text, "Same artist as a card you own");

const dex = Reasons.pickReasons(eevee, {
  ownedIds: ["base1-4"],
  ownedNames: ["Charizard"]
});
assert.equal(dex[0].text, "Missing from your Dex");

assert.deepEqual(
  Reasons.pickReasons(eevee, { ownedIds: ["base1-4"], ownedNames: [] }),
  [],
  "dex chip waits until owned species can be named"
);
assert.deepEqual(
  Reasons.pickReasons(eevee, { ownedIds: ["sv3-25"], ownedNames: ["Eevee"] }),
  [],
  "an owned card is not missing from the Dex"
);

const chase = Reasons.pickReasons(eevee, {
  chasePins: [{ type: "pokemon", key: "eevee", name: "Eevee" }]
});
assert.equal(chase[0].text, "On your Eevee chase");

const wishOnly = Reasons.pickReasons(eevee, {
  wishlist: [{ id: "sv3-25", name: "Eevee", setId: "sv3" }]
});
assert.deepEqual(wishOnly, [], "the card itself is not a wishlist-set reason");

const fromStore = Reasons.collectContext(memory({
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["base1-4"] }),
  binderhuntWish: JSON.stringify([{ id: "base1-4", name: "Charizard", setId: "base1", artist: "Mitsuhiro Arita" }]),
  "bh.chase.v1": JSON.stringify({ v: 1, pins: [{ type: "artist", key: "mitsuhiro arita", name: "Mitsuhiro Arita" }] })
}));
assert.deepEqual(fromStore.ownedIds, ["base1-4"]);
assert.deepEqual(fromStore.ownedNames, ["Charizard"]);
assert.deepEqual(fromStore.ownedArtists, ["Mitsuhiro Arita"]);
const ownedArtistChip = Reasons.pickReasons(charizard, fromStore);
assert.equal(ownedArtistChip[0].text, "On your Mitsuhiro Arita chase");
assert.equal(ownedArtistChip[1].text, "Same artist as a card you own");

stacked.concat(eraBudget, loved, artist, dex, chase, ownedArtistChip).forEach(item => {
  assert.ok(item.text);
  assert.doesNotMatch(item.text, /NaN|\$0|undefined|null/i);
});

console.log("all reason checks passed");
