// Collector milestones are computed from local state only.
// Already-earned trophies stay quiet the first time a group is measured.
// NaN, zero, and sub-cent prices never enter a value tier.
// Run: npx -y node@22 scripts/test_milestones.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Milestones = require(resolve(root, "js/milestones.js"));
const Dex = require(resolve(root, "js/dex.js"));
const Progress = require(resolve(root, "js/set-progress.js"));
const Daily = require(resolve(root, "js/daily-core.js"));
const Value = require(resolve(root, "js/value.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const valueUi = readFileSync(resolve(root, "js/value-ui.js"), "utf8");
const css = readFileSync(resolve(root, "css/milestones.css"), "utf8");
const source = readFileSync(resolve(root, "js/milestones.js"), "utf8");
const ui = readFileSync(resolve(root, "js/milestones-ui.js"), "utf8");

assert.match(sw, /const VERSION = "bh-38"/);
for (const file of ["js/milestones.js", "js/milestones-ui.js", "css/milestones.css"]) {
  assert.match(sw, new RegExp(file.replace(/[.]/g, "\\.")), file);
}
assert.match(app, /js\/milestones\.js/);
assert.match(app, /js\/milestones-ui\.js/);
assert.match(app, /css\/milestones\.css/);
assert.equal(html.includes("js/milestones.js"), false, "milestones stay out of the first script list");
assert.match(app, /noteMilestones/);
assert.match(valueUi, /id="milestoneHost"/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(ui, /setAttribute\("aria-live", "polite"\)/);
assert.match(ui, /setAttribute\("role", "status"\)/);
assert.doesNotMatch(source + ui + css, /scrydex\.com|fetch\s*\(/i);
assert.equal(Milestones.KEY, "bh.milestones.v1");

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory(seed) {
  const bag = Object.assign({}, seed || {});
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : null; },
    setItem(key, value) { bag[key] = String(value); }
  };
}

function zeros(extra) {
  return Object.assign({
    wishCount: 0,
    ownedCount: 0,
    themedCount: 0,
    setPct: 0,
    setComplete: false,
    dexOwned: 0,
    streak: 0,
    valueTotal: 0,
    imported: false,
    watchCount: 0
  }, extra || {});
}

function byId(model, id) {
  const item = model.items.find(row => row.id === id);
  assert.ok(item, id);
  return item;
}

const twelve = Milestones.evaluate(zeros({ wishCount: 12 }));
assert.equal(twelve.measures.wish, 12);
assert.equal(byId(twelve, "wish-10").earned, true);
assert.equal(byId(twelve, "wish-50").earned, false);
assert.equal(twelve.next.id, "wish-50");
assert.equal(twelve.next.label, "12 of 50 on your wishlist");
const shelf = Milestones.markup(twelve);
assert.match(shelf, /role="progressbar"/);
assert.match(shelf, /aria-valuemin="0"/);
assert.match(shelf, /aria-valuenow="12"/);
assert.match(shelf, /aria-valuemax="50"/);
assert.match(shelf, /aria-valuetext="12 of 50 on your wishlist"/);
assert.match(shelf, /aria-label="Earned milestones"/);
assert.equal(shelf.includes("NaN"), false);
assert.equal(/\$0(?:\.00)?\b/.test(shelf), false);

assert.deepEqual(Milestones.WISH_TIERS, [10, 50, 100, 250]);
assert.deepEqual(Milestones.OWNED_TIERS, [10, 50, 100, 250]);
const owned = Milestones.evaluate(zeros({ ownedCount: 100 }));
assert.equal(byId(owned, "owned-10").earned, true);
assert.equal(byId(owned, "owned-50").earned, true);
assert.equal(byId(owned, "owned-100").earned, true);
assert.equal(byId(owned, "owned-250").earned, false);
assert.equal(owned.next.label, "100 of 250 cards owned");

const dupes = Milestones.evaluate({
  wishIds: [{ id: "base1-4" }, { id: "base1-4" }, { id: "base1-25" }, { id: "" }, null],
  ownedIds: ["base1-4", "base1-4", "base1-2"]
});
assert.equal(dupes.measures.wish, 2);
assert.equal(dupes.measures.owned, 2);

const cards = {};
for (let i = 1; i <= 4; i++) cards["base1-" + i] = { name: "Card " + i };
const halfway = Milestones.evaluate({
  cards: cards,
  ownedIds: ["base1-1", "base1-2"],
  wishIds: ["base1-3"],
  wishCount: 1,
  ownedCount: 2
});
const direct = Progress.progress(
  ["base1-1", "base1-2", "base1-3", "base1-4"].map(id => ({ id: id, name: cards[id].name })),
  ["base1-1", "base1-2"],
  ["base1-3"]
);
assert.equal(halfway.measures.setPct, direct.pct);
assert.equal(direct.pct, 50);
assert.equal(halfway.measures.setComplete, false);
assert.equal(byId(halfway, "set-25").earned, true);
assert.equal(byId(halfway, "set-50").earned, true);
assert.equal(byId(halfway, "set-75").earned, false);
assert.equal(byId(halfway, "set-complete").earned, false);

const fullSet = Milestones.evaluate({
  cards: cards,
  ownedIds: ["base1-1", "base1-2", "base1-3", "base1-4"],
  wishIds: [],
  wishCount: 0,
  ownedCount: 4
});
assert.equal(fullSet.measures.setComplete, true);
assert.equal(byId(fullSet, "set-complete").earned, true);
assert.equal(byId(fullSet, "set-75").earned, true);

const entries = [];
for (let i = 1; i <= 8; i++) {
  entries.push({ name: "Mon " + i, dex: i, gen: 1, genName: "Kanto", ids: ["mon-" + i] });
}
const dexOwned = ["mon-1", "mon-2"];
const dexModel = Milestones.evaluate({
  dexEntries: entries,
  ownedIds: dexOwned,
  wishIds: [],
  wishCount: 0,
  ownedCount: 2
});
const collected = Dex.collection(entries, dexOwned, []);
assert.equal(dexModel.measures.dexOwned, collected.overall.owned);
assert.equal(collected.overall.owned, 2);
assert.deepEqual(dexModel.measures.dexMarks, Dex.marksReached(collected.overall.owned, collected.overall.total));
assert.deepEqual(dexModel.measures.dexMarks, [25]);
assert.equal(byId(dexModel, "dex-10").earned, false);
assert.equal(byId(dexModel, "dex-pct-25").earned, true);
assert.equal(byId(dexModel, "dex-pct-50").earned, false);
assert.equal(byId(dexModel, "dex-pct-25").label, "2 of 2 species for 25% of the Pokédex");

const today = "2026-12-17";
const live = { current: 6, best: 6, lastPlayed: "2026-12-16" };
const streak = Milestones.evaluate(zeros({ daily: live, streak: null, today: today }));
const visible = Daily.visibleStreak(live, today);
assert.equal(streak.measures.streak, Math.max(visible.best, visible.current));
assert.equal(streak.measures.streak, 6);
assert.equal(byId(streak, "streak-3").earned, true);
assert.equal(byId(streak, "streak-7").earned, false);

const lapsed = { current: 14, best: 14, lastPlayed: "2026-12-01" };
const kept = Milestones.evaluate(zeros({ daily: lapsed, streak: null, today: today }));
const lapsedView = Daily.visibleStreak(lapsed, today);
assert.equal(lapsedView.current, 0);
assert.equal(kept.measures.streak, 14);
assert.equal(byId(kept, "streak-14").earned, true);
assert.equal(byId(kept, "streak-30").earned, false);

const themed = Milestones.evaluate(zeros({
  themedCount: null,
  binders: [
    { id: "plain", name: "Pile", theme: { kind: "none" } },
    { id: "pika", name: "Pikas", theme: { kind: "name", name: "Pikachu" } }
  ]
}));
assert.equal(themed.measures.themed, 1);
assert.equal(byId(themed, "binder-theme").earned, true);
assert.equal(byId(themed, "binder-theme").label, "Create your first themed binder");
assert.equal(byId(themed, "binder-theme").done, "Created your first themed binder");
assert.equal(byId(themed, "import-first").done, "Imported a collection");
assert.equal(byId(themed, "watch-first").done, "Started a price watch");
assert.equal(byId(themed, "set-complete").done, "Finished your first set");
const plain = Milestones.evaluate(zeros({ themedCount: null, binders: [{ id: "plain", name: "Pile", theme: { kind: "none" } }] }));
assert.equal(plain.measures.themed, 0);
assert.equal(byId(plain, "binder-theme").earned, false);

assert.equal(Milestones.sumPrices([10, NaN, 0, 0.004, 0.005, 0.009, Infinity, -4, "nope", null, 5.5]), 15.5);
assert.equal(Milestones.sumPrices([0.005, 0.009]), 0);
assert.equal(Milestones.sumPrices([NaN, 0, Infinity]), 0);
assert.equal(Milestones.finitePrice(NaN), null);
assert.equal(Milestones.finitePrice(0), null);
assert.equal(Milestones.finitePrice(0.004), null);
assert.equal(Milestones.finitePrice(0.005), null);
assert.equal(Milestones.finitePrice(0.009), null);
assert.equal(Milestones.finitePrice("12.5"), 12.5);

const priced = {
  "base1-4": {
    name: "Charizard",
    history: [
      { d: "2026/10/01", v: "normal", m: NaN },
      { d: "2026/10/01", v: "normal", m: 0 },
      { d: "2026/10/01", v: "holofoil", m: 40 }
    ]
  },
  "base1-2": { name: "Bulk", history: [{ d: "2026/10/01", v: "normal", m: 0 }, { d: "2026/10/01", v: "normal", m: NaN }] },
  "tiny-1": { name: "Speck", history: [{ d: "2026/10/01", v: "normal", m: 0.004 }] },
  "bad-1": { name: "Nope", history: [{ d: "2026/10/01", v: "normal", m: Infinity }] }
};
const portfolio = Value.build({
  cards: priced,
  ownedIds: ["base1-4", "base1-2", "tiny-1", "bad-1"],
  wishIds: []
});
assert.equal(portfolio.owned.total, 40);
const valued = Milestones.evaluate({
  cards: priced,
  ownedIds: ["base1-4", "base1-2", "tiny-1", "bad-1"],
  wishIds: [],
  wishCount: 0,
  ownedCount: 4,
  valuePrices: [10, NaN, 0, 0.004, Infinity, -4, 5.5]
});
assert.equal(valued.measures.value, 15.5);
assert.equal(byId(valued, "value-25").earned, false);
const fromCatalog = Milestones.evaluate({
  cards: priced,
  ownedIds: ["base1-4", "base1-2", "tiny-1", "bad-1"],
  wishIds: [],
  wishCount: 0,
  ownedCount: 4
});
const subcent = {
  "mix-1": {
    name: "Mixed",
    history: [
      { d: "2026/10/01", v: "normal", m: 0.005 },
      { d: "2026/10/01", v: "holofoil", m: 12.34 }
    ]
  },
  "cent-1": {
    name: "Specks",
    history: [
      { d: "2026/10/01", v: "normal", m: 0.005 },
      { d: "2026/10/02", v: "normal", m: 0.009 }
    ]
  }
};
const mixedValue = Milestones.evaluate({
  cards: subcent,
  ownedIds: ["mix-1", "cent-1"],
  wishIds: [],
  wishCount: 0,
  ownedCount: 2
});
assert.equal(mixedValue.measures.value, 12.34);
assert.equal(byId(mixedValue, "value-25").earned, false);
assert.equal(byId(mixedValue, "value-25").label, "$12.34 of $25");
assert.equal(/\$0\.01\b/.test(Milestones.markup(mixedValue)), false);
const onlySubcent = Milestones.evaluate({
  cards: { "cent-1": subcent["cent-1"] },
  ownedIds: ["cent-1"],
  wishIds: [],
  wishCount: 0,
  ownedCount: 1
});
assert.equal(onlySubcent.measures.value, 0);
assert.equal(/\$0\.01\b/.test(Milestones.markup(onlySubcent)), false);

assert.equal(fromCatalog.measures.value, 40);
assert.equal(byId(fromCatalog, "value-25").earned, true);
assert.equal(byId(fromCatalog, "value-100").earned, false);
assert.equal(byId(fromCatalog, "value-100").label, "$40.00 of $100");
const valueShelf = Milestones.markup(fromCatalog);
assert.equal(valueShelf.includes("NaN"), false);
assert.equal(/\$0(?:\.00)?\b/.test(valueShelf), false);

const quiet = Milestones.markup(Milestones.evaluate(zeros()));
assert.equal(/\$0(?:\.00)?\b/.test(quiet), false);
assert.equal(quiet.includes("NaN"), false);
assert.match(quiet, /0 of 10 on your wishlist/);

function bigSnapshot(extra) {
  return Milestones.evaluate(Object.assign({
    wishCount: 80,
    ownedCount: 40,
    themedCount: 1,
    setPct: 100,
    setComplete: true,
    dexOwned: 25,
    dexTotal: 100,
    streak: 14,
    valueTotal: 600,
    imported: true,
    watchCount: 2
  }, extra || {}));
}

const store = memory();
const first = Milestones.reconcile(store, bigSnapshot({ valueTotal: null }));
assert.equal(first.celebrate.length, 0);
assert.equal(first.bootstrapped, true);
assert.equal(first.state.boot.wish, true);
assert.equal(first.state.boot.owned, true);
assert.equal(first.state.boot.value, false);
assert.ok(first.state.seen.includes("wish-50"));
assert.ok(first.state.seen.includes("wish-10"));
assert.ok(first.state.seen.includes("owned-10"));
assert.ok(first.state.seen.includes("set-complete"));
assert.ok(first.state.seen.includes("streak-7"));
assert.ok(first.state.seen.includes("import-first"));
assert.ok(first.state.seen.includes("watch-first"));
assert.equal(first.state.seen.includes("value-500"), false);
assert.equal(Milestones.reconcile(store, bigSnapshot({ valueTotal: null })).celebrate.length, 0);

const pricedLater = Milestones.reconcile(store, bigSnapshot({ valueTotal: 600 }));
assert.equal(pricedLater.celebrate.length, 0, "first look at collection value stays quiet");
assert.equal(pricedLater.state.boot.value, true);
assert.ok(pricedLater.state.seen.includes("value-500"));
assert.equal(pricedLater.state.seen.includes("value-1000"), false);

const crossed = Milestones.reconcile(store, bigSnapshot({ valueTotal: 1200 }));
assert.deepEqual(crossed.celebrate.map(item => item.id), ["value-1000"]);
assert.equal(new Set(crossed.celebrate.map(item => item.group)).size, crossed.celebrate.length);

const jumpStore = memory();
Milestones.reconcile(jumpStore, zeros());
const jumped = Milestones.reconcile(jumpStore, zeros({ wishCount: 120, ownedCount: 10 }));
const jumpIds = jumped.celebrate.map(item => item.id);
assert.deepEqual(jumpIds, ["wish-100", "owned-10"]);
assert.ok(jumped.state.seen.includes("wish-10"));
assert.ok(jumped.state.seen.includes("wish-50"));
assert.ok(jumped.state.seen.includes("wish-100"));
assert.equal(jumped.state.seen.includes("wish-250"), false);
assert.equal(new Set(jumpIds).size, jumpIds.length);

function quietCorrupt(raw) {
  const bag = memory();
  bag.setItem(Milestones.KEY, raw);
  const result = Milestones.reconcile(bag, bigSnapshot());
  assert.equal(result.celebrate.length, 0, raw);
  const saved = JSON.parse(bag.getItem(Milestones.KEY));
  assert.equal(saved.v, 1);
  assert.equal(saved.boot.wish, true);
  assert.ok(saved.seen.includes("wish-50"));
  assert.equal(saved.seen.includes("NaN"), false);
}

["{", "[]", "null", "nope", JSON.stringify({ v: 2, boot: { wish: true }, seen: [] }), JSON.stringify({ v: 1, seen: ["wish-10"] }), JSON.stringify({ v: 1, boot: "yes", seen: [] }), JSON.stringify({ v: 1, boot: { wish: true }, seen: "wish-10" })].forEach(quietCorrupt);

const snapStore = memory({
  binderhuntWish: JSON.stringify([{ id: "base1-4" }, { id: "base1-4" }, { id: "  " }]),
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["base1-4", "base1-2", "base1-2"] }),
  "bh.binders.v1": JSON.stringify({ discoveryId: "", binders: [{ id: "b1", name: "Types", theme: { kind: "type", type: "Fire" }, cards: [] }] }),
  "bh.daily.v1": JSON.stringify({ v: 1, current: 3, best: 3, lastPlayed: "2026-12-16" }),
  "bh.pricewatch.v1": JSON.stringify({ v: 1, cards: { "base1-4": { at: Date.UTC(2026, 11, 1), price: NaN }, "bad": { price: 10 } } }),
  "bh.import.undo.v1": JSON.stringify({ v: 1, dest: "owned", ids: ["base1-4"], sets: {} })
});
const snap = Milestones.readSnapshot(snapStore, { today: "2026-12-17" });
assert.equal(snap.measures.wish, 1);
assert.equal(snap.measures.owned, 2);
assert.equal(snap.measures.themed, 1);
assert.equal(snap.measures.streak, 3);
assert.equal(snap.measures.imported, true);
assert.equal(snap.measures.watches, 1);
assert.equal(byId(snap, "import-first").earned, true);
assert.equal(byId(snap, "watch-first").earned, true);
assert.equal(byId(snap, "streak-3").earned, true);

