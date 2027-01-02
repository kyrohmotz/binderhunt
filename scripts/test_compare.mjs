// Compare list, replace-at-3, undo clear, and best-pick badges.
// Uses cached files only. Run: npx -y node@22 scripts/test_compare.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Compare = require(resolve(root, "js/compare.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/compare.js"), "utf8");
const ui = readFileSync(resolve(root, "js/compare-ui.js"), "utf8");

assert.match(sw, /const VERSION = "bh-52"/);
assert.match(sw, /"js\/compare\.js"/);
assert.match(sw, /"js\/compare-ui\.js"/);
assert.match(sw, /"css\/compare\.css"/);
assert.equal(html.includes("js/compare.js"), false, "compare stays off the first paint");
assert.equal(html.includes("js/compare-ui.js"), false, "compare ui stays off the first paint");
assert.equal(html.includes("css/compare.css"), false, "compare css stays off the first paint");
assert.match(app, /js\/compare\.js/);
assert.match(app, /js\/compare-ui\.js/);
assert.match(app, /css\/compare\.css/);
assert.match(app, /id="profileCompare"/);
assert.match(app, /id="openCompareShelf"/);
assert.match(app, /bh\.compare\.v1|BinderCompare/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|tcgdex\.net/);
assert.equal(Compare.KEY, "bh.compare.v1");
assert.equal(Compare.CAP, 3);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));
const dataDiff = spawnSync("git", ["diff", "--exit-code", "main", "--", "data"], { cwd: root, encoding: "utf8" });
assert.equal(dataDiff.status, 0, "data files changed\n" + (dataDiff.stdout || dataDiff.stderr || ""));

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
    set: "Base",
    setId: "base1",
    number: "4",
    rarity: "Rare Holo",
    artist: "Mitsuhiro Arita",
    img: "https://assets.tcgdex.net/en/base/base1/4/high.webp",
    thumb: "https://assets.tcgdex.net/en/base/base1/4/low.webp"
  }, extra);
}

assert.equal(Compare.moneyText(NaN), "");
assert.equal(Compare.moneyText(0), "");
assert.equal(Compare.moneyText(-4), "");
assert.equal(Compare.moneyText(null), "");
assert.equal(Compare.moneyText(undefined), "");
assert.equal(Compare.moneyText(12.5), "$12.50");
assert.equal(Compare.shownMoney(NaN), "—");
assert.equal(Compare.shownMoney(0), "—");
assert.equal(Compare.safeCell("NaN"), "—");
assert.equal(Compare.safeCell("undefined"), "—");
assert.equal(Compare.safeCell(null), "—");
assert.equal(Compare.safeCell(undefined), "—");
assert.equal(Compare.safeCell(""), "—");
assert.equal(Compare.safeCell(NaN), "—");
assert.equal(Compare.safeCell("YASHIRO Nanaco"), "YASHIRO Nanaco");
assert.equal(Compare.safeCell("Banana"), "Banana");
assert.equal(Compare.safeCell("null"), "null");
assert.equal(Compare.updatedLine(""), "No data yet");
assert.equal(Compare.moveLine(null), "—");
assert.equal(Compare.gapLine(null, 10), "—");
assert.doesNotMatch(JSON.stringify([
  Compare.shownMoney(NaN),
  Compare.moveLine({ pct: NaN, dir: "down" }),
  Compare.gapLine(undefined, 8)
]), /NaN|undefined|\$0\.00|null/);

const store = memory();
assert.equal(Compare.count(store), 0);
let added = Compare.add(store, card("base1-4", { name: "Charizard" }), 1_700_000_000_000);
assert.equal(added.ok, true);
assert.equal(Compare.count(store), 1);
added = Compare.add(store, card("base1-4", { name: "Charizard" }));
assert.equal(added.already, true);
assert.equal(Compare.count(store), 1);
Compare.add(store, card("base1-2", { name: "Blastoise" }));
Compare.add(store, card("base1-15", { name: "Venusaur" }));
assert.equal(Compare.count(store), 3);
const fourth = Compare.add(store, card("base1-58", { name: "Pikachu" }));
assert.equal(fourth.ok, false);
assert.equal(fourth.needReplace, true);
assert.equal(fourth.pending.id, "base1-58");
assert.equal(Compare.count(store), 3);
const swapped = Compare.replace(store, "base1-2", card("base1-58", { name: "Pikachu" }));
assert.equal(swapped.ok, true);
assert.deepEqual(Compare.read(store).cards.map(item => item.id), ["base1-4", "base1-58", "base1-15"]);
Compare.remove(store, "base1-15");
assert.equal(Compare.count(store), 2);
const previous = Compare.clear(store);
assert.equal(Compare.count(store), 0);
Compare.restore(store, previous);
assert.equal(Compare.count(store), 2);
assert.equal(Compare.has(store, "base1-4"), true);

