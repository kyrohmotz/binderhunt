// Curated 9-card binder page ideas: theme matching, budget selection,
// shuffle stability, and price math with no NaN or $0 headlines.
// Run: npx -y node@22 scripts/test_page_ideas.mjs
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
const Ideas = require(resolve(root, "js/page-ideas.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/page-ideas.js"), "utf8");
const ui = readFileSync(resolve(root, "js/page-ideas-ui.js"), "utf8");
assert.match(sw, /const VERSION = "bh-48"/);
assert.match(sw, /"js\/page-ideas\.js"/);
assert.match(sw, /"js\/page-ideas-ui\.js"/);
assert.match(sw, /"css\/page-ideas\.css"/);
assert.equal(html.includes("js/page-ideas.js"), false, "page ideas stay off the first paint");
assert.equal(html.includes("js/page-ideas-ui.js"), false, "page ideas ui stays off the first paint");
assert.equal(html.includes("css/page-ideas.css"), false, "page ideas css stays off the first paint");
assert.match(app, /js\/page-ideas\.js/);
assert.match(app, /js\/page-ideas-ui\.js/);
assert.match(app, /css\/page-ideas\.css/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|tcgdex\.net/);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

assert.equal(Ideas.PAGE_SIZE, 9);
assert.equal(Ideas.MIN_THEME, 6);
assert.equal(Ideas.moneyText(NaN), "");
assert.equal(Ideas.moneyText(0), "");
assert.equal(Ideas.moneyText(-4), "");
assert.equal(Ideas.moneyText(0.004), "");
assert.equal(Ideas.moneyText(null), "");
assert.equal(Ideas.moneyText(undefined), "");
assert.ok(!/NaN|\$0/.test(Ideas.moneyText(12.5)));
assert.equal(Ideas.moneyText(12.5), "$12.50");
assert.equal(Ideas.headlineOf({ history: [{ d: "2026/10/01", v: "holofoil", m: 0 }, { d: "2026/10/02", v: "holofoil", m: NaN }] }), null);
assert.equal(Ideas.headlineOf({
  history: [{ d: "2026/10/01", v: "holofoil", m: 40 }],
  graded: [{ company: "PSA", grade: "10", market: 900 }]
}), 40);

function rec(name, price, extra) {
  const history = price == null ? [] : [{ d: "2026/10/01", v: extra && extra.holo ? "holofoil" : "normal", m: price }];
  return Object.assign({ name, history, illustrator: "Test Artist" }, extra && extra.rec);
}

const fixtureCards = {
  "sv01-1": rec("Mewtwo", 12, { holo: true }),
  "sv01-2": rec("Espeon", 8),
  "sv01-3": rec("Gengar", 4.5),
  "sv01-4": rec("Mew", 3.25),
  "sv01-5": rec("Alakazam", 6),
  "sv01-6": rec("Gardevoir", 9),
  "sv01-7": rec("Slowpoke", 2.1),
  "sv01-8": rec("Blastoise", 11),
  "sv01-9": rec("Vaporeon", 7),
  "sv01-10": rec("Gyarados", 5.5),
  "sv01-11": rec("Lapras", 4.2),
  "sv01-12": rec("Pikachu", 3.8),
  "sv01-13": rec("Jolteon", 6.4),
  "sv01-14": rec("Zapdos", 14),
  "sv01-15": rec("Raichu", 2.9),
  "sv01-16": rec("Venusaur", 10),
  "sv01-17": rec("Leafeon", 5.1),
  "sv01-18": rec("Sceptile", 4.4),
  "sv01-19": rec("Charizard", 22),
  "sv01-20": rec("Flareon", 6.2),
  "sv01-21": rec("Arcanine", 8.8),
  "sv01-22": rec("Umbreon", 18),
  "sv01-23": rec("Tyranitar", 16),
  "sv01-24": rec("Darkrai", 13),
  "sv01-25": rec("Eevee", 1.5),
  "sv01-26": rec("Glaceon", 4.8),
  "sv01-27": rec("Sylveon", 5.6),
  "sv01-28": rec("Charmander", 1.2),
  "sv01-29": rec("Squirtle", 1.1),
  "sv01-30": rec("Bulbasaur", 1.05),
  "sv01-31": rec("Dragonite", 19),
  "sv01-32": rec("Rayquaza", 25),
  "sv01-33": rec("Garchomp", 9.5),
  "sv01-34": rec("Houndoom", 3.3),
  "sv01-35": rec("Absol", 4.1),
  "sv02-1": rec("Eevee", 2.2),
  "sv02-2": rec("Vaporeon", 3.1),
  "sv02-3": rec("Jolteon", 3.4),
  "sv02-4": rec("Flareon", 3.6),
  "sv02-5": rec("Espeon", 4.7),
  "sv02-6": rec("Umbreon", 6.8),
  "sv02-7": rec("Leafeon", 3.9),
  "sv02-8": rec("Glaceon", 4.0),
  "sv02-9": rec("Sylveon", 4.3),
  "base1-4": rec("Charizard", 120, { holo: true }),
  "base1-2": rec("Blastoise", 40, { holo: true }),
  "neo1-9": rec("Lugia", 80, { holo: true }),
  "ecard3-H30": rec("Umbreon", 200, { holo: true }),
  "ex8-108": rec("Rocket's Raikou ex", 90, { holo: true }),
  "dp1-1": rec("Torterra", 15, { holo: true }),
  "sv08-200": rec("Pikachu ex", 30),
  "sv08-201": rec("Eevee", 0),
  "sv08-202": rec("Mewtwo", NaN),
  "sv08-203": rec("Unpriced Friend", null)
};