const unknown = Milestones.evaluate({ wishCount: 4, ownedCount: 1 });
assert.equal(unknown.measures.value, null);
assert.equal(byId(unknown, "value-25").known, false);
assert.equal(byId(unknown, "value-25").earned, false);
assert.equal(unknown.pending, true);

const fullShelf = Milestones.evaluate(zeros({
  ownedCount: 10,
  valueTotal: 27.85,
  setPct: 100,
  setComplete: true,
  dexOwned: 10
}));
const thinShelf = Milestones.evaluate({
  wishCount: 12,
  ownedCount: 10,
  themedCount: 0,
  streak: 0,
  imported: false,
  watchCount: 0
});
assert.equal(thinShelf.measures.value, null);
assert.equal(thinShelf.measures.setPct, null);
assert.equal(thinShelf.measures.dexOwned, null);
const held = Milestones.keepShelf(fullShelf, thinShelf);
assert.equal(held.measures.value, 27.85);
assert.equal(held.measures.setComplete, true);
assert.equal(held.measures.dexOwned, 10);
assert.equal(byId(held, "value-25").earned, true);
assert.equal(byId(held, "set-complete").earned, true);
assert.equal(byId(held, "dex-10").earned, true);
assert.equal(byId(held, "wish-10").earned, true);
assert.match(Milestones.markup(held), /Worth \$25/);
assert.doesNotMatch(app, /noteMilestonesLater|lite:\s*true/);

