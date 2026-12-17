// Set summary and card sort use the saved Scrydex file and pack pools.
// They do not call Scrydex. Run: npx -y node@22 scripts/test_set_market.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Market = require(resolve(root, "js/set-market.js"));
const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const css = readFileSync(resolve(root, "css/polish.css"), "utf8");

assert.match(sw, /const VERSION = "bh-33"/);
assert.match(sw, /"js\/set-market\.js"/);
assert.match(html, /js\/set-market\.js/);
assert.match(app, /BinderSetMarket/);
assert.match(app, /bh\.setsort\.v1|Market\.KEY|readPref/);
assert.match(css, /setvalue/);
assert.match(css, /\.chase button:focus-visible/);
assert.equal(Market.KEY, "bh.setsort.v1");
assert.doesNotMatch(readFileSync(resolve(root, "js/set-market.js"), "utf8"), /api\.scrydex\.com|tcgdex\.net/);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

assert.equal(Market.moneyText(0), "");
assert.equal(Market.moneyText(NaN), "");
assert.equal(Market.moneyText(Infinity), "");
assert.equal(Market.moneyText(0.004), "");
assert.equal(Market.moneyText(null), "");
assert.equal(Market.displayLabel({ price: 0, bucket: "common" }), "Bulk");
assert.equal(Market.displayLabel({ price: NaN, bucket: "uncommon" }), "Bulk");
assert.equal(Market.displayLabel({ price: null, bucket: "rare" }), "No price yet");
assert.equal(Market.displayLabel({ price: null, bucket: "ultra" }), "No price yet");
assert.equal(Market.displayLabel({ price: null, bucket: "" }), "No price yet");
assert.equal(Market.displayLabel({ price: 1.5, bucket: "common" }), "$1.50");
assert.equal(Market.latestRaw({ history: [{ d: "2026/10/01", v: "holofoil", m: 12 }, { d: "2026/10/28", v: "holofoil", m: 0 }, { d: "2026/10/28", v: "holofoil", m: NaN }] }), 12);
assert.equal(Market.latestRaw({ history: [{ d: "2026/10/01", v: "a", m: 4 }, { d: "2026/10/02", v: "b", m: 9 }] }), 4);
assert.equal(Market.latestRaw({ graded: [{ market: 99 }], history: [{ d: "2026/10/01", v: "a", m: 0 }] }), null);

const pool = {
  c: ["1\tCaterpie\tCommon"],
  u: ["2\tMetapod\tUncommon"],
  r: ["3\tButterfree\tRare"],
  h: ["4\tPikachu\tHolo Rare"],
  x: ["30\tUmbreon VMAX\tSecret Rare", "10\tRayquaza V\tUltra Rare"],
  a: []
};
const map = Market.raritiesFromPool(pool, "demo");
assert.equal(map.get("demo-30").rarity, "Secret Rare");
assert.equal(map.get("demo-1").bucket, "common");