const seedText = [
  "# fixture seed",
  "A sv01-1  # Mewtwo · Rare · 12.00 USD",
  "A sv01-2  # Espeon · Rare · 8.00 USD",
  "A sv01-3  # Gengar · Rare · 4.50 USD",
  "A sv01-4  # Mew · Rare · 3.25 USD",
  "A sv01-5  # Alakazam · Rare · 6.00 USD",
  "A sv01-6  # Gardevoir · Rare · 9.00 USD",
  "A sv01-7  # Slowpoke · Rare · 2.10 USD",
  "A sv01-8  # Blastoise · Rare · 11.00 USD",
  "A sv01-9  # Vaporeon · Rare · 7.00 USD",
  "A sv01-10  # Gyarados · Rare · 5.50 USD",
  "A sv01-11  # Lapras · Rare · 4.20 USD",
  "A sv01-12  # Pikachu · Rare · 3.80 USD",
  "A sv01-13  # Jolteon · Rare · 6.40 USD",
  "A sv01-14  # Zapdos · Rare · 14.00 USD",
  "A sv01-15  # Raichu · Rare · 2.90 USD",
  "A sv01-16  # Venusaur · Rare · 10.00 USD",
  "A sv01-17  # Leafeon · Rare · 5.10 USD",
  "A sv01-18  # Sceptile · Rare · 4.40 USD",
  "A sv01-19  # Charizard · Rare · 22.00 USD",
  "A sv01-20  # Flareon · Rare · 6.20 USD",
  "A sv01-21  # Arcanine · Rare · 8.80 USD",
  "A sv01-22  # Umbreon · Rare · 18.00 USD",
  "A sv01-23  # Tyranitar · Rare · 16.00 USD",
  "A sv01-24  # Darkrai · Rare · 13.00 USD",
  "A sv01-25  # Eevee · Rare · 1.50 USD",
  "A sv01-26  # Glaceon · Rare · 4.80 USD",
  "A sv01-27  # Sylveon · Rare · 5.60 USD",
  "A sv01-28  # Charmander · Rare · 1.20 USD",
  "A sv01-29  # Squirtle · Rare · 1.10 USD",
  "A sv01-30  # Bulbasaur · Rare · 1.05 USD",
  "A sv01-31  # Dragonite · Rare · 19.00 USD",
  "A sv01-32  # Rayquaza · Rare · 25.00 USD",
  "A sv01-33  # Garchomp · Rare · 9.50 USD",
  "A sv01-34  # Houndoom · Rare · 3.30 USD",
  "A sv01-35  # Absol · Rare · 4.10 USD",
  "B sv02-1  # Eevee · Rare · 2.20 USD",
  "B sv02-2  # Vaporeon · Rare · 3.10 USD",
  "B sv02-3  # Jolteon · Rare · 3.40 USD",
  "B sv02-4  # Flareon · Rare · 3.60 USD",
  "B sv02-5  # Espeon · Rare · 4.70 USD",
  "B sv02-6  # Umbreon · Rare · 6.80 USD",
  "B sv02-7  # Leafeon · Rare · 3.90 USD",
  "B sv02-8  # Glaceon · Rare · 4.00 USD",
  "B sv02-9  # Sylveon · Rare · 4.30 USD",
  "A base1-4  # Charizard · Rare Holo · 120.00 USD",
  "A base1-2  # Blastoise · Rare Holo · 40.00 USD",
  "A neo1-9  # Lugia · Rare Holo · 80.00 USD",
  "A ecard3-H30  # Umbreon · Holo Rare · 200.00 USD",
  "A ex8-108  # Rocket's Raikou ex · Rare Holo · 90.00 USD",
  "A dp1-1  # Torterra · Rare Holo · 15.00 USD",
  "A sv08-200  # Pikachu ex · Special illustration rare · 30.00 USD",
  "B sv08-201  # Eevee · Illustration rare · 4.00 USD",
  "B sv08-202  # Mewtwo · Illustration rare · 9.00 USD",
  "B sv08-203  # Unpriced Friend · Rare · 3.00 USD",
  "B sv08-204  # Latias · Illustration rare · 7.00 USD",
  "B sv08-205  # Latios · Special illustration rare · 8.00 USD",
  "B sv08-206  # Dragapult · Illustration rare · 6.00 USD",
  "B sv08-207  # Milotic · Illustration rare · 5.00 USD"
].join("\n");

