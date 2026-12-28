// Start your hunt first-visit onboarding. Favorites bias the deck, era and
// budget reuse the swipe filters, and bh.onboard.v1 remembers skip or finish.
// Run: npx -y node@22 scripts/test_onboard.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Onboard = require(resolve(root, "js/onboard.js"));
const Ux = require(resolve(root, "js/filter-ux.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const css = readFileSync(resolve(root, "css/onboard.css"), "utf8");
const source = readFileSync(resolve(root, "js/onboard.js"), "utf8");

assert.match(sw, /const VERSION = "bh-42"/);
assert.match(sw, /"js\/onboard\.js"/);
assert.match(sw, /"css\/onboard\.css"/);
assert.equal(html.includes("js/onboard.js"), false, "onboarding stays out of the first script list");
assert.equal(html.includes("css/onboard.css"), false, "onboarding css loads on a first visit or retune");
assert.match(app, /bh\.onboard\.v1/);
assert.match(app, /js\/onboard\.js/);
assert.match(app, /css\/onboard\.css/);
assert.match(app, /Retune my hunt/);
assert.match(app, /huntStorageAtOpen/);
assert.match(app, /pullFavorites/);
assert.match(source, /data\/dex\.json/);
assert.doesNotMatch(source, /scrydex\.com|api\.scrydex/i);
assert.match(css, /prefers-reduced-motion/);
assert.match(html, /id="onboard"/);
assert.match(html, /Start your hunt/);

function memory(seed) {
  const data = Object.assign({}, seed);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); }
  };
}

assert.equal(Onboard.shouldShowFirstVisit(memory()), true, "a blank browser is a first visit");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.onboard.v1": JSON.stringify({ done: true, skipped: true }) })), false, "finished onboarding never returns");
assert.equal(Onboard.shouldShowFirstVisit(memory({ binderhuntWish: JSON.stringify([{ id: "base1-4" }]) })), false, "a wishlist is a returning hunt");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.owned.v1": JSON.stringify({ v: 1, ids: ["base1-4"] }) })), false, "owned cards are a returning hunt");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.binders.v1": JSON.stringify({ binders: [{ id: "b1" }] }) })), false, "a binder is a returning hunt");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.filters.v3": JSON.stringify({ era: "vintage" }) })), false, "saved era filters are a returning hunt");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.pwa.v1": JSON.stringify({ swipes: 4 }) })), false, "swipe counts are a returning hunt");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.filters.v3": JSON.stringify({ set: "", names: [], rarities: [] }) })), true, "blank stored filters still count as a first visit");
assert.equal(Onboard.shouldShowFirstVisit(memory({ "bh.settings.v1": JSON.stringify({ sound: false }) })), true, "settings alone are not a hunt history");

assert.equal(Onboard.eraFilter("vintage"), "vintage");
assert.equal(Onboard.eraFilter("modern"), "svmega");
assert.equal(Onboard.eraFilter("any"), "");
assert.equal(Onboard.budgetMax("under5"), 5);
assert.equal(Onboard.budgetMax("under25"), 25);
assert.equal(Onboard.budgetMax("under100"), 100);
assert.equal(Onboard.budgetMax("any"), null);

const draft = Onboard.draftFilters({ eraChoice: "vintage", budgetChoice: "under25" });
assert.equal(draft.era, "vintage");
assert.equal(draft.max, 25);
assert.deepEqual(draft.names, [], "favorites do not become a hard name filter");
assert.equal(draft.pricePreset, "");

let picks = [];
picks = Onboard.toggleFavorite(picks, "Pikachu");
picks = Onboard.toggleFavorite(picks, "Charizard");
picks = Onboard.toggleFavorite(picks, "Eevee");
picks = Onboard.toggleFavorite(picks, "Gengar");
assert.deepEqual(picks, ["Pikachu", "Charizard", "Eevee"], "a fourth favorite is ignored");
picks = Onboard.toggleFavorite(picks, "Charizard");
assert.deepEqual(picks, ["Pikachu", "Eevee"]);

const species = ["Pikachu", "Charizard", "Mewtwo", "Bulbasaur"];
assert.deepEqual(Onboard.searchSpecies("char", species), ["Charizard"]);
const popular = Onboard.popularFromCache(species, ["Pikachu", "Charizard ex", "Mewtwo"]);
assert.ok(popular.includes("Pikachu"));
assert.ok(popular.includes("Charizard"));
assert.equal(popular.includes("Bulbasaur"), false);