const lonely = Compare.bestPicks([{ id: "a", price: 10, drop: { dir: "down", pct: -12 }, target: 8, psa10: 80 }]);
assert.equal(lonely.cheapest, "");
assert.equal(lonely.drop, "");
assert.equal(lonely.target, "");
assert.equal(lonely.grade, "");

const picks = Compare.bestPicks([
  { id: "a", price: 40, drop: { dir: "down", pct: -8, window: "7d" }, target: 30, psa10: 80 },
  { id: "b", price: 12, drop: { dir: "down", pct: -22, window: "7d" }, target: 12, psa10: 90 },
  { id: "c", price: 18, drop: { dir: "up", pct: 4, window: "7d" }, target: 10, psa10: 200 }
]);
assert.equal(picks.cheapest, "b");
assert.equal(picks.drop, "b");
assert.equal(picks.target, "b");
assert.equal(picks.grade, "c");

const missing = Compare.bestPicks([
  { id: "a", price: null, drop: null, target: null, psa10: null },
  { id: "b", price: 9, drop: { dir: "down", pct: -11 }, target: 8, psa10: 40 }
]);
assert.equal(missing.cheapest, "");
assert.equal(missing.drop, "");
assert.equal(missing.target, "");
assert.equal(missing.grade, "");

const tied = Compare.bestPicks([
  { id: "a", price: 10 },
  { id: "b", price: 10 }
]);
assert.equal(tied.cheapest, "");

assert.equal(Compare.dropOf({ "7d": { pct: -5, dir: "down", shown: 5 }, "30d": { pct: -20, dir: "down", shown: 20 } }).window, "7d");
assert.equal(Compare.statusLine(true, true), "Owned · wishlist");
assert.equal(Compare.gapLine(20, 15), "$5.00 above");
assert.equal(Compare.gapLine(10, 12), "$2.00 under");