const dailyPool = [
  { id: "sv01-1", name: "Mewtwo", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-2", name: "Espeon", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-3", name: "Gengar", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-4", name: "Mew", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-5", name: "Alakazam", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-6", name: "Gardevoir", setId: "sv01", rarity: "Rare", types: ["Psychic"], era: "Scarlet & Violet" },
  { id: "sv01-8", name: "Blastoise", setId: "sv01", rarity: "Rare", types: ["Water"], era: "Scarlet & Violet" },
  { id: "sv01-9", name: "Vaporeon", setId: "sv01", rarity: "Rare", types: ["Water"], era: "Scarlet & Violet" },
  { id: "sv01-10", name: "Gyarados", setId: "sv01", rarity: "Rare", types: ["Water"], era: "Scarlet & Violet" },
  { id: "sv01-11", name: "Lapras", setId: "sv01", rarity: "Rare", types: ["Water"], era: "Scarlet & Violet" },
  { id: "sv01-29", name: "Squirtle", setId: "sv01", rarity: "Rare", types: ["Water"], era: "Scarlet & Violet" },
  { id: "base1-2", name: "Blastoise", setId: "base1", rarity: "Rare Holo", types: ["Water"], era: "WOTC" },
  { id: "sv01-12", name: "Pikachu", setId: "sv01", rarity: "Rare", types: ["Lightning"], era: "Scarlet & Violet" },
  { id: "sv01-13", name: "Jolteon", setId: "sv01", rarity: "Rare", types: ["Lightning"], era: "Scarlet & Violet" },
  { id: "sv01-14", name: "Zapdos", setId: "sv01", rarity: "Rare", types: ["Lightning"], era: "Scarlet & Violet" },
  { id: "sv01-15", name: "Raichu", setId: "sv01", rarity: "Rare", types: ["Lightning"], era: "Scarlet & Violet" },
  { id: "ex8-108", name: "Rocket's Raikou ex", setId: "ex8", rarity: "Rare Holo", types: ["Lightning"], era: "EX" },
  { id: "sv08-200", name: "Pikachu ex", setId: "sv08", rarity: "Special illustration rare", types: ["Lightning"], era: "Scarlet & Violet" },
  { id: "sv01-16", name: "Venusaur", setId: "sv01", rarity: "Rare", types: ["Grass"], era: "Scarlet & Violet" },
  { id: "sv01-17", name: "Leafeon", setId: "sv01", rarity: "Rare", types: ["Grass"], era: "Scarlet & Violet" },
  { id: "sv01-18", name: "Sceptile", setId: "sv01", rarity: "Rare", types: ["Grass"], era: "Scarlet & Violet" },
  { id: "sv01-30", name: "Bulbasaur", setId: "sv01", rarity: "Rare", types: ["Grass"], era: "Scarlet & Violet" },
  { id: "dp1-1", name: "Torterra", setId: "dp1", rarity: "Rare Holo", types: ["Grass"], era: "Diamond & Pearl" },
  { id: "sv01-19", name: "Charizard", setId: "sv01", rarity: "Rare", types: ["Fire"], era: "Scarlet & Violet" },
  { id: "sv01-20", name: "Flareon", setId: "sv01", rarity: "Rare", types: ["Fire"], era: "Scarlet & Violet" },
  { id: "sv01-21", name: "Arcanine", setId: "sv01", rarity: "Rare", types: ["Fire"], era: "Scarlet & Violet" },
  { id: "sv01-28", name: "Charmander", setId: "sv01", rarity: "Rare", types: ["Fire"], era: "Scarlet & Violet" },
  { id: "base1-4", name: "Charizard", setId: "base1", rarity: "Rare Holo", types: ["Fire"], era: "WOTC" },
  { id: "sv01-22", name: "Umbreon", setId: "sv01", rarity: "Rare", types: ["Darkness"], era: "Scarlet & Violet" },
  { id: "sv01-23", name: "Tyranitar", setId: "sv01", rarity: "Rare", types: ["Darkness"], era: "Scarlet & Violet" },
  { id: "sv01-24", name: "Darkrai", setId: "sv01", rarity: "Rare", types: ["Darkness"], era: "Scarlet & Violet" },
  { id: "ecard3-H30", name: "Umbreon", setId: "ecard3", rarity: "Holo Rare", types: ["Darkness"], era: "WOTC" },
  { id: "sv01-34", name: "Houndoom", setId: "sv01", rarity: "Rare", types: ["Darkness"], era: "Scarlet & Violet" },
  { id: "sv01-35", name: "Absol", setId: "sv01", rarity: "Rare", types: ["Darkness"], era: "Scarlet & Violet" },
  { id: "sv01-25", name: "Eevee", setId: "sv01", rarity: "Rare", types: ["Colorless"], era: "Scarlet & Violet" },
  { id: "sv01-27", name: "Sylveon", setId: "sv01", rarity: "Rare", types: ["Fairy"], era: "Scarlet & Violet" },
  { id: "sv01-31", name: "Dragonite", setId: "sv01", rarity: "Rare", types: ["Dragon"], era: "Scarlet & Violet" },
  { id: "sv01-32", name: "Rayquaza", setId: "sv01", rarity: "Rare", types: ["Dragon"], era: "Scarlet & Violet" },
  { id: "sv01-33", name: "Garchomp", setId: "sv01", rarity: "Rare", types: ["Dragon"], era: "Scarlet & Violet" },
  { id: "neo1-9", name: "Lugia", setId: "neo1", rarity: "Rare Holo", types: ["Psychic"], era: "WOTC" }
];

const pool = Ideas.buildPool({ scrydexCards: fixtureCards, seedText, dailyPool });
assert.ok(pool.length >= 40, "fixture pool " + pool.length);
assert.equal(Ideas.parseSeed(seedText).length, 58);

assert.equal(Ideas.matchingCards(pool, "pink-psychic").length >= 6, true);
assert.ok(Ideas.matchingCards(pool, "pink-psychic").every(card => Ideas.matchesTheme(card, "pink-psychic")));
assert.ok(Ideas.matchingCards(pool, "icy-water").every(card => (card.types || []).includes("Water") || /Blastoise|Vaporeon|Gyarados|Lapras|Squirtle/.test(card.name)));
assert.ok(Ideas.matchingCards(pool, "eeveelution").every(card => /Eevee|Vaporeon|Jolteon|Flareon|Espeon|Umbreon|Leafeon|Glaceon|Sylveon/.test(card.name)));
assert.ok(Ideas.matchingCards(pool, "under-five").every(card => card.price > 0 && card.price < 5));
assert.ok(!Ideas.matchingCards(pool, "under-five").some(card => card.id === "sv08-201" || card.id === "sv08-202" || card.id === "sv08-203"));
assert.ok(Ideas.matchingCards(pool, "vintage-holo").some(card => card.id === "base1-4"));
assert.ok(Ideas.matchingCards(pool, "vintage-holo").every(card => /^(?:base|neo|ecard|ex|dp)/.test(card.setId)));
assert.ok(Ideas.matchingCards(pool, "illustration").every(card => /illustration/i.test(card.rarity)));
assert.ok(Ideas.matchingCards(pool, "starters").some(card => card.name === "Charmander"));
assert.ok(Ideas.matchingCards(pool, "dragons").some(card => card.name === "Rayquaza"));

const tiny = Ideas.buildPool({
  scrydexCards: { "x-1": rec("Pikachu", 2) },
  seedText: "A x-1  # Pikachu · Rare · 2.00 USD",
  dailyPool: [{ id: "x-1", name: "Pikachu", types: ["Lightning"], rarity: "Rare", setId: "x" }]
});
assert.equal(Ideas.visibleThemes(tiny).length, 0, "themes with fewer than 6 cards stay hidden");
assert.ok(Ideas.visibleThemes(pool).length >= 8, "fixture exposes the curated themes");

const first = Ideas.pickPage(pool, "eeveelution", { seed: 42 });
const again = Ideas.pickPage(pool, "eeveelution", { seed: 42 });
assert.equal(first.cards.length, 9);
assert.deepEqual(first.cards.map(card => card.id), again.cards.map(card => card.id), "same seed keeps the same 9");
const other = Ideas.pickPage(pool, "eeveelution", { seed: 99 });
assert.notDeepEqual(first.cards.map(card => card.id), other.cards.map(card => card.id), "a different seed remixes the page");
const shuffled = Ideas.pickPage(pool, "eeveelution", { seed: 7, previousIds: first.cards.map(card => card.id) });
const overlap = shuffled.cards.filter(card => first.cards.some(prev => prev.id === card.id));
assert.ok(Ideas.matchingCards(pool, "eeveelution").length >= 18);
assert.equal(overlap.length, 0, "shuffle avoids the previous 9 while the pool has more cards");

const budget = Ideas.pickPage(pool, "under-five", { seed: 3, budget: "25" });
assert.ok(budget.cards.length <= 9);
assert.ok(budget.cards.every(card => card.price > 0 && card.price < 5));
assert.ok(budget.summary.total <= 25);
assert.ok(budget.summary.totalLabel && !/NaN|\$0/.test(budget.summary.totalLabel));

const tight = Ideas.pickPage(pool, "vintage-holo", { seed: 4, budget: "25" });
assert.ok(tight.cards.every(card => card.price > 0));
if (tight.summary.total != null) assert.ok(tight.summary.total <= 25);
if (tight.cards.length < 9) assert.match(tight.note, /fits? under \$25/);

const empty = Ideas.pickPage([], "eeveelution", { seed: 1 });
assert.equal(empty.cards.length, 0);
assert.equal(empty.summary.total, null);
assert.equal(empty.summary.totalLabel, "");
assert.equal(empty.summary.avgLabel, "");
assert.ok(!/NaN|undefined|\$0/.test(JSON.stringify(empty.summary)));

const mixed = Ideas.summarize([
  { id: "a", price: 4.5 },
  { id: "b", price: 0 },
  { id: "c", price: NaN },
  { id: "d", price: null },
  { id: "e", price: 5.5 }
], ["a"], ["e", "a"]);
assert.equal(mixed.priced, 2);
assert.equal(mixed.unpriced, 3);
assert.equal(mixed.total, 10);
assert.equal(mixed.avg, 5);
assert.equal(mixed.totalLabel, "$10.00");
assert.equal(mixed.avgLabel, "$5.00");
assert.equal(mixed.owned, 1);
assert.equal(mixed.wishlisted, 2);
assert.match(mixed.note, /unpriced/);
assert.ok(!/NaN|\$0/.test(mixed.totalLabel + mixed.avgLabel + mixed.note));

const unpricedOnly = Ideas.summarize([{ id: "z", price: 0 }, { id: "y", price: NaN }]);
assert.equal(unpricedOnly.total, null);
assert.equal(unpricedOnly.totalLabel, "");
assert.match(unpricedOnly.note, /cached raw price/);

const plan = Ideas.savePlan(first, ["sv01-25"]);
assert.equal(plan.name, "Eeveelution Shrine");
assert.equal(plan.color, "#E9D5C0");
assert.equal(plan.cards.length, 9);
assert.ok(!plan.wishlistAdd.includes("sv01-25") || !first.cards.some(card => card.id === "sv01-25"));
plan.cards.forEach(card => {
  assert.ok(card.id);
  if (card.price != null) assert.ok(card.price >= 0.01);
});

const liveCache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const liveSeed = readFileSync(resolve(root, "data/scrydex-seed.txt"), "utf8");
const liveDaily = JSON.parse(readFileSync(resolve(root, "data/daily.json"), "utf8"));
const livePool = Ideas.buildPool({ scrydexCards: liveCache.cards, seedText: liveSeed, dailyPool: liveDaily.pool });
assert.ok(livePool.length >= 2000, "live pool " + livePool.length);
Ideas.THEMES.forEach(theme => {
  const cards = Ideas.matchingCards(livePool, theme.id);
  assert.ok(cards.length >= Ideas.MIN_THEME, theme.id + " only has " + cards.length);
});
const livePage = Ideas.pickPage(livePool, "icy-water", { seed: 11, budget: "100" });
assert.ok(livePage.cards.length >= 1);
assert.ok(livePage.summary.total == null || livePage.summary.total <= 100);
livePage.cards.forEach(card => {
  const text = Ideas.moneyText(card.price);
  assert.ok(!text || (!/NaN/.test(text) && text !== "$0.00" && text !== "$0"));
});
assert.ok(!/NaN|undefined/.test(JSON.stringify(livePage.summary)));

const PORT = 8853;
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
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:[],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
})();`;

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});

const problems = [];
function note(ok, name, extra) {
  if (ok) console.log("ok", name);
  else {
    problems.push(name + (extra ? " — " + extra : ""));
    console.log("FAIL", name, extra || "");
  }
}

async function exercise(viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 800 });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", err => errors.push(String(err && err.message || err).split("\n")[0]));
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!text || /logo\.webp|symbol\.webp|Failed to load resource/i.test(text)) return;
    errors.push(text.split("\n")[0]);
  });
  page.on("request", req => {
    const url = req.url();
    if (/api\.scrydex\.com/i.test(url)) errors.push("unexpected Scrydex request " + url);
    if (/api\.tcgdex\.net\/v2\/en\/cards\//i.test(url) && /page-ideas/i.test(url)) errors.push("unexpected card fetch " + url);
  });
  await page.addInitScript(boot);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof showTab === "function");
  await page.evaluate(() => showTab("sets"));
  await page.waitForSelector("#openPageIdeas");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  note(!overflow, viewport.width + " sets tab has no horizontal overflow");
  await page.click("#openPageIdeas");
  await page.waitForSelector("#pageIdeasSheet:not([hidden])");
  await page.waitForFunction(() => document.querySelectorAll("#pageIdeasGrid .page-ideas-tile:not(.is-empty)").length >= 6, null, { timeout: 45000 });
  const view = await page.evaluate(() => {
    const sheet = document.getElementById("pageIdeasSheet");
    const tiles = [...document.querySelectorAll("#pageIdeasGrid .page-ideas-tile:not(.is-empty)")];
    const prices = tiles.map(tile => (tile.querySelector(".page-ideas-price") || {}).textContent || "");
    const total = (document.querySelector(".page-ideas-money-item b") || {}).textContent || "";
    const body = document.body.innerText;
    return {
      tiles: tiles.length,
      prices,
      total,
      themes: document.querySelectorAll("[data-page-theme]").length,
      budgets: [...document.querySelectorAll("[data-page-budget]")].map(btn => btn.textContent),
      shuffle: !!document.getElementById("pageIdeasShuffle"),
      save: !!document.getElementById("pageIdeasSave"),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      sheetOverflow: sheet ? sheet.scrollWidth > sheet.clientWidth + 1 : true,
      bad: /NaN|undefined|\$0\.00|\$0(?!\d)/.test(prices.join(" ") + " " + total + " " + body)
    };
  });
  note(view.tiles === 9, viewport.width + " shows a 9-card page", String(view.tiles));
  note(view.themes >= 6, viewport.width + " lists curated themes", String(view.themes));
  note(view.budgets.join("|") === "Any budget|Under $25/page|Under $100/page", viewport.width + " budget pills", view.budgets.join("|"));
  note(view.shuffle && view.save, viewport.width + " shuffle and save actions");
  note(!view.overflow && !view.sheetOverflow, viewport.width + " page ideas has no horizontal overflow");
  note(!view.bad, viewport.width + " prices never show NaN or $0", view.prices.join(", ") + " / " + view.total);
  const before = await page.evaluate(() => [...document.querySelectorAll("#pageIdeasGrid .page-ideas-name")].map(node => node.textContent).join("|"));
  await page.click("#pageIdeasShuffle");
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => [...document.querySelectorAll("#pageIdeasGrid .page-ideas-name")].map(node => node.textContent).join("|"));
  note(after.split("|").length === 9, viewport.width + " shuffle keeps 9 cards");
  await page.click('[data-page-budget="25"]');
  await page.waitForTimeout(150);
  const capped = await page.evaluate(() => {
    const total = (document.querySelector(".page-ideas-money-item b") || {}).textContent || "";
    const note = (document.querySelector(".page-ideas-note") || {}).textContent || "";
    const tiles = document.querySelectorAll("#pageIdeasGrid .page-ideas-tile:not(.is-empty)").length;
    return { total, note, tiles };
  });
  note(capped.tiles >= 1 && capped.tiles <= 9, viewport.width + " budget page stays within 9 cards", JSON.stringify(capped));
  note(!/NaN|\$0/.test(capped.total + capped.note), viewport.width + " budget summary stays clean", capped.total);
  await page.click("#pageIdeasGrid .page-ideas-tile:not(.is-empty)");
  await page.waitForFunction(() => {
    const profile = document.getElementById("profile");
    return profile && !profile.hidden;
  });
  note(true, viewport.width + " tapping a card opens the profile");
  await page.evaluate(() => {
    const close = document.getElementById("closeProfile");
    if (close) close.click();
  });
  await page.click("#pageIdeasSave");
  await page.waitForSelector("#binderToast:not([hidden])");
  const saved = await page.evaluate(() => {
    const binders = JSON.parse(localStorage.getItem("bh.binders.v1") || "{}");
    const wish = JSON.parse(localStorage.getItem("binderhuntWish") || "[]");
    return { binders: (binders.binders || []).length, wish: wish.length, toast: (document.querySelector("#binderToast span") || {}).textContent || "" };
  });
  note(saved.binders === 1 && saved.wish >= 1, viewport.width + " save as binder writes wishlist and binder", JSON.stringify(saved));
  await page.click("#binderToast button");
  await page.waitForTimeout(100);
  const undone = await page.evaluate(() => {
    const binders = JSON.parse(localStorage.getItem("bh.binders.v1") || "{}");
    const wish = JSON.parse(localStorage.getItem("binderhuntWish") || "[]");
    return { binders: (binders.binders || []).length, wish: wish.length };
  });
  note(undone.binders === 0 && undone.wish === 0, viewport.width + " undo reverts binder and new wishlist cards", JSON.stringify(undone));
  note(errors.length === 0, viewport.width + " no console errors", errors.join(" | "));
  await page.close();
}

try {
  await exercise({ width: 390, height: 844 });
  await exercise({ width: 1440, height: 900 });
} catch (error) {
  problems.push(String(error && error.stack || error));
  console.error(error);
}

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
} else {
  console.log("all page ideas checks passed");
  await shutdown(0);
}
