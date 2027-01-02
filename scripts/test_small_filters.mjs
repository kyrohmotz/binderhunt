// Small-screen hunt filters and set browser stay fully readable.
// Run: npx -y node@22 scripts/test_small_filters.mjs
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sw = readFileSync(resolve(root, "sw.js"), "utf8");
assert.match(sw, /const VERSION = "bh-52"/);
const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

const PORT = 8841;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
if (!existsSync(vendor + "/node_modules/axe-core/axe.min.js")) {
  const install = spawnSync("npm", ["install", "--prefix", vendor, "axe-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");
const axeSource = readFileSync(vendor + "/node_modules/axe-core/axe.min.js", "utf8");
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const problems = [];
const errors = [];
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

const boot = `(() => {
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  const iso = bag.year + "-" + bag.month + "-" + bag.day;
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
  localStorage.setItem("binderhuntWish","[]");
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[]}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"off",currency:"USD"}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:[],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("bh.goals.v1", JSON.stringify({v:1,goals:[],promptDismissed:true}));
})();`;
const goalsBoot = boot.replace('localStorage.setItem("bh.goals.v1", JSON.stringify({v:1,goals:[],promptDismissed:true}));', 'localStorage.removeItem("bh.goals.v1");');

await waitServer();
browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
});
mkdirSync("/opt/cursor/artifacts", { recursive: true });

const views = [
  { width: 320, height: 700 },
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 1440, height: 900 }
];
const filterCases = [
  { name: "1 filter", filters: { set: "sv08" } },
  { name: "3 filters", filters: { set: "sv08", type: "Fire", pricePreset: "under10" } },
  { name: "6 filters", filters: { set: "sv08", type: "Fire", rarities: ["Common"], era: "svmega", pricePreset: "under10", names: ["Vulpix"] } }
];

function cardFloor(size) {
  if (size.width >= 390 && size.height >= 844) return 200;
  if (size.width >= 320 && size.height >= 700) return 170;
  return 0;
}
function chipLineCap(size) {
  if (size.width >= 390 && size.height >= 800) return 2;
  return 1;
}
async function frontCardReport(page) {
  await page.waitForFunction(() => document.querySelector("#deck .card, #deck .empty-state"), { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll("#deck .card")];
    const front = cards.find(el => el.getAttribute("aria-hidden") !== "true") || cards[cards.length - 1];
    const r = front ? front.getBoundingClientRect() : null;
    const prompt = document.getElementById("goalsPrompt");
    const dismiss = document.getElementById("goalsPromptDismiss");
    return {
      w: r ? r.width : 0,
      h: r ? r.height : 0,
      empty: !!document.querySelector("#deck .empty-state"),
      prompt: !!(prompt && !prompt.hidden),
      dismiss: !!(dismiss && dismiss.getBoundingClientRect().width >= 44 && dismiss.getBoundingClientRect().height >= 44)
    };
  });
}

async function openHunt(page) {
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof meta !== "undefined" && meta.ready && typeof paintChips === "function");
  await page.evaluate(() => document.fonts.ready);
}

function hintReport() {
  const hint = document.querySelector("#activeChips .filter-hint");
  const host = document.getElementById("activeChips");
  const bar = document.getElementById("chipbar");
  if (!hint || !host || !bar) return { missing: true };
  const hr = hint.getBoundingClientRect();
  const pr = host.getBoundingClientRect();
  const br = bar.getBoundingClientRect();
  const text = (hint.textContent || "").trim();
  const fullyVisible = hr.width > 8 && hr.height > 8
    && hr.left >= pr.left - 1 && hr.right <= pr.right + 1
    && hr.left >= -1 && hr.right <= (document.documentElement.clientWidth || window.innerWidth) + 1
    && hint.scrollWidth <= hint.clientWidth + 1
    && hint.scrollHeight <= hint.clientHeight + 1;
  return {
    text,
    fullyVisible,
    hint: { l: hr.left, r: hr.right, t: hr.top, b: hr.bottom, w: hr.width, h: hr.height, sw: hint.scrollWidth, cw: hint.clientWidth },
    host: { l: pr.left, r: pr.right, w: pr.width },
    bar: { l: br.left, r: br.right },
    vw: window.innerWidth
  };
}

