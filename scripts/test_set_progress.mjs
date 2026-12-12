// Set completion uses cards already saved in data/scrydex.json and the
// wishlist / owned lists in this browser. It does not call Scrydex.
// Run: npx -y node@22 scripts/test_set_progress.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Progress = require(resolve(root, "js/set-progress.js"));
const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");

assert.match(sw, /const VERSION = "bh-33"/);
assert.match(sw, /"js\/set-progress\.js"/);
assert.match(html, /js\/set-progress\.js/);
assert.match(app, /BinderSetProgress/);
assert.match(app, /bh\.setprogress\.v1|Progress\.KEY|readPref|writePref/);
assert.equal(Progress.KEY, "bh.setprogress.v1");
assert.doesNotMatch(readFileSync(resolve(root, "js/set-progress.js"), "utf8"), /api\.scrydex\.com|tcgdex\.net/);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

const cache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const index = Progress.indexCards(cache.cards);
const base = Progress.cardsFor(index, "base1");
assert.ok(base.length >= 10, "cached Base Set cards " + base.length);
assert.ok(base.every(card => card.setId === "base1" && card.id.startsWith("base1-")));
assert.equal(Progress.cardsFor(index, "not-a-set").length, 0);

const empty = Progress.progress([], ["ghost"], ["ghost"]);
assert.deepEqual(
  { total: empty.total, owned: empty.owned, wishOnly: empty.wishOnly, pct: empty.pct, missing: empty.missing.length, complete: empty.complete },
  { total: 0, owned: 0, wishOnly: 0, pct: null, missing: 0, complete: false }
);
assert.equal(Progress.barSegments(empty), null);
assert.equal(Progress.deckState(empty, []), "unknown");
assert.equal(Number.isNaN(empty.pct), false);

const none = Progress.progress(base, [], []);
assert.equal(none.total, base.length);
assert.equal(none.owned, 0);
assert.equal(none.pct, 0);
assert.equal(none.missing.length, base.length);
assert.equal(none.complete, false);
assert.equal(Progress.deckState(none, none.missing), "deck");

const ownedAll = base.map(card => card.id);
const done = Progress.progress(base, ownedAll, ownedAll);
assert.equal(done.owned, base.length);
assert.equal(done.pct, 100);
assert.equal(done.wishOnly, 0);
assert.equal(done.missing.length, 0);
assert.equal(done.complete, true);
assert.equal(Progress.deckState(done, []), "complete");
assert.equal(Progress.deckState(done, [{ id: "still" }]), "complete");

const sample = [
  { id: "base1-4", name: "Charizard", setId: "base1", number: "4" },
  { id: "base1-2", name: "Blastoise", setId: "base1", number: "2" },
  { id: "base1-15", name: "Venusaur", setId: "base1", number: "15" },
  { id: "base1-58", name: "Pikachu", setId: "base1", number: "58" },
  { id: "base1-4", name: "Charizard duplicate", setId: "base1", number: "4" }
];
const partial = Progress.progress(sample, ["base1-4", "other-1"], ["base1-58", "base1-4"]);
assert.equal(partial.total, 4);
assert.equal(partial.owned, 1);
assert.equal(partial.wishOnly, 1);
assert.equal(partial.pct, 25);
assert.deepEqual(partial.missing.map(card => card.id), ["base1-2", "base1-15", "base1-58"]);
const seg = Progress.barSegments(partial);
assert.ok(seg && seg.owned > 0 && seg.wish > 0 && seg.owned + seg.wish <= 100);
assert.equal(seg.pct, 25);
assert.equal(Progress.deckState(partial, partial.missing), "deck");
assert.equal(Progress.deckState(partial, []), "end");

const ranked = Progress.sortClosest([
  { id: "sv01", name: "Scarlet & Violet", owned: 0, total: 3, pct: 0 },
  { id: "base1", name: "Base Set", owned: 1, total: 4, pct: 25 },
  { id: "base4", name: "Base Set 2", owned: 2, total: 2, pct: 100 },
  { id: "emptyset", name: "Empty Promo", owned: 0, total: 0, pct: null },
  { id: "zz", name: "No percent", owned: 2, total: 0, pct: null }
]);
assert.deepEqual(ranked.map(row => row.id), ["base4", "base1"]);