assert.equal(Onboard.favoriteNames({ done: true, skipped: false, favorites: ["Pikachu", "Mew", "Eevee", "Gengar"] }).length, 3);
assert.deepEqual(Onboard.favoriteNames({ done: true, skipped: true, favorites: ["Pikachu"] }), []);

const cheap = { id: "a", name: "Pikachu", setId: "base1", rarity: "Common", types: ["Lightning"], price: 2, artist: "A", graded: false };
const modern = { id: "b", name: "Miraidon", setId: "sv01", rarity: "Rare", types: ["Lightning"], price: 3, artist: "A", graded: false };
const pricey = { id: "c", name: "Charizard", setId: "base1", rarity: "Rare", types: ["Fire"], price: 400, artist: "A", graded: false };
const cards = [cheap, modern, pricey, { id: "d", name: "Eevee", setId: "sv03", rarity: "Common", price: 1, artist: "A", graded: false }];
const tight = Ux.sanitizeFilters({ era: "vintage", max: 5 });
const counted = Ux.countCards(cards, tight, { closed: true });
assert.equal(counted.passes, 1, "vintage under $5 keeps the cheap vintage card");
const planned = Onboard.planLoosen(
  [{ id: "x", name: "Mew", setId: "sv01", rarity: "Rare", price: 80, artist: "A", graded: false }],
  Ux.sanitizeFilters({ era: "vintage", max: 5 }),
  Ux
);
assert.ok(planned.loosened.length >= 1, "a dry combo loosens a tight filter");
assert.ok(planned.passes >= 1, "loosening restores at least one cached card");
assert.equal(Onboard.tooFew(0), true);
assert.equal(Onboard.tooFew(12), false);
assert.equal(Ux.matchLabel(0), "0 cards match");
assert.doesNotMatch(Ux.matchLabel(0), /NaN|\$0/);

const PORT = 8871;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pw = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pw("playwright-core");

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const problems = [];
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

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});

async function openPage(width, height, boot) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(20000);
  page.on("pageerror", err => errors.push(String(err && err.message || err).split("\n")[0]));
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text) errors.push(text.split("\n")[0]);
  });
  page.on("request", req => {
    if (/scrydex\.com/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
  });
  if (boot) await page.addInitScript(boot);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  return { context, page, errors };
}

{
  const { context, page, errors } = await openPage(390, 844);
  await page.waitForSelector("#onboard:not([hidden])");
  note(await page.locator("#onboardTitle").innerText() === "Start your hunt", "first visit opens Start your hunt");
  note(await page.locator("#onboardSkip").isVisible(), "skip is on step 1");
  await page.click("[data-fav='Pikachu']");
  await page.click("[data-fav='Charizard']");
  await page.click("[data-fav='Eevee']");
  await page.click("[data-fav='Gengar']");
  const picked = await page.locator("#onboardFavCount").innerText();
  note(/3 of 3/.test(picked), "step 1 keeps at most 3 favorites", picked);
  await page.click("#onboardNext");
  await page.waitForSelector("[data-era-choice='vintage']");
  note(await page.locator("#onboardSkip").isVisible(), "skip is on step 2");
  await page.click("[data-era-choice='modern']");
  await page.click("#onboardNext");
  await page.waitForSelector("[data-budget-choice='under25']");
  note(await page.locator("#onboardSkip").isVisible(), "skip is on step 3");
  await page.click("[data-budget-choice='under25']");
  await page.waitForFunction(() => {
    const text = (document.getElementById("onboardCount") || {}).textContent || "";
    return text && !/Counting cards/.test(text) && !/NaN|\$0/.test(text);
  });
  const countText = await page.locator("#onboardCount").innerText();
  note(countText.length > 0, "final step shows a live match count", countText);
  await page.click("#onboardNext");
  await page.waitForSelector("#onboard", { state: "hidden" });
  const saved = await page.evaluate(() => ({
    onboard: JSON.parse(localStorage.getItem("bh.onboard.v1") || "null"),
    filters: JSON.parse(localStorage.getItem("bh.filters.v3") || "null")
  }));
  note(saved.onboard && saved.onboard.done === true, "finish writes bh.onboard.v1");
  note(saved.filters && saved.filters.era === "svmega", "modern maps to the SV / Mega era filter", JSON.stringify(saved.filters));
  note(saved.filters && saved.filters.max === 25, "Under $25 uses the existing max price filter", JSON.stringify(saved.filters));
  note(saved.filters && Array.isArray(saved.filters.names) && saved.filters.names.length === 0, "favorites do not hard-filter names");
  note(!errors.length, "no console errors on the first-visit phone flow", errors.slice(0, 4).join(" | "));
  await context.close();
}