for (const size of views) {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1,
    hasTouch: size.width < 800,
    isMobile: size.width < 800
  });
  page.setDefaultTimeout(25000);
  page.on("pageerror", err => errors.push(size.width + " " + String(err && err.message || err).split("\n")[0]));
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!text || /^Failed to load resource/i.test(text)) return;
    errors.push(size.width + " " + text.split("\n")[0]);
  });
  page.on("request", req => {
    if (/scrydex\.com/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
  });
  await page.addInitScript(boot);
  await openHunt(page);

  const hint = await page.evaluate(hintReport);
  note(hint.text === "All physical cards" && hint.fullyVisible, size.width + " hint reads All physical cards in full", JSON.stringify(hint));

  const taps = await page.evaluate(() => {
    const ids = ["#openFilters", "#gemMode"];
    return ids.map(sel => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      return { sel, w: r.width, h: r.height };
    });
  });
  taps.forEach(node => note(node.w >= 44 && node.h >= 44, size.width + " " + node.sel + " is at least 44px", JSON.stringify(node)));
  if (cardFloor(size)) {
    const dealt = await frontCardReport(page);
    note(dealt.w + 0.5 >= cardFloor(size), size.width + " unfiltered dealt card stays at least " + cardFloor(size) + "px wide", JSON.stringify(dealt));
  }

  for (const scenario of filterCases) {
    await page.evaluate(payload => {
      Object.assign(filters, { set: "", rarities: [], era: "", type: "", names: [], artist: "", min: null, max: null, pricePreset: "", graded: false, gem: false }, payload);
      saveFilters();
      paintChips();
      restart();
    }, scenario.filters);
    await page.waitForFunction(() => document.getElementById("resetFilters") && !document.getElementById("resetFilters").hidden);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const chips = await page.evaluate(() => {
      const reset = document.getElementById("resetFilters");
      const open = document.getElementById("openFilters");
      const gem = document.getElementById("gemMode");
      const host = document.getElementById("activeChips");
      const bar = document.getElementById("chipbar");
      const box = el => el.getBoundingClientRect();
      const inside = (inner, outer) => inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
      const hostBox = box(host);
      const barBox = box(bar);
      const rows = [...host.querySelectorAll("[data-clear], .chip-more")].filter(btn => !btn.hidden).map(btn => {
        const label = btn.querySelector(".chiplabel");
        const mark = btn.querySelector(".xmark");
        const r = box(btn);
        const xr = mark ? box(mark) : null;
        return {
          key: btn.dataset.clear || "more",
          text: (label && label.textContent) || btn.textContent.trim(),
          aria: btn.getAttribute("aria-label") || "",
          title: btn.getAttribute("title") || "",
          w: r.width,
          h: r.height,
          chipInside: inside(r, hostBox) && r.left >= -1 && r.right <= (document.documentElement.clientWidth || window.innerWidth) + 1 && r.top >= -1 && r.bottom <= (document.documentElement.clientHeight || window.innerHeight) + 1,
          xInside: !xr || (xr.width > 4 && xr.height > 4 && inside(xr, r) && inside(xr, hostBox) && xr.right <= (document.documentElement.clientWidth || window.innerWidth) + 1),
          crushed: r.width + 1 < Math.min(148, hostBox.width) && !!(label && label.scrollWidth > label.clientWidth + 1),
          top: Math.round(r.top)
        };
      });
      const gemBox = box(gem);
      const openBox = box(open);
      const resetBox = box(reset);
      return {
        reset: { w: resetBox.width, h: resetBox.height, r: resetBox.right, clip: reset.scrollWidth > reset.clientWidth + 1 },
        open: { w: openBox.width, h: openBox.height, clip: open.scrollWidth > open.clientWidth + 1, right: openBox.right },
        gem: { text: gem.textContent.trim(), aria: gem.getAttribute("aria-label") || "", w: gemBox.width, h: gemBox.height, sw: gem.scrollWidth, cw: gem.clientWidth, top: gemBox.top, fullyVisible: gemBox.left >= barBox.left - 1 && gemBox.right <= barBox.right + 1 && gemBox.right <= (document.documentElement.clientWidth || window.innerWidth) + 1 && gem.scrollWidth <= gem.clientWidth + 1 },
        openTop: openBox.top,
        resetTop: resetBox.top,
        gemTop: gemBox.top,
        rows,
        setChip: rows.find(row => row.key === "set") || null,
        more: !!host.querySelector(".chip-more"),
        lines: [...new Set(rows.map(row => row.top))].length,
        hostW: hostBox.width,
        barW: barBox.width,
        overflowX: getComputedStyle(host).overflowX,
        scroll: host.scrollWidth > host.clientWidth + 1,
        overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
      };
    });
    const tag = size.width + " " + scenario.name;
    note(chips.overflow, tag + " filtered hunt does not overflow sideways");
    note(chips.overflowX !== "auto" && chips.overflowX !== "scroll" && !chips.scroll, tag + " chips do not use sideways scroll", JSON.stringify({ overflowX: chips.overflowX, scroll: chips.scroll }));
    note(chips.reset.w >= 44 && chips.reset.h >= 44 && chips.reset.r <= size.width + 1 && !chips.reset.clip, tag + " Clear stays on screen at 44px", JSON.stringify(chips.reset));
    note(chips.open.w >= 44 && chips.open.h >= 44 && !chips.open.clip, tag + " Filters stays fully labeled", JSON.stringify(chips.open));
    note(chips.gem.w >= 44 && chips.gem.h >= 44 && (chips.gem.text === "Gemfinder" || chips.gem.text === "Gems") && (!chips.gem.aria || chips.gem.aria === chips.gem.text || chips.gem.aria.indexOf(chips.gem.text) === 0) && chips.gem.fullyVisible, tag + " Gemfinder chip stays fully labeled", JSON.stringify(chips.gem));
    note(Math.abs(chips.openTop - chips.gemTop) <= 2 && Math.abs(chips.openTop - chips.resetTop) <= 2, tag + " Filters, Gemfinder, and Clear stay on one row", JSON.stringify({ openTop: chips.openTop, gemTop: chips.gemTop, resetTop: chips.resetTop, openW: chips.open.w }));
    note(chips.open.w < size.width * 0.55, tag + " Filters does not stretch across the row", JSON.stringify(chips.open));
    note(chips.rows.length > 0, tag + " shows active chips", JSON.stringify(chips.rows));
    note(chips.lines <= chipLineCap(size), tag + " chips stay within the allowed line count", JSON.stringify({ lines: chips.lines, cap: chipLineCap(size), rows: chips.rows }));
    const dealt = await frontCardReport(page);
    note(dealt.w + 0.5 >= cardFloor(size), tag + " dealt card stays at least " + cardFloor(size) + "px wide", JSON.stringify(dealt));
    chips.rows.forEach(row => {
      note(row.w >= 44 && row.h >= 44, tag + " chip " + row.key + " is at least 44px", JSON.stringify(row));
      note(row.chipInside && row.xInside, tag + " chip " + row.key + " and its × are fully inside the chip row and viewport", JSON.stringify(row));
      note(!row.crushed, tag + " chip " + row.key + " is not squeezed into a leftover sliver", JSON.stringify(row));
      if (row.key === "type") note(row.w >= 74, tag + " Fire chip keeps its full width and ×", JSON.stringify(row));
      if (row.key !== "more") note(row.aria.indexOf(row.text) >= 0 || row.key === "set", tag + " chip " + row.key + " keeps an accessible label", JSON.stringify(row));
    });
    if (scenario.filters.set === "sv08") {
      const setName = await page.evaluate(() => setName("sv08"));
      note(/Surging Sparks/.test(setName), tag + " catalog name is Surging Sparks", setName);
      note(!!chips.setChip, tag + " shows the Surging Sparks chip", JSON.stringify(chips.setChip));
      note(chips.setChip && chips.setChip.w >= 140, tag + " Surging Sparks chip stays wide enough for its ×", JSON.stringify(chips.setChip));
    }
    if (size.width < 800) note(chips.hostW >= chips.barW - 28, tag + " active chips use the full filter row", JSON.stringify({ hostW: chips.hostW, barW: chips.barW }));
    if (scenario.name === "6 filters") note(chips.more || chips.rows.length >= 6, tag + " either shows every chip or a +N more control", JSON.stringify(chips.rows));
  }

  await page.evaluate(() => {
    filters.type = "Fire";
    filters.rarities = ["Rare Holo"];
    filters.era = "WOTC";
    filters.pricePreset = "under10";
    filters.set = "";
    filters.graded = false;
    filters.names = [];
    saveFilters();
    paintChips();
    restart();
  });
  await page.waitForFunction(() => document.getElementById("resetFilters") && !document.getElementById("resetFilters").hidden);

  await page.locator("#openFilters").click();
  await page.waitForSelector("#filterSheet:not([hidden])");
  await page.waitForFunction(() => {
    const live = document.getElementById("filterMatch");
    const text = (document.getElementById("filterMatchText") || {}).textContent || "";
    return !!(live && !live.hidden && /match|cards|Searching|None in saved/.test(text));
  });
  const sheet = await page.evaluate(() => {
    const match = document.getElementById("filterMatch") || document.getElementById("filterMatchBusy");
    const card = document.querySelector("#filterSheet .sheet-card");
    const picks = [...document.querySelectorAll("#filterSheet .huntpick, #presetSave, #sheetClear, #filterDone")].filter(el => el.offsetParent).map(el => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent || "").trim().slice(0, 32), w: r.width, h: r.height, right: r.right, left: r.left };
    });
    const mr = match.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    return {
      text: (match.innerText || "").trim(),
      matchInside: mr.left >= cr.left - 1 && mr.right <= cr.right + 1 && mr.width > 8,
      picks,
      overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    };
  });
  note(sheet.overflow && sheet.matchInside && sheet.text.length > 0, size.width + " match-count line stays on the sheet", JSON.stringify({ text: sheet.text, matchInside: sheet.matchInside }));
  sheet.picks.forEach(pick => {
    note(pick.w >= 44 && pick.h >= 44 && pick.left >= -1 && pick.right <= size.width + 1, size.width + " sheet control " + pick.text + " is tappable and on screen", JSON.stringify(pick));
  });
  await page.locator("#filterDone").click();
  await page.waitForFunction(() => document.getElementById("filterSheet").hidden);

  await page.evaluate(() => {
    generation += 1;
    pumpEpoch += 1;
    streamDone = true;
    loading = false;
    matched = 0;
    pile = [];
    document.querySelectorAll("#deck .card").forEach(node => node.remove());
    const sample = [];
    for (let i = 0; i < 5; i++) sample.push({ id: "f" + i, name: "Flame", setId: "sv1", rarity: "Rare", types: ["Fire"], price: 20, artist: "A", graded: false });
    sample.push({ id: "w", name: "Splash", setId: "sv1", rarity: "Rare", types: ["Water"], price: 80, artist: "A", graded: false });
    BinderFilterUx.previewZero(sample, filters, [
      { key: "type", label: "Fire", locked: false },
      { key: "rarities", label: "Rare Holo", locked: false },
      { key: "era", label: "WOTC", locked: false },
      { key: "price", label: "Under $10", locked: false }
    ]);
  });
  const loosen = await page.evaluate(() => {
    const button = document.getElementById("widenDeck");
    const clear = document.getElementById("clearDeck");
    const box = el => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), w: r.width, h: r.height, left: r.left, right: r.right };
    };
    return { loosen: button ? box(button) : null, clear: clear ? box(clear) : null };
  });
  note(loosen.loosen && loosen.loosen.w >= 44 && loosen.loosen.h >= 44 && loosen.loosen.right <= size.width + 1, size.width + " Loosen stays tappable and on screen", JSON.stringify(loosen));
  if (loosen.clear) note(loosen.clear.w >= 44 && loosen.clear.h >= 44 && loosen.clear.right <= size.width + 1, size.width + " Clear filters stays tappable and on screen", JSON.stringify(loosen.clear));

  await page.evaluate(() => { if (typeof showTab === "function") showTab("sets"); });
  await page.waitForFunction(() => document.querySelector("#setsScroll .set-open, #setsScroll [data-open-set]"));
  await page.evaluate(() => openSet("sv08"));
  await page.waitForSelector("#setsScroll .setname h2");
  await page.waitForFunction(() => /priced|Reading saved prices|No priced cards/.test((document.getElementById("setValueLine") || {}).textContent || ""), { timeout: 20000 }).catch(() => {});
  const setView = await page.evaluate(() => {
    const name = document.querySelector("#setsScroll .setname h2");
    const line = document.getElementById("setValueLine");
    const sorts = [...document.querySelectorAll("#setsScroll .setsort .chip")].map(el => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), w: r.width, h: r.height, left: r.left, right: r.right, clipped: el.scrollWidth > el.clientWidth + 1 };
    });
    const nr = name.getBoundingClientRect();
    const lr = line ? line.getBoundingClientRect() : null;
    return {
      name: name.textContent.trim(),
      title: name.getAttribute("title") || "",
      nameClipped: name.scrollWidth > name.clientWidth + 1,
      nameBox: { l: nr.left, r: nr.right, w: nr.width },
      line: line ? line.textContent.trim() : "",
      lineClipped: !!(line && line.scrollWidth > line.clientWidth + 1),
      lineBox: lr ? { l: lr.left, r: lr.right } : null,
      sorts,
      overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    };
  });
  note(setView.overflow && /Surging Sparks/.test(setView.name) && !setView.nameClipped && setView.title === setView.name, size.width + " set header shows the full set name", JSON.stringify(setView));
  const header = await page.evaluate(() => {
    const el = document.getElementById("context");
    return { text: (el.textContent || "").trim(), aria: el.getAttribute("aria-label") || "" };
  });
  note(header.aria.toLowerCase().startsWith(header.text.toLowerCase()) && /back to all sets/i.test(header.aria), size.width + " opened set header accessible name starts with the visible set name", JSON.stringify(header));
  await page.evaluate(source => {
    if (window.axe) return;
    const script = document.createElement("script");
    script.textContent = source;
    document.documentElement.appendChild(script);
  }, axeSource);
  const setAxe = await page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return result.violations.filter(item => item.impact === "serious" || item.impact === "critical").map(item => item.id);
  });
  note(!setAxe.length, size.width + " opened set has no serious or critical axe violations", setAxe.join(","));
  const countRule = await page.evaluate(async () => {
    showTab("hunt");
    filters.set = "sv08";
    filters.type = "";
    filters.rarities = [];
    filters.era = "";
    filters.pricePreset = "";
    filters.graded = false;
    filters.names = [];
    saveFilters();
    paintChips();
    restart();
    openFilter("all", document.getElementById("openFilters"));
    return true;
  });
  await page.waitForFunction(() => {
    const text = (document.getElementById("filterMatchText") || {}).textContent || "";
    return /cards match|Searching /.test(text);
  });
  const counted = await page.evaluate(() => {
    const text = (document.getElementById("filterMatchText") || {}).textContent || "";
    const set = (meta.sets || []).find(item => item && item.id === "sv08");
    const size = set && set.cardCount ? Number(set.cardCount.total) || Number(set.cardCount.official) || 0 : 0;
    const match = text.replace(/,/g, "").match(/(\d+)/);
    const n = match ? Number(match[1]) : 0;
    return { text, size, n, honest: /Searching /.test(text) || n >= size };
  });
  note(countRule && counted.honest && counted.size > 0, size.width + " set count never undercuts the cards the hunt deals", JSON.stringify(counted));
  await page.locator("#filterDone").click();
  note(!setView.lineClipped && setView.lineBox && setView.lineBox.l >= -1 && setView.lineBox.r <= size.width + 1, size.width + " price summary stays fully on screen", JSON.stringify(setView));
  setView.sorts.forEach(sort => {
    note(sort.w >= 44 && sort.h >= 44 && sort.left >= -1 && sort.right <= size.width + 1 && !sort.clipped, size.width + " sort " + sort.text + " is fully visible and tappable", JSON.stringify(sort));
  });
  note(!/\bNaN\b|\$0(?:\.00)?\b/.test(setView.line), size.width + " price summary has no NaN or $0", setView.line);

  await page.screenshot({ path: "/opt/cursor/artifacts/small-filters-" + size.width + "x" + size.height + ".png" });
  await page.close();
}