const mem = {
  bag: { binderhuntWish: "[]", "bh.owned.v1": "{\"v\":1}" },
  getItem(key) { return Object.prototype.hasOwnProperty.call(this.bag, key) ? this.bag[key] : null; },
  setItem(key, value) { this.bag[key] = String(value); }
};
assert.equal(Progress.readPref(mem).sort, "");
assert.equal(mem.getItem("binderhuntWish"), "[]");
const wrote = Progress.writePref(mem, "closest");
assert.equal(wrote.v, 1);
assert.equal(wrote.sort, "closest");
assert.equal(Progress.readPref(mem).sort, "closest");
assert.equal(mem.getItem("binderhuntWish"), "[]");
assert.equal(mem.getItem("bh.owned.v1"), "{\"v\":1}");
Progress.writePref(mem, "era");
assert.equal(Progress.readPref(mem).sort, "");
mem.setItem(Progress.KEY, "{");
assert.deepEqual(Progress.readPref(mem), { v: 1, sort: "" });
assert.equal(mem.getItem("binderhuntWish"), "[]");

const PORT = 8866;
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
  localStorage.setItem("bh.onboard.v1", JSON.stringify({ done:true, skipped:true }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({ set:"", rarities:[], era:"", type:"", names:[], artist:"", min:null, max:null, pricePreset:"", graded:false, gem:false }));
  localStorage.setItem("bh.settings.v1", JSON.stringify({ sound:false, haptics:false, reduce:"on", currency:"USD" }));
  localStorage.setItem("bh.owned.v1", JSON.stringify({ v:1, ids:["base1-4","base4-4","base4-2"], sets:{"base1-4":"base1","base4-4":"base4","base4-2":"base4"}, celebrated:[], seeded:true }));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.pwa.v1", JSON.stringify({ swipes:0, dismissed:true }));
  localStorage.setItem("binderhuntWish", JSON.stringify([{ id:"base1-58", name:"Pikachu", set:"Base Set", setId:"base1", number:"58" }]));
  localStorage.setItem("bh.binders.v1", JSON.stringify({ discoveryId:"", binders:[{ id:"keep", name:"Keep", color:"#E9D5C0", cards:[], theme:{ kind:"none" }, charm:"none" }] }));
})();`;

function installSets() {
  scrydexPromise = Promise.resolve();
  scrydex = { ready: true, cards: {
    "base1-4": { name: "Charizard" },
    "base1-2": { name: "Blastoise" },
    "base1-15": { name: "Venusaur" },
    "base1-58": { name: "Pikachu" },
    "base4-4": { name: "Charizard" },
    "base4-2": { name: "Blastoise" },
    "sv01-1": { name: "Sprigatito" },
    "sv01-2": { name: "Floragato" },
    "sv01-3": { name: "Meowscarada" }
  } };
  knownCardIndex = null;
  knownCardStamp = -1;
  paintedCardStamp = -1;
  meta.sets = [
    { id: "sv01", name: "Scarlet & Violet", cardCount: { official: 198, total: 258 }, releaseDate: "2023-03-31" },
    { id: "base1", name: "Base Set", cardCount: { official: 102, total: 102 }, releaseDate: "1999-01-09", logo: "https://assets.tcgdex.net/en/base/base1/logo" },
    { id: "base4", name: "Base Set 2", cardCount: { official: 130, total: 130 }, releaseDate: "2000-02-24", logo: "https://assets.tcgdex.net/en/base/base4/logo" },
    { id: "emptyset", name: "Empty Promo", cardCount: { official: 0, total: 0 } }
  ];
  meta.ready = true;
  imageless.delete("base1");
  imageless.delete("base4");
  imageless.delete("sv01");
  imageless.delete("emptyset");
  setView = null;
  browseMode = null;
  setProgressSort = "";
  showTab("sets");
}

await waitServer();
mkdirSync("/opt/cursor/artifacts", { recursive: true });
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

async function pointerSwipe(page, selector, dx, pointerType) {
  await page.evaluate(({ selector, dx, pointerType }) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error("missing " + selector);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const event = (type, cx, buttons) => el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 7, pointerType, isPrimary: true,
      clientX: cx, clientY: y, button: 0, buttons
    }));
    event("pointerdown", x, 1);
    event("pointermove", x + dx / 2, 1);
    event("pointermove", x + dx, 1);
    window.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true, cancelable: true, pointerId: 7, pointerType, clientX: x + dx, clientY: y, buttons: 1
    }));
    event("pointerup", x + dx, 0);
    window.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, cancelable: true, pointerId: 7, pointerType, clientX: x + dx, clientY: y, buttons: 0
    }));
  }, { selector, dx, pointerType });
}

const sizes = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 }
];

try {
  for (const size of sizes) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    const errors = [];
    const scrydexHits = [];
    page.on("pageerror", err => errors.push(String(err)));
    page.on("console", msg => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (/Failed to load resource|net::ERR|favicon|CORS policy|Access-Control-Allow-Origin/i.test(text)) return;
      errors.push(text);
    });
    page.on("request", req => {
      if (/api\.scrydex\.com/i.test(req.url())) scrydexHits.push(req.url());
    });
    await page.addInitScript(boot);
    await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof renderSets === "function", null, { timeout: 20000 });
    await page.evaluate(() => { scrydexPromise = Promise.resolve(); });
    await page.waitForFunction(() => meta && meta.ready, null, { timeout: 20000 });
    await page.evaluate(installSets);
    await page.waitForSelector(".set-tile .setprog", { timeout: 10000 });

    const grid = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll(".set-tile")].map(tile => {
        const bar = tile.querySelector("[role='progressbar']");
        const own = tile.querySelector(".setprog-own");
        const wish = tile.querySelector(".setprog-wish");
        return {
          name: (tile.querySelector("b") || {}).textContent || "",
          fine: (tile.querySelector(".fine") || {}).textContent || "",
          label: bar ? bar.getAttribute("aria-label") : "",
          now: bar ? bar.getAttribute("aria-valuenow") : "",
          min: bar ? bar.getAttribute("aria-valuemin") : "",
          max: bar ? bar.getAttribute("aria-valuemax") : "",
          text: bar ? bar.getAttribute("aria-valuetext") : "",
          tab: bar ? bar.getAttribute("tabindex") : "",
          own: own ? own.style.width : "",
          wish: wish ? wish.style.width : ""
        };
      });
      const text = document.getElementById("setsScroll").innerText;
      const clip = [];
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 2) clip.push("page");
      const root = document.getElementById("setsScroll");
      if (root.scrollWidth > root.clientWidth + 2) clip.push("sets");
      return { tiles, text, clip, owned: localStorage.getItem("bh.owned.v1"), binders: localStorage.getItem("bh.binders.v1") };
    });
    const byName = Object.fromEntries(grid.tiles.map(tile => [tile.name, tile]));
    note(byName["Base Set"] && byName["Base Set"].now === "25" && byName["Base Set"].min === "0" && byName["Base Set"].max === "100", size.name + " base set 25%", JSON.stringify(byName["Base Set"]));
    note(byName["Base Set"] && /1 of 4 owned/.test(byName["Base Set"].text) && /wishlisted/.test(byName["Base Set"].text), size.name + " base set label", byName["Base Set"] && byName["Base Set"].text);
    note(byName["Base Set"] && parseFloat(byName["Base Set"].own) > 0 && parseFloat(byName["Base Set"].wish) > 0, size.name + " wish segment", byName["Base Set"] && (byName["Base Set"].own + " / " + byName["Base Set"].wish));
    note(byName["Base Set"].tab === "0", size.name + " progress bar is focusable");
    note(byName["Base Set 2"] && byName["Base Set 2"].now === "100", size.name + " complete set is 100%", byName["Base Set 2"] && byName["Base Set 2"].now);
    note(byName["Scarlet & Violet"] && byName["Scarlet & Violet"].now === "0", size.name + " zero owned still has a bar");
    note(byName["Empty Promo"] && !byName["Empty Promo"].now, size.name + " zero-card set hides the bar", JSON.stringify(byName["Empty Promo"]));
    note(!/NaN|undefined/.test(grid.text), size.name + " no NaN in the set browser");
    note(!grid.clip.length, size.name + " browser does not clip", grid.clip.join(", "));
    const ownedBefore = grid.owned;
    const bindersBefore = grid.binders;
    await page.evaluate(() => {
      const tile = [...document.querySelectorAll(".set-tile")].find(node => /Base Set 2/.test(node.innerText));
      if (tile) tile.scrollIntoView({ block: "center" });
    });
    const focused = await page.evaluate(() => {
      const bar = [...document.querySelectorAll("[role='progressbar']")].find(node => /Base Set completion/.test(node.getAttribute("aria-label") || "") && !/2 completion/.test(node.getAttribute("aria-label") || ""));
      if (!bar) return false;
      bar.focus();
      return document.activeElement === bar;
    });
    note(focused, size.name + " keyboard focuses the Base Set bar");
    const browserShot = "/opt/cursor/artifacts/set-progress-" + size.name + ".png";
    await page.screenshot({ path: browserShot });
    const browserPng = readFileSync(browserShot);
    note(browserPng.readUInt32BE(16) === size.width && browserPng.readUInt32BE(20) === size.height, size.name + " browser screenshot size");

    await page.locator("#setSortClosest").click();
    const order = await page.evaluate(() => [...document.querySelectorAll(".set-tile b")].map(node => node.textContent));
    note(order.join("|") === "Base Set 2|Base Set", size.name + " closest sort", order.join("|"));
    const stored = await page.evaluate(() => localStorage.getItem("bh.setprogress.v1"));
    note(stored && JSON.parse(stored).v === 1 && JSON.parse(stored).sort === "closest", size.name + " sort key is versioned", stored);
    const kept = await page.evaluate(() => ({
      owned: localStorage.getItem("bh.owned.v1"),
      binders: localStorage.getItem("bh.binders.v1"),
      wish: localStorage.getItem("binderhuntWish")
    }));
    note(kept.owned === ownedBefore && kept.binders === bindersBefore && /base1-58/.test(kept.wish), size.name + " sort does not wipe collection data");
    await page.locator("#setSortClosest").click();

    await page.locator(".set-open[data-set='base1']").click();
    await page.waitForSelector("#setsScroll .setmeter .setprog-pct");
    const setPagePct = await page.locator("#setsScroll .setmeter .setprog-pct").innerText();
    note(/25% · 1\/4 known/.test(setPagePct), size.name + " set page percent is of known cards", setPagePct);
    const setPageHead = await page.locator(".setname .fine").innerText();
    note(/102 cards/.test(setPageHead) && !/25% of 102/.test(setPageHead), size.name + " official size stays separate from the known-card percent", setPageHead);
    await page.locator("#showMissing").click();
    await page.waitForSelector("#missCard", { timeout: 10000 });
    await page.waitForFunction(() => {
      const img = document.querySelector("#missCard img");
      const back = document.querySelector("#missCard .cardback");
      return !!back || (!!img && img.complete && img.naturalWidth > 0);
    }, null, { timeout: 15000 });
    const first = await page.locator("#missCard").getAttribute("aria-label");
    note(/Blastoise/.test(first || ""), size.name + " missing deck starts with an unowned card", first);
    note(!/Charizard/.test(first || ""), size.name + " owned card is not the first missing card", first);
    const missClip = await page.evaluate(() => {
      const card = document.getElementById("missCard");
      const pass = document.getElementById("missPass");
      const box = card.getBoundingClientRect();
      const passBox = pass.getBoundingClientRect();
      const broken = [...document.images].filter(img => img.complete && img.naturalWidth === 0 && img.getAttribute("src") && !img.closest("[hidden]")).map(img => img.getAttribute("src"));
      return {
        box: { top: box.top, bottom: box.bottom, left: box.left, right: box.right, w: box.width, h: box.height },
        pass: { w: passBox.width, h: passBox.height },
        clip: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
        broken
      };
    });
    note(missClip.box.w > 40 && missClip.box.h > 40 && missClip.box.left >= -1 && missClip.box.right <= size.width + 1 && missClip.box.top >= -1 && missClip.box.bottom <= size.height + 1, size.name + " missing card is on screen", JSON.stringify(missClip.box));
    note(missClip.pass.w >= 44 && missClip.pass.h >= 44, size.name + " pass button is 44px", JSON.stringify(missClip.pass));
    note(!missClip.clip, size.name + " missing view does not clip sideways");
    note(!missClip.broken.length, size.name + " missing view has no broken image", missClip.broken.join(" "));
    const missingShot = "/opt/cursor/artifacts/set-missing-" + size.name + ".png";
    await page.screenshot({ path: missingShot });
    const missingPng = readFileSync(missingShot);
    note(missingPng.readUInt32BE(16) === size.width && missingPng.readUInt32BE(20) === size.height, size.name + " missing screenshot size");

    const box = await page.locator("#missCard").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => /Venusaur/.test((document.getElementById("missCard") || {}).getAttribute && document.getElementById("missCard").getAttribute("aria-label") || ""), null, { timeout: 5000 });
    const wished = await page.evaluate(() => wish.some(card => card.id === "base1-2"));
    note(wished, size.name + " mouse swipe wishlists the missing card");

    await pointerSwipe(page, "#missCard", -160, "touch");
    await page.waitForFunction(() => /Pikachu/.test((document.getElementById("missCard") || {}).getAttribute && document.getElementById("missCard").getAttribute("aria-label") || ""), null, { timeout: 5000 });
    note(true, size.name + " touch swipe passes the next missing card");
    await page.locator("#missPass").click();
    await page.waitForSelector(".set-end", { timeout: 5000 });
    const endText = await page.locator(".set-end").innerText();
    note(/missing pile/i.test(endText) && /Back to the set/.test(endText) && /All sets/.test(endText), size.name + " deck end state has a way back", endText.slice(0, 180));
    await page.locator("#missingBack").click();
    await page.waitForSelector("#setPockets, #showMissing", { timeout: 5000 });

    await page.locator("#showMissing").click();
    await page.waitForSelector("#missCard");
    await page.locator("#missCard").focus();
    await page.keyboard.press("ArrowRight");
    const afterKey = await page.evaluate(() => (document.getElementById("missCard") || {}).getAttribute ? document.getElementById("missCard").getAttribute("aria-label") : document.body.innerText.slice(0, 80));
    note(!/Blastoise/.test(afterKey || ""), size.name + " arrow key leaves the top missing card", afterKey);

    await page.locator("#showPages").click();
    await page.locator(".set-open, #backSets").first();
    await page.locator("#backSets").click();
    await page.locator(".set-open[data-set='base4']").click();
    await page.locator("#showMissing").click();
    await page.waitForSelector(".set-celebrate", { timeout: 5000 });
    const celebrate = await page.evaluate(() => {
      const root = document.querySelector(".set-celebrate");
      const text = root ? root.innerText : "";
      const broken = [...document.images].filter(img => img.complete && img.naturalWidth === 0 && !img.closest("[hidden]")).map(img => img.src);
      const box = root.getBoundingClientRect();
      return {
        text,
        broken,
        onscreen: box.top >= -1 && box.left >= -1 && box.right <= window.innerWidth + 1 && box.bottom <= window.innerHeight + 1 && box.height > 40,
        clip: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      };
    });
    await page.waitForFunction(() => {
      const logo = document.querySelector(".celebrate-logo");
      return !logo || (logo.complete && logo.naturalWidth > 0);
    }, null, { timeout: 10000 });
    note(/Set complete/.test(celebrate.text) && /2 of 2/.test(celebrate.text), size.name + " set complete copy", celebrate.text.slice(0, 180));
    note(!celebrate.broken.length, size.name + " complete state has no broken image", celebrate.broken.join(" "));
    note(celebrate.onscreen && !celebrate.clip, size.name + " complete state is on screen");
    const completeShot = "/opt/cursor/artifacts/set-complete-" + size.name + ".png";
    await page.screenshot({ path: completeShot });
    const completePng = readFileSync(completeShot);
    note(completePng.readUInt32BE(16) === size.width && completePng.readUInt32BE(20) === size.height, size.name + " complete screenshot size");

    await page.evaluate(() => {
      showTab("hunt");
      wish = wish.filter(card => card.id !== "hunt-1" && card.id !== "hunt-2");
      pile = [
        { id: "hunt-1", name: "Hunt One", set: "Base", setId: "base1", number: "1", img: "assets/brand/two-toads-logo.png", thumb: "assets/brand/two-toads-logo.png" },
        { id: "hunt-2", name: "Hunt Two", set: "Base", setId: "base1", number: "2", img: "assets/brand/two-toads-logo.png", thumb: "assets/brand/two-toads-logo.png" }
      ];
      deck.innerHTML = "";
      renderDeck();
    });
    await page.waitForSelector("#deck .card");
    const huntBox = await page.locator("#deck .card").last().boundingBox();
    await page.mouse.move(huntBox.x + huntBox.width / 2, huntBox.y + huntBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(huntBox.x + huntBox.width / 2 + 180, huntBox.y + huntBox.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => pile.length === 1 && wish.some(card => card.id === "hunt-1"), null, { timeout: 5000 });
    note(true, size.name + " mouse swipe still wishlists a hunt card");
    await pointerSwipe(page, "#deck .card:last-child", -180, "touch");
    await page.waitForFunction(() => pile.length === 0, null, { timeout: 5000 });
    note(true, size.name + " touch swipe still passes a hunt card");
    note(!scrydexHits.length, size.name + " no Scrydex API", scrydexHits.join(" "));
    note(!errors.length, size.name + " no console errors", errors.join(" | "));
    await page.close();
  }
} catch (error) {
  problems.push(String(error && error.stack || error));
  console.log("FAIL", error);
}

console.log(problems.length ? "\n" + problems.length + " failed" : "\nall set progress checks passed");
await shutdown(problems.length ? 1 : 0);