const PORT = 8871;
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
  localStorage.setItem("bh.filters.v3", JSON.stringify({ set:"", rarities:[], era:"", type:"", names:[], min:null, max:null, pricePreset:"", graded:false }));
  localStorage.setItem("bh.settings.v1", JSON.stringify({ sound:false, haptics:false, reduce:"on", currency:"USD" }));
  localStorage.setItem("bh.owned.v1", JSON.stringify({ v:1, ids:[], sets:{}, celebrated:[], seeded:true }));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.pwa.v1", JSON.stringify({ swipes:0, dismissed:true }));
  localStorage.setItem("binderhuntWish", JSON.stringify([]));
  localStorage.setItem("bh.binders.v1", JSON.stringify({ discoveryId:"", binders:[] }));
})();`;

function badMoney(text) {
  return /NaN|undefined|\bnull\b|\$0(?:\.00)?\b/.test(text || "");
}

await waitServer();
mkdirSync("/opt/cursor/artifacts", { recursive: true });
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

const problems = [];
function note(ok, name, extra) {
  if (ok) console.log("ok", name);
  else {
    const line = name + (extra ? " — " + extra : "");
    problems.push(line);
    console.log("FAIL", line);
  }
}

async function openCard(page, id) {
  await page.goto("http://127.0.0.1:" + PORT + "/index.html?card=" + encodeURIComponent(id), { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#profileCompare", { timeout: 25000 });
}

const sizes = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 }
];

try {
  const hunt = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const early = [];
  hunt.on("request", req => { if (/compare\.(js|css)/.test(req.url())) early.push(req.url()); });
  const errors = [];
  hunt.on("pageerror", err => errors.push(String(err)));
  hunt.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  await hunt.addInitScript(boot);
  await hunt.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await hunt.waitForSelector("#deck .card", { timeout: 25000 }).catch(() => {});
  await sleep(700);
  note(!early.length, "first paint does not fetch compare assets", early.join(" "));
  const deckBefore = await hunt.locator("#deck .card").count();
  note(deckBefore >= 1, "swipe deck still renders", String(deckBefore));
  await hunt.mouse.move(195, 420);
  await hunt.mouse.down();
  await hunt.mouse.move(320, 420, { steps: 8 });
  await hunt.mouse.up();
  await sleep(400);
  note(errors.length === 0, "no console errors on hunt", errors.join(" | "));
  await hunt.close();

  const overlapPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  overlapPage.setDefaultTimeout(25000);
  await overlapPage.addInitScript(boot);
  await overlapPage.goto("http://127.0.0.1:" + PORT + "/index.html?card=base1-4", { waitUntil: "domcontentloaded" });
  await overlapPage.waitForSelector("#profileCompare", { timeout: 25000 });
  await overlapPage.click("#profileCompare");
  await overlapPage.waitForSelector("#comparePill:not([hidden])", { timeout: 15000 });
  await overlapPage.evaluate(() => {
    const close = document.getElementById("closeProfile");
    if (close) close.click();
    if (typeof showTab === "function") showTab("hunt");
  });
  await overlapPage.waitForSelector("#save", { timeout: 15000 });
  await sleep(300);
  const overlap = await overlapPage.evaluate(() => {
    const pill = document.getElementById("comparePill");
    const ids = ["skip", "undo", "save"];
    const box = el => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const hit = (a, b) => !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
    const pillBox = pill ? box(pill) : null;
    const actions = ids.map(id => {
      const el = document.getElementById(id);
      return { id, box: el ? box(el) : null, overlap: !!(pillBox && el && hit(pillBox, box(el))) };
    });
    const save = document.getElementById("save");
    const saveBox = save && save.getBoundingClientRect();
    const top = saveBox ? document.elementFromPoint(saveBox.left + saveBox.width / 2, saveBox.top + saveBox.height / 2) : null;
    const nav = document.querySelector(".tabs");
    const card = document.querySelector("#deck .card");
    const digest = document.getElementById("welcomeBack");
    return {
      pill: pillBox,
      tap: !!(pillBox && pillBox.w >= 44 && pillBox.h >= 44),
      actions,
      saveHit: top && (top.id || top.closest("#save") ? "save" : top.id || top.className),
      navOverlap: !!(pillBox && nav && hit(pillBox, box(nav))),
      cardOverlap: !!(pillBox && card && hit(pillBox, box(card))),
      digestOverlap: !!(pillBox && digest && !digest.hidden && hit(pillBox, box(digest)))
    };
  });
  note(overlap.tap, "390x844 compare pill is a 44px target", JSON.stringify(overlap.pill));
  await overlapPage.close();

  const widths = [];
  for (let width = 320; width <= 1440; width += 8) widths.push(width);
  [375, 390, 414, 430, 431, 432, 1440].forEach(width => { if (!widths.includes(width)) widths.push(width); });
  widths.sort((a, b) => a - b);
  async function settleBar(page) {
    await page.evaluate(() => new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }));
    await page.waitForFunction(() => {
      const context = document.getElementById("context");
      const top = document.querySelector(".stage .top");
      return !!(context && top && context.getBoundingClientRect().width > 0 && top.getBoundingClientRect().height > 0);
    }, null, { timeout: 5000 });
  }
  for (const n of [0, 1, 2, 3]) {
    const bar = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    bar.setDefaultTimeout(25000);
    await bar.addInitScript(boot);
    await bar.addInitScript(count => {
      const cards = [
        { id: "base1-4", name: "Charizard", set: "Base", setId: "base1", number: "4" },
        { id: "base1-2", name: "Blastoise", set: "Base", setId: "base1", number: "2" },
        { id: "base1-15", name: "Venusaur", set: "Base", setId: "base1", number: "15" }
      ];
      if (!count) localStorage.removeItem("bh.compare.v1");
      else localStorage.setItem("bh.compare.v1", JSON.stringify({ v: 1, cards: cards.slice(0, count) }));
    }, n);
    await bar.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
    if (n) await bar.waitForSelector("#comparePill:not([hidden])", { timeout: 15000 });
    else await bar.waitForSelector("#context", { timeout: 15000 });
    for (const width of widths) {
      await bar.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
      await bar.evaluate(() => window.dispatchEvent(new Event("resize")));
      await settleBar(bar);
      const layout = await bar.evaluate(() => {
        const context = document.getElementById("context");
        const gears = [...document.querySelectorAll("[data-gear]")].filter(el => el.getClientRects().length);
        const gear = gears[0];
        const word = document.querySelector(".stage .word");
        const wordVisible = !!(word && getComputedStyle(word).display !== "none" && word.getClientRects().length);
        const top = document.querySelector(".stage .top");
        const pill = document.getElementById("comparePill");
        const gearBox = gear && gear.getBoundingClientRect();
        const pillBox = pill && pill.getBoundingClientRect();
        const topBox = top && top.getBoundingClientRect();
        const items = [wordVisible ? word : null, context, pill, gear].filter(Boolean);
        const boxes = items.map(el => el.getBoundingClientRect());
        const rowTop = Math.min(...boxes.map(box => box.top));
        const rowBottom = Math.max(...boxes.map(box => box.bottom));
        return {
          contextText: context ? context.textContent.trim() : "",
          contextScroll: context ? context.scrollWidth : 0,
          contextClient: context ? context.clientWidth : 0,
          gear: gearBox ? { w: gearBox.width, h: gearBox.height } : null,
          wordClip: !!(wordVisible && word.scrollWidth > word.clientWidth + 1),
          wordText: wordVisible ? word.textContent.trim() : "BinderHunt",
          wrap: boxes.some(box => box.bottom < rowTop + 8 || box.top > rowBottom - 8) || (topBox && rowBottom - rowTop > 56),
          pillBox: pillBox ? { w: pillBox.width, h: pillBox.height, l: pillBox.left, r: pillBox.right, t: pillBox.top, b: pillBox.bottom } : null,
          pillVisible: !!(pillBox && pillBox.width >= 44 && pillBox.height >= 44 && pillBox.left >= -1 && pillBox.right <= window.innerWidth + 1 && pillBox.top >= -1),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 || (top && top.scrollWidth > top.clientWidth + 1),
          pillLabel: pill ? pill.getAttribute("aria-label") : "",
          pillHidden: !pill || pill.hidden,
          pillCompact: !!(pill && pill.classList.contains("compact")),
          pillText: pill ? pill.textContent.trim() : "",
          pillCount: pill && pill.querySelector(".compare-pill-count") ? pill.querySelector(".compare-pill-count").textContent.trim() : "",
          pillIcon: !!(pill && pill.querySelector(".compare-pill-icon")),
          pillScroll: pill ? pill.scrollWidth : 0,
          pillClient: pill ? pill.clientWidth : 0,
          pillCssW: pill ? getComputedStyle(pill).width : "",
          pillCssH: pill ? getComputedStyle(pill).height : "",
          contentClip: (() => {
            if (!pill || pill.hidden) return false;
            const box = pill.getBoundingClientRect();
            const compact = pill.classList.contains("compact");
            if (compact) {
              const icon = pill.querySelector(".compare-pill-icon");
              const count = pill.querySelector(".compare-pill-count");
              if (!icon || !count) return true;
              const iconBox = icon.getBoundingClientRect();
              const countBox = count.getBoundingClientRect();
              const countClip = count.scrollWidth > count.clientWidth + 1 || count.scrollHeight > count.clientHeight + 1;
              const iconInside = iconBox.left >= box.left - 1 && iconBox.right <= box.right + 1 && iconBox.top >= box.top - 1 && iconBox.bottom <= box.bottom + 1;
              const countVisible = countBox.width >= 16 && countBox.height >= 16
                && countBox.left >= -1 && countBox.right <= window.innerWidth + 1
                && countBox.top >= -1 && countBox.bottom <= window.innerHeight + 1;
              return countClip || !iconInside || !countVisible || /Compare/.test(pill.textContent || "");
            }
            if (pill.scrollWidth > pill.clientWidth + 1) return true;
            const range = document.createRange();
            range.selectNodeContents(pill);
            return [...range.getClientRects()].some(rect => rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
          })(),
          compactSize: !!(pillBox && Math.round(pillBox.width) <= 48 && Math.round(pillBox.height) <= 48)
        };
      });
      const tag = width + "px " + n + " card" + (n === 1 ? "" : "s");
      const compactNow = n > 0 && (layout.pillCompact || layout.compactSize);
      const pillChoice = n === 0
        ? layout.pillHidden
        : compactNow
          ? layout.pillCompact && layout.compactSize && layout.pillIcon && layout.pillCount === String(n) && !layout.contentClip
          : !layout.pillCompact && !layout.compactSize && layout.pillText === "Compare (" + n + ")" && layout.pillScroll <= layout.pillClient + 1 && !layout.contentClip;
      const ok = layout.contextText === "All cards"
        && layout.contextScroll <= layout.contextClient
        && layout.gear && Math.round(layout.gear.w) === 44 && Math.round(layout.gear.h) === 44
        && !layout.wordClip && layout.wordText === "BinderHunt"
        && !layout.wrap
        && (n === 0 || layout.pillVisible)
        && !layout.overflow
        && pillChoice
        && (n === 0 || layout.pillLabel === (n === 1 ? "Compare, 1 card" : "Compare, " + n + " cards"));
      note(ok, tag + " top bar stays intact", JSON.stringify(layout));
      note(n === 0 || !layout.contentClip, tag + " compare pill content is fully visible", JSON.stringify({
        compact: layout.pillCompact,
        compactSize: layout.compactSize,
        text: layout.pillText,
        count: layout.pillCount,
        icon: layout.pillIcon,
        scroll: layout.pillScroll,
        client: layout.pillClient
      }));
    }
    if (n === 1 || n === 3) {
      for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
        await bar.setViewportSize(size);
        await bar.evaluate(() => window.dispatchEvent(new Event("resize")));
        await settleBar(bar);
        await bar.evaluate(() => {
          const close = document.getElementById("closeProfile");
          if (close && document.getElementById("profile") && !document.getElementById("profile").hidden) close.click();
          if (typeof showTab === "function") showTab("hunt");
        });
        await sleep(200);
        await bar.screenshot({ path: "/opt/cursor/artifacts/compare-topbar-" + size.width + "x" + size.height + "-" + n + ".png" });
      }
    }
    if (n === 1) {
      for (const width of [320, 390, 431, 768, 1440]) {
        await bar.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
        await bar.evaluate(() => window.dispatchEvent(new Event("resize")));
        await settleBar(bar);
        await bar.evaluate(() => {
          const close = document.getElementById("closeProfile");
          if (close && document.getElementById("profile") && !document.getElementById("profile").hidden) close.click();
        });
        await bar.click("#comparePill");
        await bar.waitForSelector("#compareSheet:not([hidden])", { timeout: 15000 });
        const opened = await bar.evaluate(() => {
          const sheet = document.getElementById("compareSheet");
          return !!(sheet && !sheet.hidden && sheet.querySelector(".compare-table"));
        });
        note(opened, width + "px opens Compare from the pill");
        await bar.keyboard.press("Escape");
        await bar.waitForFunction(() => document.getElementById("compareSheet") && document.getElementById("compareSheet").hidden, null, { timeout: 5000 });
      }
    }
    await bar.close();
  }

  note(overlap.actions.every(item => !item.overlap), "390x844 compare pill does not overlap Hunt actions", JSON.stringify(overlap.actions));
  note(overlap.saveHit === "save", "390x844 Save center is not the compare pill", String(overlap.saveHit));
  note(!overlap.navOverlap && !overlap.cardOverlap && !overlap.digestOverlap, "390x844 compare pill stays off nav, card, and digest", JSON.stringify(overlap));

  for (const size of sizes) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(25000);
    const hits = [];
    const pageErrors = [];
    page.on("request", req => { if (/api\.scrydex\.com/.test(req.url())) hits.push(req.url()); });
    page.on("pageerror", err => pageErrors.push(String(err)));
    page.on("console", msg => { if (msg.type() === "error") pageErrors.push(msg.text()); });
    await page.addInitScript(boot);
    await openCard(page, "base1-4");
    await page.click("#profileCompare");
    await page.waitForFunction(() => {
      const raw = JSON.parse(localStorage.getItem("bh.compare.v1") || "null");
      return raw && raw.cards && raw.cards.length === 1;
    }, null, { timeout: 15000 });
    await openCard(page, "base1-2");
    await page.waitForSelector("#profileCompare", { timeout: 15000 });
    await page.click("#profileCompare");
    await page.waitForFunction(() => {
      const raw = JSON.parse(localStorage.getItem("bh.compare.v1") || "null");
      return raw && raw.cards && raw.cards.length === 2;
    }, null, { timeout: 15000 });
    await openCard(page, "base1-15");
    await page.waitForSelector("#profileCompare", { timeout: 15000 });
    await page.click("#profileCompare");
    await page.waitForFunction(() => {
      const raw = JSON.parse(localStorage.getItem("bh.compare.v1") || "null");
      return raw && raw.cards && raw.cards.length === 3;
    }, null, { timeout: 15000 });
    await page.evaluate(() => {
      const close = document.getElementById("closeProfile");
      if (close) close.click();
    });
    await page.waitForSelector("#comparePill:not([hidden])", { timeout: 15000 });
    await page.click("#comparePill");
    await page.waitForSelector("#compareSheet:not([hidden])", { timeout: 15000 });
    try {
      await page.waitForFunction(() => {
        const sheet = document.getElementById("compareSheet");
        const cells = sheet ? [...sheet.querySelectorAll(".compare-table .compare-cell")] : [];
        const prices = cells.slice(0, 3).map(el => el.textContent || "");
        return prices.length === 3 && prices.every(text => /\$\d/.test(text));
      }, null, { timeout: 40000 });
    } catch (error) {
      const dump = await page.evaluate(() => {
        const sheet = document.getElementById("compareSheet");
        const cells = sheet ? [...sheet.querySelectorAll(".compare-table .compare-cell")].slice(0, 3).map(el => el.textContent || "") : [];
        return {
          hidden: !sheet || sheet.hidden,
          cells,
          text: sheet ? sheet.innerText.slice(0, 240) : "",
          scrydex: typeof scrydex !== "undefined" && scrydex ? { ready: !!scrydex.ready, n: Object.keys(scrydex.cards || {}).length } : null
        };
      }).catch(err => ({ dumpError: String(err) }));
      throw new Error(String(error && error.message || error) + " " + JSON.stringify(dump));
    }
    await sleep(400);
    const view = await page.evaluate(() => {
      const sheet = document.getElementById("compareSheet");
      const table = sheet && sheet.querySelector(".compare-table");
      const text = sheet ? sheet.innerText : "";
      const labels = [...(sheet ? sheet.querySelectorAll(".compare-label") : [])].map(el => el.textContent.trim());
      const cols = table ? table.getAttribute("data-cols") : "";
      const heads = sheet ? sheet.querySelectorAll("[data-compare-open]").length : 0;
      const badges = sheet ? [...sheet.querySelectorAll(".compare-badge")].map(el => el.textContent.trim()) : [];
      const clipped = [];
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 2) clipped.push("page");
      const card = sheet && sheet.querySelector(".compare-card");
      if (card) {
        const r = card.getBoundingClientRect();
        if (r.left < -2 || r.right > window.innerWidth + 2) clipped.push("sheet");
      }
      const broken = [...(sheet ? sheet.querySelectorAll("img") : [])].filter(img => img.complete && img.naturalWidth === 0).length;
      return { text, labels, cols, heads, badges, clipped, broken, hidden: !sheet || sheet.hidden };
    });
    note(!hits.length, size.name + " no Scrydex API", hits.join(" "));
    note(!view.hidden && view.cols === "3" && view.heads === 3, size.name + " three columns", JSON.stringify({ cols: view.cols, heads: view.heads }));
    note(view.labels.includes("Raw market") && view.labels.includes("PSA 10") && view.labels.includes("Illustrator"), size.name + " price-first rows", view.labels.join(", "));
    const lead = await page.locator("#compareLead").innerText();
    note(!/best-pick badges/i.test(lead) && /3 cards/.test(lead), size.name + " sheet intro is plain language", lead);
    const labelFill = await page.evaluate(() => {
      const labels = [...document.querySelectorAll(".compare-table .compare-label")];
      if (!labels.length) return { ok: false, reason: "no labels" };
      const first = labels[0].getBoundingClientRect();
      const rows = labels.map(el => {
        const box = el.getBoundingClientRect();
        const row = el.parentElement.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          text: el.textContent.trim(),
          display: cs.display,
          position: cs.position,
          w: box.width,
          h: box.height,
          rowH: row.height,
          fillH: Math.abs(box.height - row.height) <= 1.5,
          fillW: Math.abs(box.width - first.width) <= 1.5,
          tableCell: cs.display === "table-cell",
          sticky: cs.position === "sticky"
        };
      });
      return {
        ok: rows.every(row => row.fillH && row.fillW && row.tableCell && row.sticky),
        rows
      };
    });
    note(labelFill.ok, size.name + " label cells fill the first column", JSON.stringify(labelFill.rows && labelFill.rows.slice(0, 4)));
    const priced = (view.text.match(/\$\d[\d,]*\.\d{2}/g) || []).length;
    note(priced >= 3, size.name + " shows a cached raw price for each card", view.text.slice(0, 280));
    note(!badMoney(view.text), size.name + " no NaN $0 undefined null", view.text.slice(0, 240));
    note(!view.clipped.length, size.name + " nothing clipped", view.clipped.join(", "));
    note(view.broken === 0, size.name + " no broken images", String(view.broken));
    const shot = "/opt/cursor/artifacts/compare-" + size.name + ".png";
    await page.screenshot({ path: shot });
    if (size.width >= 1440) {
      const fit = await page.evaluate(() => {
        const table = document.querySelector(".compare-table");
        const scroll = document.querySelector(".compare-scroll");
        if (!table || !scroll) return false;
        return table.scrollWidth <= scroll.clientWidth + 2;
      });
      note(fit, size.name + " all 3 columns fit");
    } else {
      const sticky = await page.evaluate(() => {
        const label = document.querySelector(".compare-label");
        if (!label) return false;
        return getComputedStyle(label).position === "sticky";
      });
      note(sticky, size.name + " sticky row labels");
      const scrolled = await page.evaluate(() => {
        const scroll = document.querySelector(".compare-scroll");
        if (!scroll) return { ok: false };
        scroll.scrollLeft = scroll.scrollWidth;
        const heads = [...document.querySelectorAll("[data-compare-open]")];
        const last = heads[heads.length - 1];
        const box = last && last.getBoundingClientRect();
        const scrollBox = scroll.getBoundingClientRect();
        return { ok: !!(box && box.left >= scrollBox.left - 2 && box.right <= scrollBox.right + 2 && box.width > 40), left: box && box.left, right: box && box.right, scrollRight: scrollBox.right };
      });
      note(scrolled.ok, size.name + " third column is reachable by scrolling", JSON.stringify(scrolled));
      await page.evaluate(() => {
        const scroll = document.querySelector(".compare-scroll");
        if (scroll) scroll.scrollLeft = 0;
      });
    }
    await page.keyboard.press("Escape");
    await sleep(150);
    const closed = await page.evaluate(() => document.getElementById("compareSheet").hidden);
    note(closed, size.name + " Escape closes");
    await page.click("#comparePill");
    await page.waitForSelector("#compareSheet:not([hidden])");
    await page.click("#compareClear");
    await page.waitForSelector("#binderToast:not([hidden])");
    await page.click("#binderToast button");
    await sleep(150);
    const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.compare.v1") || "null"));
    note(restored && restored.cards && restored.cards.length === 3, size.name + " undo restores clear", JSON.stringify(restored));
    await page.click("[data-compare-open]");
    await page.waitForSelector("#profileCompare", { timeout: 15000 });
    note(true, size.name + " column header opens profile");
    note(pageErrors.length === 0, size.name + " no console errors", pageErrors.join(" | "));
    await page.close();
  }

  const replacePage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await replacePage.addInitScript(boot);
  await replacePage.addInitScript(() => {
    localStorage.setItem("bh.compare.v1", JSON.stringify({
      v: 1,
      cards: [
        { id: "base1-4", name: "Charizard", set: "Base", setId: "base1", number: "4" },
        { id: "base1-2", name: "Blastoise", set: "Base", setId: "base1", number: "2" },
        { id: "base1-15", name: "Venusaur", set: "Base", setId: "base1", number: "15" }
      ]
    }));
  });
  await openCard(replacePage, "base1-58");
  await replacePage.click("#profileCompare");
  await replacePage.waitForSelector("[data-compare-replace]", { timeout: 15000 });
  const ask = await replacePage.locator("#compareReplace").innerText();
  note(/Replace/.test(ask) && /3 cards/.test(ask), "fourth card asks to replace", ask.slice(0, 180));
  await replacePage.locator("[data-compare-replace='base1-2']").scrollIntoViewIfNeeded();
  await replacePage.click("[data-compare-replace='base1-2']");
  const after = await replacePage.evaluate(() => JSON.parse(localStorage.getItem("bh.compare.v1") || "null"));
  note(after && after.cards.some(card => card.id === "base1-58") && !after.cards.some(card => card.id === "base1-2"), "replace swaps one card", JSON.stringify(after));
  await replacePage.close();
} catch (error) {
  problems.push(String(error && error.stack || error));
  console.log("FAIL", error);
}

console.log(problems.length ? "\n" + problems.length + " failed" : "\nall compare checks passed");
await shutdown(problems.length ? 1 : 0);
