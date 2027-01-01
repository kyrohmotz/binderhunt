// 2027 collector goals: progress math, corrupt storage, and the January
// Hunt prompt gate. Uses cached files only.
// Run: npx -y node@22 scripts/test_goals.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/raw-price.js"));
require(resolve(root, "js/browse.js"));
require(resolve(root, "js/set-progress.js"));
require(resolve(root, "js/chase.js"));
require(resolve(root, "js/value.js"));
require(resolve(root, "js/budget.js"));
const Goals = require(resolve(root, "js/goals.js"));
const Budget = require(resolve(root, "js/budget.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/goals.js"), "utf8");
const ui = readFileSync(resolve(root, "js/goals-ui.js"), "utf8");
const css = readFileSync(resolve(root, "css/goals.css"), "utf8");
const valueUi = readFileSync(resolve(root, "js/value-ui.js"), "utf8");
const welcome = readFileSync(resolve(root, "js/welcome-back.js"), "utf8");

assert.match(sw, /const VERSION = "bh-50"/);
for (const file of ["js/goals.js", "js/goals-ui.js", "css/goals.css"]) {
  assert.match(sw, new RegExp(file.replace(/[.]/g, "\\.")), file);
}
assert.equal(html.includes("js/goals.js"), false, "goals stay out of the first script list");
assert.equal(html.includes("js/goals-ui.js"), false, "goals ui stays off the first paint");
assert.equal(html.includes("css/goals.css"), false, "goals css stays off the first paint");
assert.match(app, /js\/goals\.js/);
assert.match(app, /js\/goals-ui\.js/);
assert.match(app, /css\/goals\.css/);
assert.match(app, /scheduleGoals/);
assert.match(app, /ensureGoals/);
assert.match(valueUi, /id="goalsHost"/);
assert.match(valueUi, /BinderGoalsUI/);
assert.match(welcome, /Goals\.digestLine/);
assert.match(ui, /role="progressbar"/);
assert.match(ui, /aria-valuenow/);
assert.match(ui, /aria-modal/);
assert.match(ui, /Set your 2027 goals/);
assert.match(css, /max-height:64px/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(css, /focus-visible/);
assert.match(css, /min-height:44px/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|fetch\(/);
assert.equal(Goals.KEY, "bh.goals.v1");
assert.equal(Goals.MAX, 3);
assert.equal(Goals.YEAR, 2027);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));
const dataDiff = spawnSync("git", ["diff", "--exit-code", "main", "--", "data"], { cwd: root, encoding: "utf8" });
assert.equal(dataDiff.status, 0, "data files changed\n" + (dataDiff.stdout || dataDiff.stderr || ""));
const syncDiff = spawnSync("git", ["diff", "--exit-code", "main", "--", "scripts/sync_scrydex.py", ".github/workflows"], { cwd: root, encoding: "utf8" });
assert.equal(syncDiff.status, 0, "sync or workflow files changed\n" + (syncDiff.stdout || syncDiff.stderr || ""));

function memory(seed) {
  const bag = new Map(Object.entries(seed || {}));
  return {
    getItem(key) { return bag.has(key) ? bag.get(key) : null; },
    setItem(key, value) { bag.set(String(key), String(value)); },
    removeItem(key) { bag.delete(key); }
  };
}

function history(variant, price) {
  return [{ d: "2026/12/20", v: variant, m: price }];
}

const cards = {
  "swsh7-1": { name: "Weedle", history: history("normal", 0.25) },
  "swsh7-2": { name: "Kakuna", history: history("normal", 0.4) },
  "swsh7-3": { name: "Beedrill", history: history("holofoil", 12.5) },
  "swsh7-4": { name: "Pikachu", history: history("normal", 3.2) },
  "base1-4": { name: "Charizard", history: history("holofoil", 400) },
  "base1-58": { name: "Pikachu", history: history("normal", 8) },
  "sv3-25": { name: "Pikachu", illustrator: "Mitsuhiro Arita", history: history("normal", 1.1) },
  "odd-1": { name: "Unpriced Odd", history: [{ d: "2026/12/20", v: "normal", m: 0 }] }
};

assert.equal(Goals.moneyText(NaN), "");
assert.equal(Goals.moneyText(0), "");
assert.equal(Goals.moneyText(null), "");
assert.equal(Goals.moneyText(undefined), "");
assert.equal(Goals.compactMoney(0), "");
assert.equal(Goals.safeText("NaN"), "");
assert.equal(Goals.safeText("$0.00"), "");
assert.equal(Goals.safeText("undefined"), "");
assert.ok(Goals.moneyText(84.2).includes("84.20"));