for (const size of views.filter(item => item.width <= 414)) {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true
  });
  page.setDefaultTimeout(25000);
  page.on("pageerror", err => errors.push(size.width + " goals " + String(err && err.message || err).split("\n")[0]));
  page.on("request", req => {
    if (/scrydex\.com/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
  });
  await page.addInitScript(goalsBoot);
  await openHunt(page);
  await page.waitForFunction(() => window.BinderGoalsUI, { timeout: 15000 }).catch(() => {});
  const scenarios = [{ name: "no filters", filters: {} }, ...filterCases];
  for (const scenario of scenarios) {
    await page.evaluate(payload => {
      Object.assign(filters, { set: "", rarities: [], era: "", type: "", names: [], artist: "", min: null, max: null, pricePreset: "", graded: false, gem: false }, payload);
      saveFilters();
      paintChips();
      restart();
    }, scenario.filters);
    if (scenario.filters.set) await page.waitForFunction(() => document.getElementById("resetFilters") && !document.getElementById("resetFilters").hidden);
    const dealt = await frontCardReport(page);
    const tag = size.width + " goals " + scenario.name;
    note(dealt.w + 0.5 >= cardFloor(size), tag + " dealt card stays at least " + cardFloor(size) + "px wide", JSON.stringify(dealt));
    if (dealt.prompt) note(dealt.dismiss, tag + " visible goals prompt can still be dismissed", JSON.stringify(dealt));
  }
  await page.close();
}