const cards = [
  { id: "demo-1", localId: "1", name: "Caterpie", rarity: "Common" },
  { id: "demo-2", localId: "2", name: "Metapod", rarity: "Uncommon" },
  { id: "demo-3", localId: "3", name: "Butterfree", rarity: "Rare" },
  { id: "demo-4", localId: "4", name: "Pikachu", rarity: "Holo Rare" },
  { id: "demo-10", localId: "10", name: "Rayquaza V", rarity: "Ultra Rare" },
  { id: "demo-30", localId: "30", name: "Umbreon VMAX", rarity: "Secret Rare" },
  { id: "demo-30", localId: "30", name: "duplicate", rarity: "Secret Rare" },
  { id: "demo-8", localId: "8", name: "Mystery" }
];
const cache = {
  "demo-1": { name: "Caterpie", history: [{ d: "2026/10/01", v: "normal", m: 0 }] },
  "demo-4": { name: "Pikachu", history: [{ d: "2026/10/01", v: "holofoil", m: 1.25 }, { d: "2026/11/01", v: "holofoil", m: NaN }] },
  "demo-10": { name: "Rayquaza V", history: [{ d: "2026/10/01", v: "holofoil", m: 40 }] },
  "demo-30": { name: "Umbreon VMAX", history: [{ d: "2026/10/01", v: "holofoil", m: 200 }, { d: "2026/09/01", v: "holofoil", m: 900 }] },
  "demo-8": { name: "Mystery", history: [{ d: "nope", v: "a", m: 5 }] }
};
const rows = Market.decorate(cards, cache, map);
assert.equal(rows.length, 7);
assert.equal(rows.find(row => row.id === "demo-1").label, "Bulk");
assert.equal(rows.find(row => row.id === "demo-3").label, "No price yet");
assert.equal(rows.find(row => row.id === "demo-8").label, "No price yet");
assert.equal(rows.find(row => row.id === "demo-30").price, 200);
const sum = Market.summary(rows);
assert.equal(sum.priced, 3);
assert.equal(sum.total, 241.25);
assert.equal(sum.totalLabel, "$241.25");
assert.equal(sum.line, "3 cards priced · $241.25 for one of each");
assert.deepEqual(sum.chase.map(row => row.id), ["demo-30", "demo-10", "demo-4"]);
assert.ok(!/NaN|\$0(?:\.00)?(?:\s|$)/.test(sum.line));
assert.deepEqual(Market.sortCards(rows, "number").map(row => row.id), ["demo-1", "demo-2", "demo-3", "demo-4", "demo-8", "demo-10", "demo-30"]);
assert.deepEqual(Market.sortCards(rows, "price-desc").map(row => row.id), ["demo-30", "demo-10", "demo-4", "demo-1", "demo-2", "demo-3", "demo-8"]);
assert.deepEqual(Market.sortCards(rows, "price-asc").map(row => row.id), ["demo-4", "demo-10", "demo-30", "demo-1", "demo-2", "demo-3", "demo-8"]);
assert.deepEqual(Market.sortCards(rows, "rarity").map(row => row.id), ["demo-30", "demo-10", "demo-4", "demo-3", "demo-2", "demo-1", "demo-8"]);
assert.deepEqual(Market.sortCards(rows, "nope").map(row => row.id), Market.sortCards(rows, "number").map(row => row.id));
const original = rows.map(row => row.id);
Market.sortCards(rows, "price-desc");
assert.deepEqual(rows.map(row => row.id), original);

const mem = {
  bag: { binderhuntWish: "[]", "bh.owned.v1": "{\"v\":1}", "bh.setprogress.v1": "{\"v\":1,\"sort\":\"closest\"}" },
  getItem(key) { return Object.prototype.hasOwnProperty.call(this.bag, key) ? this.bag[key] : null; },
  setItem(key, value) { this.bag[key] = String(value); }
};
assert.equal(Market.readPref(mem).sort, "number");
const wrote = Market.writePref(mem, "price-desc");
assert.deepEqual(wrote, { v: 1, sort: "price-desc" });
assert.equal(Market.readPref(mem).sort, "price-desc");
assert.equal(mem.getItem("binderhuntWish"), "[]");
assert.equal(mem.getItem("bh.owned.v1"), "{\"v\":1}");
assert.equal(mem.getItem("bh.setprogress.v1"), "{\"v\":1,\"sort\":\"closest\"}");
Market.writePref(mem, "closest");
assert.equal(Market.readPref(mem).sort, "number");
mem.setItem(Market.KEY, "{");
assert.deepEqual(Market.readPref(mem), { v: 1, sort: "number" });
assert.equal(mem.getItem("bh.setprogress.v1"), "{\"v\":1,\"sort\":\"closest\"}");