const blank = Goals.read(memory());
assert.deepEqual(blank.goals, []);
assert.equal(Goals.read(memory({ "bh.goals.v1": "{nope" })).goals.length, 0, "corrupt JSON stays empty");
assert.equal(Goals.read(memory({ "bh.goals.v1": "[]" })).goals.length, 0, "an array is not a goals record");
assert.equal(Goals.read(memory({ "bh.goals.v1": JSON.stringify({ v: 2, goals: [{ id: "g1", type: "owned", target: 25 }] }) })).goals.length, 0, "the wrong version is ignored");
assert.equal(Goals.parse({ v: 1, goals: [{ id: "g1", type: "owned", target: 25 }, { id: "bad" }, null] }).goals.length, 1);
assert.equal(Goals.parse({ v: 1, goals: [
  { id: "a", type: "owned", target: 25 },
  { id: "b", type: "owned", target: 50 },
  { id: "c", type: "owned", target: 100 },
  { id: "d", type: "owned", target: 10 }
] }).goals.length, 3, "a fourth stored goal is dropped");

const store = memory();
const added = Goals.addGoal(store, { type: "owned", target: 25 }, 10);
assert.equal(added.ok, true);
assert.equal(Goals.read(store).goals.length, 1);
Goals.addGoal(store, { type: "value", target: 100 }, 11);
Goals.addGoal(store, { type: "budget" }, 12);
const full = Goals.addGoal(store, { type: "owned", target: 50 }, 13);
assert.equal(full.ok, false);
assert.equal(full.reason, "full");
assert.equal(Goals.read(store).goals.length, 3);

const ownedStore = memory({
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["swsh7-1", "swsh7-2", "swsh7-4"] })
});
Goals.addGoal(ownedStore, { type: "owned", target: 5 }, 20);
const ownedModel = Goals.evaluate(Goals.read(ownedStore).goals[0], {
  storage: ownedStore,
  cards,
  ownedIds: ["swsh7-1", "swsh7-2", "swsh7-4"],
  now: new Date(2027, 0, 8)
});
assert.equal(ownedModel.current, 3);
assert.equal(ownedModel.target, 5);
assert.equal(ownedModel.pct, 60);
assert.equal(ownedModel.complete, false);
assert.equal(ownedModel.remainingLine, "2 cards to go");
assert.doesNotMatch(JSON.stringify(ownedModel), /NaN|undefined|\$0/);

const doneOwned = Goals.evaluate({ id: "g", type: "owned", target: 2 }, {
  ownedIds: ["swsh7-1", "swsh7-2"],
  cards,
  now: new Date(2027, 0, 8)
});
assert.equal(doneOwned.complete, true);
assert.equal(doneOwned.pct, 100);

const setStore = memory();
Goals.addGoal(setStore, { type: "set", setId: "swsh7", setName: "Evolving Skies" }, 30);
const setModel = Goals.evaluate(Goals.read(setStore).goals[0], {
  storage: setStore,
  cards,
  ownedIds: ["swsh7-1"],
  wishIds: [],
  setNames: { swsh7: "Evolving Skies" },
  now: new Date(2027, 0, 8)
});
assert.equal(setModel.current, 1);
assert.equal(setModel.target, 4);
assert.equal(setModel.complete, false);
assert.match(setModel.remainingLine, /to finish Evolving Skies/);
assert.ok(setModel.next && setModel.next.id, "a cheapest next card is suggested");
assert.equal(setModel.next.id, "swsh7-2", "Kakuna is the cheapest priced missing card");
assert.ok(Goals.moneyText(setModel.next.price));
assert.doesNotMatch(setModel.remainingLine, /NaN|undefined|\$0/);

const chaseStore = memory({
  "bh.chase.v1": JSON.stringify({ v: 1, pins: [{ type: "pokemon", key: "pikachu", name: "Pikachu", pinnedAt: 1 }] })
});
assert.equal(Goals.listPins(chaseStore)[0].name, "Pikachu");
Goals.addGoal(chaseStore, { type: "chase", chaseType: "pokemon", name: "Pikachu", key: "pikachu" }, 40);
const chaseModel = Goals.evaluate(Goals.read(chaseStore).goals[0], {
  storage: chaseStore,
  cards,
  ownedIds: ["swsh7-4"],
  wishIds: [],
  now: new Date(2027, 0, 8)
});
assert.ok(chaseModel.target >= 2, "Pikachu chase counts cached Pikachu cards");
assert.equal(chaseModel.current, 1);
assert.ok(chaseModel.next && chaseModel.next.id);
assert.doesNotMatch(JSON.stringify(chaseModel), /NaN|undefined|\$0(?:\.00)?/);