async function huntAxe(page) {
  await page.evaluate(source => {
    if (window.axe) return;
    const script = document.createElement("script");
    script.textContent = source;
    document.documentElement.appendChild(script);
  }, axeSource);
  return page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return result.violations.filter(item => item.impact === "serious" || item.impact === "critical").map(item => item.id + " " + item.nodes.slice(0, 2).map(node => (node.target || []).join(" ")).join(" | "));
  });
}

for (const size of [
  { width: 320, height: 700 },
  { width: 320, height: 568 },
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 }
]) {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1,
    hasTouch: size.width < 800,
    isMobile: size.width < 800
  });
  page.setDefaultTimeout(25000);
  page.on("pageerror", err => errors.push(size.width + "x" + size.height + " axe " + String(err && err.message || err).split("\n")[0]));
  page.on("request", req => {
    if (/scrydex\.com/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
  });
  await page.addInitScript(boot);
  await openHunt(page);
  const bare = await huntAxe(page);
  note(!bare.length, size.width + "x" + size.height + " Hunt without filters has no serious or critical axe violations", bare.join(" || "));
  await page.evaluate(() => {
    Object.assign(filters, { set: "sv08", rarities: [], era: "", type: "Fire", names: [], artist: "", min: null, max: null, pricePreset: "under10", graded: false, gem: false });
    saveFilters();
    paintChips();
    restart();
  });
  await page.waitForFunction(() => document.getElementById("resetFilters") && !document.getElementById("resetFilters").hidden);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const gemName = await page.evaluate(() => {
    const gem = document.getElementById("gemMode");
    const hint = document.getElementById("gemModeHint");
    return {
      text: (gem.textContent || "").trim(),
      aria: gem.getAttribute("aria-label") || "",
      describedby: gem.getAttribute("aria-describedby") || "",
      hint: hint ? (hint.textContent || "").trim() : ""
    };
  });
  note((!gemName.aria || gemName.aria === gemName.text || gemName.aria.indexOf(gemName.text) === 0) && gemName.describedby === "gemModeHint" && /fly under the radar/.test(gemName.hint), size.width + "x" + size.height + " Gemfinder accessible name matches the visible label", JSON.stringify(gemName));
  const filtered = await huntAxe(page);
  note(!filtered.length, size.width + "x" + size.height + " Hunt with filters has no serious or critical axe violations", filtered.join(" || "));
  await page.close();
}

const junkPage = await browser.newPage({ viewport: { width: 320, height: 700 } });
await junkPage.addInitScript(boot);
await openHunt(junkPage);
const junk = await junkPage.evaluate(() => {
  const text = document.body.innerText || "";
  const imgs = [...document.querySelectorAll("img")].filter(img => img.offsetParent && img.complete && img.naturalWidth === 0).map(img => img.currentSrc || img.src || img.alt);
  return { nan: /\bNaN\b/.test(text), zero: /(?:^|\s)\$0(?:\.00)?(?:\s|$)/.test(text), imgs, cards: document.querySelectorAll("#deck .card").length };
});
note(!junk.nan && !junk.zero, "no NaN or $0 on the hunt", JSON.stringify(junk));
note(!junk.imgs.length, "no broken visible images", junk.imgs.slice(0, 4).join(" | "));
note(junk.cards > 0, "the deck is not empty", String(junk.cards));
await junkPage.close();

const consoleErrors = errors.filter(line => !/favicon/i.test(line));
note(!consoleErrors.length, "no console errors", consoleErrors.slice(0, 8).join(" | "));

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
}
console.log("small screen filters ok");
await shutdown(0);