{
  const { context, page, errors } = await openPage(1440, 900);
  await page.waitForSelector("#onboard:not([hidden])");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#onboard", { state: "hidden" });
  const skipped = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.onboard.v1") || "null"));
  note(skipped && skipped.done === true && skipped.skipped === true, "Escape skips and stores bh.onboard.v1");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof firstVisitHunt === "function");
  await sleep(400);
  note(await page.locator("#onboard").isHidden(), "returning visit does not reopen onboarding");
  await page.click("[data-gear]");
  await page.waitForSelector("#retakeOnboard");
  note((await page.locator("#retakeOnboard").innerText()) === "Retune my hunt", "settings can retune the hunt");
  await page.click("#retakeOnboard");
  await page.waitForSelector("#onboard:not([hidden])");
  note(await page.locator("#onboardTitle").innerText() === "Start your hunt", "retune reopens the welcome");
  note(!errors.length, "no console errors on the desktop skip and retune flow", errors.slice(0, 4).join(" | "));
  await context.close();
}

async function assertHuntReady(page, label) {
  await page.waitForSelector("#onboard", { state: "hidden" });
  const dropHidden = await page.locator("#dropPrompt").isHidden();
  note(dropHidden, label + " leaves Daily Drop hidden");
  await page.waitForSelector("#deck .card", { timeout: 20000 });
  await page.waitForFunction(() => {
    const save = document.getElementById("save");
    const drop = document.getElementById("dropPrompt");
    return save && !save.disabled && drop && drop.hidden && typeof blocking === "function" && !blocking();
  });
  const before = await page.evaluate(() => topCard() && topCard().card ? topCard().card.name : "");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(name => {
    const wish = JSON.parse(localStorage.getItem("binderhuntWish") || "[]");
    return wish.some(card => card && card.name === name);
  }, before);
  const after = await page.evaluate(() => ({
    dropHidden: document.getElementById("dropPrompt").hidden,
    saveDisabled: document.getElementById("save").disabled,
    wish: JSON.parse(localStorage.getItem("binderhuntWish") || "[]").map(card => card.name)
  }));
  note(after.dropHidden && !after.saveDisabled && after.wish.includes(before), label + " lands on a swipeable Hunt deck", JSON.stringify(after));
}

{
  const { context, page, errors } = await openPage(390, 844);
  await page.waitForSelector("#onboard:not([hidden])");
  note(await page.locator("#dropPrompt").isHidden(), "Daily Drop stays hidden while Start your hunt is open");
  await page.click("#onboardSkip");
  await assertHuntReady(page, "Skip on a true first visit");
  note(!errors.length, "no console errors after first-visit skip", errors.slice(0, 4).join(" | "));
  await context.close();
}

{
  const { context, page, errors } = await openPage(390, 844);
  await page.waitForSelector("#onboard:not([hidden])");
  note(await page.locator("#dropPrompt").isHidden(), "Daily Drop stays hidden before finishing onboarding");
  await page.click("#onboardNext");
  await page.waitForSelector("[data-era-choice='any']");
  await page.click("#onboardNext");
  await page.waitForSelector("[data-budget-choice='any']");
  await page.click("#onboardNext");
  await assertHuntReady(page, "Start hunting on a true first visit");
  note(!errors.length, "no console errors after first-visit finish", errors.slice(0, 4).join(" | "));
  await context.close();
}

{
  const { context, page } = await openPage(390, 844, `localStorage.setItem("binderhuntWish", JSON.stringify([{id:"base1-4",name:"Charizard"}]));`);
  await page.waitForFunction(() => typeof firstVisitHunt === "function");
  await sleep(500);
  note(await page.locator("#onboard").isHidden(), "a wishlist visit never sees onboarding");
  const loaded = await page.evaluate(() => [...document.scripts].some(script => (script.src || "").includes("js/onboard.js")));
  note(!loaded, "returning users do not load onboarding JS");
  await context.close();
}

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
} else {
  console.log("all onboard checks passed");
  await shutdown(0);
}