const valueModel = Goals.evaluate({ id: "v", type: "value", target: 50 }, {
  cards,
  ownedIds: ["swsh7-1", "swsh7-4"],
  now: new Date(2027, 0, 8)
});
assert.ok(valueModel.current >= 3);
assert.equal(valueModel.complete, false);
assert.match(valueModel.remainingLine, /to reach/);
assert.doesNotMatch(valueModel.remainingLine, /NaN|undefined|\$0/);

const unpricedValue = Goals.evaluate({ id: "v2", type: "value", target: 50 }, {
  cards: { "odd-1": cards["odd-1"] },
  ownedIds: ["odd-1"],
  now: new Date(2027, 0, 8)
});
assert.equal(unpricedValue.progressLabel, "No price yet");
assert.equal(unpricedValue.remainingLine, "No price yet for this collection.");
assert.doesNotMatch(JSON.stringify(unpricedValue), /NaN|undefined|\$0/);

const budgetStore = memory();
const jan = new Date(2027, 0, 12);
Budget.setBudget(budgetStore, 40, jan);
Goals.addGoal(budgetStore, { type: "budget" }, 50);
const budgetModel = Goals.evaluate(Goals.read(budgetStore).goals[0], {
  storage: budgetStore,
  cards,
  ownedIds: [],
  now: jan
});
assert.equal(budgetModel.needsBudget, false);
assert.equal(budgetModel.monthsOn, 1);
assert.match(budgetModel.progressLabel, /on budget so far this year/);
assert.doesNotMatch(JSON.stringify(budgetModel), /NaN|undefined/);

const noBudget = Goals.evaluate({ id: "b", type: "budget" }, {
  storage: memory(),
  now: jan
});
assert.equal(noBudget.needsBudget, true);
assert.match(noBudget.remainingLine, /Set a monthly budget/);

const removeStore = memory();
const first = Goals.addGoal(removeStore, { type: "owned", target: 25 }, 60);
Goals.removeGoal(removeStore, first.goal.id);
assert.equal(Goals.read(removeStore).goals.length, 0);
const restored = Goals.undo(removeStore);
assert.equal(restored.ok, true);
assert.equal(Goals.read(removeStore).goals.length, 1);

const janNoon = new Date(2027, 0, 15, 12, 0, 0);
assert.equal(Goals.isJanuary(janNoon), true);
assert.equal(Goals.isJanuary(new Date(2027, 1, 1)), false);
assert.equal(Goals.isJanuary(new Date(2026, 0, 15)), false);
assert.equal(Goals.shouldShowPrompt({ storage: memory(), now: janNoon }), true);
assert.equal(Goals.shouldShowPrompt({ storage: memory(), now: new Date(2027, 1, 2) }), false, "February hides the January prompt");
assert.equal(Goals.shouldShowPrompt({ storage: memory(), now: janNoon, firstVisit: true }), false, "first visit stays with onboarding");
assert.equal(Goals.shouldShowPrompt({ storage: memory(), now: janNoon, onboardThisVisit: true }), false, "the prompt does not share a visit with onboarding");
assert.equal(Goals.shouldShowPrompt({ storage: memory(), now: janNoon, onboardBusy: true }), false);
const dismissed = memory();
Goals.dismissPrompt(dismissed);
assert.equal(Goals.shouldShowPrompt({ storage: dismissed, now: janNoon }), false, "a dismissed prompt stays gone");
const already = memory();
Goals.addGoal(already, { type: "owned", target: 25 }, 70);
assert.equal(Goals.shouldShowPrompt({ storage: already, now: janNoon }), false, "saved goals hide the setup prompt");
assert.equal(Goals.shouldShowPrompt({ storage: memory({ "bh.goals.v1": "{bad" }), now: janNoon }), true, "corrupt storage does not block the prompt");

const digestStore = memory();
Goals.addGoal(digestStore, { type: "owned", target: 10 }, 80);
Goals.rememberDigest(digestStore, { ownedIds: ["swsh7-1"], cards, now: janNoon });
assert.equal(Goals.digestLine(digestStore, { ownedIds: ["swsh7-1"], cards, now: janNoon }), null);
const line = Goals.digestLine(digestStore, { ownedIds: ["swsh7-1", "swsh7-2"], cards, now: janNoon });
assert.ok(line && line.kind === "goal");
assert.match(line.text, /2027 goal/);
assert.doesNotMatch(line.text, /NaN|undefined|\$0/);

console.log("ok goals");