const fileCache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8")).cards;
const pools = JSON.parse(readFileSync(resolve(root, "data/pack-pools.json"), "utf8"));
const skiesMap = Market.raritiesFromPool(pools.sets.swsh7, "swsh7");
const skies = Market.decorate(Market.cacheCards("swsh7", fileCache), fileCache, skiesMap);
const skiesSum = Market.summary(skies);
assert.equal(skiesMap.get("swsh7-215").rarity, "Secret Rare");
assert.ok(skiesSum.priced >= 20, "evolving skies priced " + skiesSum.priced);
assert.equal(skiesSum.chase[0].id, "swsh7-215");
assert.equal(skiesSum.chase[0].name, "Umbreon VMAX");
assert.ok(skiesSum.chase[0].price > 2000);
assert.equal(skiesSum.chase.length, 5);
assert.ok(skiesSum.total > 1000);
assert.match(skiesSum.line, /^\d+ cards priced · \$[\d,]+\.\d{2} for one of each$/);
assert.doesNotMatch(skiesSum.line, /NaN|\$0\.00|\b\$0\b/);
assert.ok(skiesSum.chase.every(row => row.price >= 0.01 && !/NaN|\$0/.test(row.label)));
const skiesHigh = Market.sortCards(skies, "price-desc");
const skiesLow = Market.sortCards(skies, "price-asc");
assert.equal(skiesHigh[0].id, "swsh7-215");
assert.ok(skiesLow[0].price <= skiesLow[1].price);
assert.ok(skiesLow.every((row, i) => i === 0 || row.price == null || skiesLow[i - 1].price != null));
assert.ok(skiesHigh.filter(row => row.price == null).length === 0 || skiesHigh[skiesHigh.length - 1].price == null);
console.log("evolving skies", skiesSum.line, skiesSum.chase.map(row => row.label + " " + row.name).join(" | "));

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
  localStorage.setItem("bh.filters.v3", JSON.stringify({ set:"", rarities:[], era:"", type:"", names:[], artist:"", min:null, max:null, pricePreset:"", graded:false, gem:false }));
  localStorage.setItem("bh.settings.v1", JSON.stringify({ sound:false, haptics:false, reduce:"on", currency:"USD" }));
  localStorage.setItem("bh.owned.v1", JSON.stringify({ v:1, ids:[], sets:{}, celebrated:[], seeded:true }));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.pwa.v1", JSON.stringify({ swipes:0, dismissed:true }));
  localStorage.setItem("binderhuntWish", JSON.stringify([]));
  localStorage.setItem("bh.binders.v1", JSON.stringify({ discoveryId:"", binders:[{ id:"keep", name:"Keep", color:"#E9D5C0", cards:[], theme:{ kind:"none" }, charm:"none" }] }));
  localStorage.removeItem("bh.setsort.v1");
})();`;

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

function badMoney(text) {
  if (/NaN|Infinity/.test(text)) return "NaN";
  if (/\$0\.00\b/.test(text)) return "$0.00";
  if (/\$0(?![\d.])/.test(text)) return "$0";
  return "";
}

const sizes = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 }
];
const sorts = [
  ["number", "Number"],
  ["price-desc", "Price high to low"],
  ["price-asc", "Price low to high"],
  ["rarity", "Rarity"]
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
    await page.waitForFunction(() => typeof renderSets === "function" && typeof openSet === "function", null, { timeout: 20000 });
    await page.waitForFunction(() => meta && meta.ready && scrydex && scrydex.ready, null, { timeout: 120000 });
    await page.getByRole("button", { name: "Sets", exact: true }).click();
    await page.waitForSelector("#setFind");
    await page.locator(".set-open[data-set='swsh7']").click();
    await page.waitForSelector("#setValueLine");
    await page.waitForFunction(() => /cards priced/.test((document.getElementById("setValueLine") || {}).textContent || ""), null, { timeout: 20000 });
    await page.waitForSelector("#setPockets .pocket .open");
    await page.waitForFunction(() => {
      const img = document.querySelector("#setPockets img");
      return !!(img && img.complete && img.naturalWidth > 0);
    }, null, { timeout: 20000 }).catch(() => {});

    const summary = await page.locator("#setValueLine").innerText();
    note(/^\d+ cards priced · \$[\d,]+\.\d{2} for one of each$/.test(summary), size.name + " summary line", summary);
    note(!badMoney(summary), size.name + " summary has no zero price", summary);
    const chase = await page.evaluate(() => [...document.querySelectorAll(".chase button")].map(button => button.getAttribute("aria-label")));
    note(chase.length === 5 && /Umbreon VMAX/.test(chase[0] || ""), size.name + " top chase is Umbreon", chase.join(" | "));
    note(chase.every(label => label && !/NaN|\$0(?:\.00)?(?!\d)/.test(label)), size.name + " chase labels are priced", chase.join(" | "));

    for (const [id, label] of sorts) {
      await page.locator("#setSort-" + id).click();
      await page.waitForFunction(sortId => document.getElementById("setSort-" + sortId) && document.getElementById("setSort-" + sortId).getAttribute("aria-checked") === "true", id);
      const view = await page.evaluate(() => {
        const text = document.getElementById("setsScroll").innerText;
        const pockets = [...document.querySelectorAll("#setPockets .pocket .open")].map(button => button.getAttribute("aria-label"));
        const boxes = ["#setValueLine", ".setsort", "#setPockets .pocket"].map(sel => {
          const node = document.querySelector(sel);
          if (!node) return null;
          const box = node.getBoundingClientRect();
          return { sel, top: box.top, bottom: box.bottom, left: box.left, right: box.right, h: box.height, w: box.width };
        });
        const cut = [...document.querySelectorAll(".pocket-price, .chase-name, .chase-price")].filter(el => el.scrollWidth > el.clientWidth + 2).map(el => el.textContent);
        const chaseBox = document.querySelector(".chase");
        const chaseRect = chaseBox ? chaseBox.getBoundingClientRect() : null;
        const root = document.getElementById("setsScroll");
        return {
          text,
          pockets,
          boxes,
          cut,
          chase: chaseRect ? { top: chaseRect.top, bottom: chaseRect.bottom, left: chaseRect.left, right: chaseRect.right } : null,
          clip: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 || root.scrollWidth > root.clientWidth + 2,
          checked: document.querySelector(".setsort [aria-checked='true']").textContent
        };
      });
      note(view.checked === label, size.name + " " + label + " is selected", view.checked);
      note(!badMoney(view.text), size.name + " " + label + " shows no $0 or NaN", badMoney(view.text));
      note(!view.clip, size.name + " " + label + " does not clip sideways");
      note(view.boxes.every(box => box && box.w > 40 && box.h > 12 && box.left >= -1 && box.right <= size.width + 1 && box.top >= -1 && box.bottom <= size.height + 1), size.name + " " + label + " summary and first cards stay on screen", JSON.stringify(view.boxes));
      note(!view.cut.length, size.name + " " + label + " prices and chase names are fully visible", (view.cut || []).join(" | "));
      note(view.chase && view.chase.left >= -1 && view.chase.right <= size.width + 1 && view.chase.top >= -1 && view.chase.bottom <= size.height + 1, size.name + " " + label + " chase row stays on screen", JSON.stringify(view.chase));
      const shot = "/opt/cursor/artifacts/set-summary-" + id + "-" + size.name + ".png";
      await page.evaluate(() => { document.getElementById("setsScroll").scrollTop = 0; });
      await page.waitForFunction(() => {
        const img = document.querySelector("#setPockets img");
        return !!(img && img.complete && img.naturalWidth > 0);
      }, null, { timeout: 12000 }).catch(() => {});
      await page.screenshot({ path: shot });
      const pager = await page.evaluate(() => {
        const next = document.getElementById("setNext");
        next.scrollIntoView({ block: "nearest" });
        const box = next.getBoundingClientRect();
        const root = document.getElementById("setsScroll");
        return {
          top: box.top, bottom: box.bottom, left: box.left, right: box.right, h: box.height, w: box.width,
          overflow: getComputedStyle(root).overflowY
        };
      });
      note(pager.h >= 44 && pager.w >= 36 && pager.left >= -1 && pager.right <= size.width + 1 && pager.top >= -1 && pager.bottom <= size.height + 1, size.name + " " + label + " page control is fully on screen", JSON.stringify(pager));
      await page.evaluate(() => { document.getElementById("setsScroll").scrollTop = 0; });
      const png = readFileSync(shot);
      note(png.readUInt32BE(16) === size.width && png.readUInt32BE(20) === size.height, size.name + " " + label + " screenshot size");
      if (id === "number") {
        note(view.pockets.some(labelText => /Bulk|No price yet/.test(labelText || "")), size.name + " unpriced cards say Bulk or no price", view.pockets.slice(0, 3).join(" | "));
        note(!view.pockets.some(labelText => /\$0(?:\.00)?\b|NaN/.test(labelText || "")), size.name + " pocket prices skip zero");
      }
      if (id === "price-desc") note(/Umbreon VMAX/.test(view.pockets[0] || ""), size.name + " high price starts with Umbreon", view.pockets[0]);
      if (id === "price-asc") note(/\$28\.03/.test(view.pockets[0] || "") && !/Bulk|No price yet/.test(view.pockets[0] || ""), size.name + " low price starts with the cheapest priced card", view.pockets[0]);
      if (id === "rarity") note(!/^[^,]*,[^,]*, #1,/.test(view.pockets[0] || ""), size.name + " rarity sort is not collector number order", view.pockets[0]);
    }

    const stored = await page.evaluate(() => localStorage.getItem("bh.setsort.v1"));
    note(stored && JSON.parse(stored).v === 1 && JSON.parse(stored).sort === "rarity", size.name + " sort key", stored);
    const kept = await page.evaluate(() => ({
      wish: localStorage.getItem("binderhuntWish"),
      owned: localStorage.getItem("bh.owned.v1"),
      progress: localStorage.getItem("bh.setprogress.v1")
    }));
    note(kept.wish === "[]" && /"ids":\[\]/.test(kept.owned || "") && !kept.progress, size.name + " sort leaves other keys alone");

    await page.locator("#setSort-number").focus();
    await page.keyboard.press("ArrowRight");
    const moved = await page.evaluate(() => ({
      checked: (document.getElementById("setSort-price-desc") || {}).getAttribute && document.getElementById("setSort-price-desc").getAttribute("aria-checked"),
      focus: document.activeElement && document.activeElement.id,
      sort: JSON.parse(localStorage.getItem("bh.setsort.v1") || "null").sort
    }));
    note(moved.checked === "true" && moved.focus === "setSort-price-desc" && moved.sort === "price-desc", size.name + " arrow key changes the sort", JSON.stringify(moved));

    const chaseName = await page.locator(".chase button").first().getAttribute("data-chase-name");
    await page.locator(".chase button").first().click();
    let opened = false;
    try {
      await page.waitForFunction(name => {
        const title = document.getElementById("profileTitle");
        const text = title ? title.textContent.replace(/\s+/g, " ").trim() : "";
        return text === name || text.indexOf(name) === 0;
      }, chaseName, { timeout: 15000 });
      opened = true;
    } catch (e) {
      const debug = await page.evaluate(() => ({
        title: (document.getElementById("profileTitle") || {}).textContent || "",
        hidden: !!(document.getElementById("profile") && document.getElementById("profile").hidden),
        text: ((document.getElementById("profile") || {}).innerText || "").slice(0, 300)
      }));
      note(false, size.name + " chase card opens the profile", chaseName + " " + JSON.stringify(debug));
    }
    if (opened) note(true, size.name + " chase card opens the profile", chaseName);
    const close = page.locator("#closeProfile");
    if (await close.count()) await close.click();

    note(!errors.length, size.name + " no console errors", errors.join(" | "));
    note(!scrydexHits.length, size.name + " no Scrydex calls", scrydexHits.join(" "));
    await page.close();
  }
} catch (err) {
  problems.push(String(err && err.stack || err));
  console.log("FAIL", err);
}

if (problems.length) {
  console.log(problems.length + " problem" + (problems.length === 1 ? "" : "s"));
  await shutdown(1);
}
console.log("set market ok");
await shutdown(0);
