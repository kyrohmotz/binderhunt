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
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");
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
})();`;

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
  { width: 1440, height: 900 }
];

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
    && hr.left >= -1 && hr.right <= window.innerWidth + 1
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

  await page.evaluate(() => {
    filters.type = "Fire";
    filters.rarities = ["Rare Holo"];
    filters.era = "WOTC";
    filters.pricePreset = "under10";
    saveFilters();
    paintChips();
    restart();
  });
  await page.waitForFunction(() => document.getElementById("resetFilters") && !document.getElementById("resetFilters").hidden);
  const chips = await page.evaluate(() => {
    const reset = document.getElementById("resetFilters").getBoundingClientRect();
    const open = document.getElementById("openFilters").getBoundingClientRect();
    const gem = document.getElementById("gemMode");
    const gemBox = gem.getBoundingClientRect();
    const host = document.getElementById("activeChips").getBoundingClientRect();
    const rows = [...document.querySelectorAll("#activeChips [data-clear]")].map(btn => {
      const label = btn.querySelector(".chiplabel");
      const r = btn.getBoundingClientRect();
      return {
        key: btn.dataset.clear,
        text: (label && label.textContent) || "",
        aria: btn.getAttribute("aria-label") || "",
        title: btn.getAttribute("title") || "",
        w: r.width,
        h: r.height,
        labelClipped: !!(label && label.scrollWidth > label.clientWidth + 1)
      };
    });
    return {
      reset: { w: reset.width, h: reset.height, r: reset.right },
      open: { w: open.width, h: open.height },
      gem: { text: gem.textContent.trim(), w: gemBox.width, h: gemBox.height, sw: gem.scrollWidth, cw: gem.clientWidth, fullyVisible: gemBox.left >= host.left - 1 && gemBox.right <= host.right + 1 && gemBox.right <= window.innerWidth + 1 },
      rows,
      overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    };
  });
  note(chips.overflow, size.width + " filtered hunt does not overflow sideways");
  note(chips.reset.w >= 44 && chips.reset.h >= 44 && chips.reset.r <= size.width + 1, size.width + " Clear stays on screen at 44px", JSON.stringify(chips.reset));
  note(chips.gem.w >= 44 && chips.gem.h >= 44 && chips.gem.sw <= chips.gem.cw + 1 && chips.gem.text === "Gemfinder" && chips.gem.fullyVisible, size.width + " Gemfinder chip stays fully labeled", JSON.stringify(chips.gem));
  chips.rows.forEach(row => {
    note(row.w >= 44 && row.h >= 44, size.width + " chip " + row.key + " is at least 44px", JSON.stringify(row));
    note(row.aria.indexOf(row.text) >= 0 && row.title === row.text, size.width + " chip " + row.key + " keeps the full label", JSON.stringify(row));
    if (size.width >= 390) note(!row.labelClipped, size.width + " chip " + row.key + " is not ellipsized", JSON.stringify(row));
  });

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
  await page.evaluate(() => {
    const tiles = [...document.querySelectorAll("[data-open-set], .set-open")];
    const evo = tiles.find(t => /evolving skies/i.test(t.textContent || "") || t.dataset.openSet === "swsh7");
    (evo || tiles[0]).click();
  });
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
  note(setView.overflow && /Evolving Skies/.test(setView.name) && !setView.nameClipped && setView.title === setView.name, size.width + " set header shows the full set name", JSON.stringify(setView));
  note(!setView.lineClipped && setView.lineBox && setView.lineBox.l >= -1 && setView.lineBox.r <= size.width + 1, size.width + " price summary stays fully on screen", JSON.stringify(setView));
  setView.sorts.forEach(sort => {
    note(sort.w >= 44 && sort.h >= 44 && sort.left >= -1 && sort.right <= size.width + 1 && !sort.clipped, size.width + " sort " + sort.text + " is fully visible and tappable", JSON.stringify(sort));
  });
  note(!/\bNaN\b|\$0(?:\.00)?\b/.test(setView.line), size.width + " price summary has no NaN or $0", setView.line);

  await page.screenshot({ path: "/opt/cursor/artifacts/small-filters-" + size.width + "x" + size.height + ".png" });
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