console.log("milestones checks passed");

const { spawn } = await import("node:child_process");
const { existsSync } = await import("node:fs");
const { setTimeout: sleep } = await import("node:timers/promises");
const PORT = 8911;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
for (let i = 0; i < 50; i++) {
  try {
    const res = await fetch("http://127.0.0.1:" + PORT + "/index.html", { signal: AbortSignal.timeout(500) });
    if (res.ok) break;
  } catch (e) {}
  await sleep(100);
  if (i === 49) {
    server.kill();
    throw new Error("milestone page did not start");
  }
}
const names = ["Bulbasaur", "Ivysaur", "Venusaur", "Charmander", "Charmeleon", "Charizard", "Squirtle", "Wartortle", "Blastoise", "Pikachu"];
const ids = names.map((name, index) => "tinyset-" + (index + 1));
const boot = `(() => {
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true, skipped:true}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false, haptics:false, reduce:"on", currency:"USD"}));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"", rarities:[], era:"", type:"", names:[], min:null, max:null, pricePreset:"", graded:false}));
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"", binders:[]}));
  localStorage.setItem("binderhuntWish", "[]");
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1, ids:${JSON.stringify(ids)}, sets:{}, celebrated:[], seeded:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({v:1, current:0, best:0, lastPlayed:"", days:{}}));
})();`;
const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(25000);
  await page.addInitScript(boot);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof showTab === "function" && window.BinderMilestonesUI && typeof scrydex !== "undefined" && scrydex.ready);
  await page.evaluate((species) => {
    const prompt = document.getElementById("dropPrompt");
    if (prompt) prompt.hidden = true;
    const onboard = document.getElementById("onboard");
    if (onboard) onboard.hidden = true;
    const shell = document.getElementById("shell");
    if (shell) shell.removeAttribute("inert");
    if (!scrydex.cards) scrydex.cards = {};
    species.forEach((name, index) => {
      scrydex.cards["tinyset-" + (index + 1)] = {
        name: name,
        history: [{ d: "2026/10/01", v: "normal", m: 2.785 }]
      };
    });
    scrydex.ready = true;
    showTab("value");
  }, names);
  await page.waitForFunction(() => {
    const host = document.getElementById("milestoneHost");
    return host && host.innerText.includes("Worth $25");
  });
  await page.evaluate(() => { applyScrydex(); });
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 50)));
  const shelf = await page.evaluate(() => document.getElementById("milestoneHost").innerText);
  assert.match(shelf, /Worth \$25/);
  assert.match(shelf, /Set complete|Set 25%/);
  assert.match(shelf, /10 species/);
  assert.doesNotMatch(shelf, /Your shelf is clear/);
  console.log("value shelf survives applyScrydex");
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
