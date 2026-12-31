// Your 2026 BinderHunt Wrapped is built from localStorage and cached site data.
// Empty collections get a short invite. Prices never render as NaN or $0.
// Run: npx -y node@22 scripts/test_wrapped.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/art.js"));
require(resolve(root, "js/raw-price.js"));
require(resolve(root, "js/browse.js"));
require(resolve(root, "js/value.js"));
require(resolve(root, "js/price-history.js"));
require(resolve(root, "js/set-progress.js"));
const Wrapped = require(resolve(root, "js/wrapped.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const css = readFileSync(resolve(root, "css/wrapped.css"), "utf8");
const source = readFileSync(resolve(root, "js/wrapped.js"), "utf8");
const valueUi = readFileSync(resolve(root, "js/value-ui.js"), "utf8");
const milestones = readFileSync(resolve(root, "js/milestones.js"), "utf8");

assert.match(sw, /const VERSION = "bh-46"/);
assert.match(sw, /"js\/wrapped\.js"/);
assert.match(sw, /"css\/wrapped\.css"/);
assert.equal(html.includes("js/wrapped.js"), false, "wrapped stays out of the first script list");
assert.equal(html.includes("css/wrapped.css"), false, "wrapped css loads when the recap opens");
assert.match(app, /bh\.wrapped\.v1/);
assert.match(app, /js\/wrapped\.js/);
assert.match(app, /css\/wrapped\.css/);
assert.match(app, /data-open-wrapped/);
assert.match(valueUi, /Your 2026 Wrapped/);
assert.match(valueUi, /data-open-wrapped/);
assert.match(milestones, /data-open-wrapped/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(source, /role="dialog"/);
assert.match(source, /aria-modal/);
assert.doesNotMatch(source, /scrydex\.io|api\.scrydex/i);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory(seed) {
  const mem = new Map(Object.entries(seed || {}));
  return {
    getItem(key) { return mem.has(key) ? mem.get(key) : null; },
    setItem(key, value) { mem.set(key, String(value)); },
    dump() { return mem; }
  };
}

const emptyStore = memory();
const empty = Wrapped.collect({ storage: emptyStore, cards: {} });
assert.equal(empty.empty, true);
const emptySlides = Wrapped.slidesFrom(empty);
assert.ok(emptySlides.length >= 2 && emptySlides.length <= 8);
assert.equal(emptySlides[0].id, "hello");
assert.equal(emptySlides[emptySlides.length - 1].hunt, true);
assert.equal(JSON.stringify(emptySlides).includes("NaN"), false);
assert.equal(/\$0(?:\.00)?\b/.test(JSON.stringify(emptySlides)), false);
assert.equal(Wrapped.readCounter(emptyStore).swipes, 0);
assert.equal(emptyStore.getItem("bh.wrapped.v1"), null, "a blank visit does not invent a counter");

const noted = memory();
Wrapped.note(noted, "swipe");
Wrapped.note(noted, "save");
assert.equal(Wrapped.readCounter(noted).swipes, 1);
assert.equal(Wrapped.readCounter(noted).saves, 1);

assert.equal(Wrapped.moneyText(0), "");
assert.equal(Wrapped.moneyText(NaN), "");
assert.equal(Wrapped.moneyText(0.004), "");
assert.match(Wrapped.moneyText(12.5), /^\$12\.50$/);

const cache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const history = JSON.parse(readFileSync(resolve(root, "data/price-history.json"), "utf8"));
const wish = [
  { id: "sv08.5-161", name: "Umbreon ex", set: "Prismatic Evolutions", setId: "sv08.5", number: "161", thumb: "https://assets.tcgdex.net/en/sv/sv08.5/161/low.webp", img: "https://assets.tcgdex.net/en/sv/sv08.5/161/high.webp" },
  { id: "sv04.5-232", name: "Mew ex", set: "Paldean Fates", setId: "sv04.5", number: "232", thumb: "https://assets.tcgdex.net/en/sv/sv04.5/232/low.webp" },
  { id: "sv06-188", name: "Eevee", set: "Twilight Masquerade", setId: "sv06", number: "188" },
  { id: "base1-10", name: "Mewtwo", set: "Base", setId: "base1", number: "10" },
  { id: "neo1-9", name: "Lugia", set: "Neo Genesis", setId: "neo1", number: "9" }
];
const seeded = memory({
  binderhuntWish: JSON.stringify(wish),
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["base1-4", "base1-2", "base1-15", "swsh7-215", "sv03.5-173"], sets: {}, celebrated: [], seeded: true }),
  "bh.rips.v1": JSON.stringify({
    v: 1,
    rips: [{ at: Date.now(), day: "2026-12-01", setId: "base1", setName: "Base", cards: [{ id: "base1-4", name: "Charizard" }], best: { id: "base1-4", name: "Charizard", price: 350 }, count: 1 }],
    best: { id: "base1-4", name: "Charizard", price: 350 }
  }),
  "bh.milestones.v1": JSON.stringify({ v: 1, boot: {}, seen: ["wish-10", "owned-10"] }),
  "bh.binders.v1": JSON.stringify({ discoveryId: "", binders: [{ id: "b1", name: "Fire shelf", cards: [] }] }),
  "bh.log.v1": JSON.stringify({ v: 1, days: ["2026-12-01"], events: [{ t: "2026-12-01", k: "save", id: "sv08.5-161" }, { t: "2026-12-02", k: "own", id: "base1-4" }] }),
  "bh.pwa.v1": JSON.stringify({ swipes: 18 })
});
const recap = Wrapped.collect({
  storage: seeded,
  cards: cache.cards,
  priceHistory: history,
  wish: wish,
  ownedIds: ["base1-4", "base1-2", "base1-15", "swsh7-215", "sv03.5-173"],
  setNames: { base1: "Base", "sv08.5": "Prismatic Evolutions" }
});
assert.equal(recap.empty, false);
assert.equal(recap.ownedCount, 5);
assert.equal(recap.wishCount, 5);
assert.ok(recap.ownedTotal >= 0.01, "owned Charizard and friends have a cached price");
assert.ok(recap.jewel && recap.jewel.price >= 0.01);
assert.ok(recap.species && recap.species.name);
assert.ok(recap.chase.length >= 1);
assert.ok(recap.chaseTotal >= 0.01);
assert.equal(recap.rips, 1);
assert.equal(recap.milestones.length, 2);
const recapSlides = Wrapped.slidesFrom(recap);
assert.ok(recapSlides.length >= 5 && recapSlides.length <= 8, "seeded recap stays within 5–8 slides");
assert.equal(recapSlides[recapSlides.length - 1].save, true);
const blob = JSON.stringify(recapSlides);
assert.equal(blob.includes("NaN"), false);
assert.equal(blob.includes("undefined"), false);
assert.equal(/\$0(?:\.00)?\b/.test(blob), false);
assert.match(blob, /2026/);
assert.match(blob, /Charizard|Umbreon|Pikachu|collection|Owned/i);
assert.ok(recapSlides.some(slide => slide.id === "chase"), "seeded recap keeps the 2027 chase slide");

const mewtwoMove = Wrapped.historyMove("base1-10", history, cache.cards["base1-10"]);
assert.equal(mewtwoMove, null, "Mewtwo's standard holofoil fell, so Shadowless is not the gainer");
const charizardMove = Wrapped.historyMove("base1-4", history, cache.cards["base1-4"]);
assert.ok(charizardMove && charizardMove.delta >= 0.01, "Charizard's standard holofoil climbed");
assert.equal(charizardMove.variant, "unlimitedHolofoil");
assert.notEqual(recap.gainer && recap.gainer.name, "Mewtwo", "Price first does not credit Mewtwo's Shadowless climb");
if (recap.gainer) assert.notEqual(recap.gainer.delta, 154.88);

const specialtyOnly = {
  name: "Mewtwo",
  history: [
    { d: "2026/09/21", v: "unlimitedHolofoil", m: 92.88 },
    { d: "2026/12/19", v: "unlimitedHolofoil", m: 80.31 },
    { d: "2026/09/21", v: "unlimitedShadowlessHolofoil", m: 280.10 },
    { d: "2026/12/19", v: "unlimitedShadowlessHolofoil", m: 434.98 },
    { d: "2026/09/21", v: "firstEditionShadowlessHolofoil", m: 300 },
    { d: "2026/12/19", v: "firstEditionShadowlessHolofoil", m: 480 }
  ]
};
assert.equal(Wrapped.historyMove("base1-10", null, specialtyOnly), null, "a down standard printing ignores Shadowless and 1st Edition jumps");

const flatStandard = {
  name: "Mewtwo",
  history: [
    { d: "2026/09/21", v: "unlimitedHolofoil", m: 80.31 },
    { d: "2026/12/19", v: "unlimitedHolofoil", m: 80.31 },
    { d: "2026/09/21", v: "unlimitedShadowlessHolofoil", m: 280.10 },
    { d: "2026/12/19", v: "unlimitedShadowlessHolofoil", m: 434.98 }
  ]
};
assert.equal(Wrapped.historyMove("flat-1", null, flatStandard), null, "a flat standard printing ignores a Shadowless climb");

const standardClimb = {
  name: "Charizard",
  history: [
    { d: "2026/09/22", v: "unlimitedHolofoil", m: 944.53 },
    { d: "2026/12/21", v: "unlimitedHolofoil", m: 1019.67 },
    { d: "2026/11/05", v: "firstEditionShadowlessHolofoil", m: 1000 },
    { d: "2026/12/21", v: "firstEditionShadowlessHolofoil", m: 500 }
  ]
};
const standardMove = Wrapped.historyMove("base1-4", null, standardClimb);
assert.ok(standardMove && Math.abs(standardMove.delta - 75.14) < 0.001);
assert.equal(standardMove.variant, "unlimitedHolofoil");

console.log("wrapped math ok", {
  slides: recapSlides.map(slide => slide.id),
  owned: recap.ownedTotal,
  jewel: recap.jewel && recap.jewel.name,
  gainer: recap.gainer && recap.gainer.name
});

const PORT = 8841;
const vendor = "/tmp/binderhunt-playwright";
if (!existsSync(vendor + "/node_modules/playwright-core/package.json")) {
  mkdirSync(vendor, { recursive: true });
  const install = spawnSync("npm", ["install", "--prefix", vendor, "playwright-core"], { stdio: "inherit" });
  if (install.status) process.exit(install.status || 1);
}
const pwRequire = createRequire(vendor + "/node_modules/playwright-core/package.json");
const { chromium } = pwRequire("playwright-core");

mkdirSync("/opt/cursor/artifacts", { recursive: true });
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
      const res = await fetch("http://127.0.0.1:" + PORT + "/js/wrapped.js", { signal: AbortSignal.timeout(500) });
      if (res.ok) { await res.arrayBuffer(); return; }
    } catch (e) {}
    await sleep(100);
  }
  throw new Error("local server did not start");
}

const nyToday = (() => {
  const bag = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).forEach(part => { bag[part.type] = part.value; });
  return bag.year + "-" + bag.month + "-" + bag.day;
})();

const quiet = `
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],min:null,max:null,pricePreset:"",graded:false}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"on",currency:"USD"}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({v:1,current:0,best:0,lastPlayed:"",prompted:"${nyToday}",days:{}}));
`;

const seededBoot = quiet + `
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[{id:"b1",name:"Fire shelf",color:"#F6C9C9",cards:[]}]}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:["base1-4","base1-2","base1-15","swsh7-215","sv03.5-173"],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("binderhuntWish", JSON.stringify(${JSON.stringify(wish)}));
  localStorage.setItem("bh.rips.v1", JSON.stringify({v:1,rips:[{at:1,day:"2026-12-01",setId:"base1",setName:"Base",cards:[{id:"base1-4",name:"Charizard"}],best:{id:"base1-4",name:"Charizard",price:350},count:1}],best:{id:"base1-4",name:"Charizard",price:350}}));
  localStorage.setItem("bh.milestones.v1", JSON.stringify({v:1,boot:{wish:true,owned:true},seen:["wish-10","owned-10"]}));
  localStorage.setItem("bh.log.v1", JSON.stringify({v:1,days:["2026-12-01"],events:[{t:"2026-12-01",k:"save",id:"sv08.5-161"}]}));
`;

async function openPage(width, height, init) {
  const context = await browser.newContext({
    viewport: { width, height },
    acceptDownloads: true
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", err => errors.push(String(err)));
  page.on("console", msg => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.addInitScript(init);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof showTab === "function");
  return { context, page, errors };
}

async function openWrapped(page) {
  await page.evaluate(() => showTab("value"));
  await page.waitForSelector("[data-open-wrapped]", { timeout: 25000 });
  const loadedBefore = await page.evaluate(() => !!document.querySelector('script[src="js/wrapped.js"]'));
  note(loadedBefore === false, "wrapped.js stays unloaded until the recap opens");
  await page.click("[data-open-wrapped]");
  await page.waitForSelector("#wrappedSheet:not([hidden])");
  await page.waitForFunction(() => {
    const title = document.getElementById("wrappedTitle");
    return title && !/Gathering your year/.test(title.textContent || "");
  });
}

async function slideReport(page) {
  return page.evaluate(() => {
    const sheet = document.getElementById("wrappedSheet");
    const dialog = sheet && sheet.querySelector("[role=dialog]");
    const title = document.getElementById("wrappedTitle");
    const body = document.getElementById("wrappedBody");
    const text = ((title && title.textContent) || "") + " " + ((body && body.textContent) || "");
    const imgs = [...(sheet ? sheet.querySelectorAll("img") : [])];
    const broken = imgs.filter(img => img.complete && img.naturalWidth === 0).map(img => img.src);
    const box = dialog ? dialog.getBoundingClientRect() : { width: 0, height: 0, top: 0, left: 0 };
    return {
      hidden: !sheet || sheet.hidden,
      role: dialog && dialog.getAttribute("role"),
      modal: dialog && dialog.getAttribute("aria-modal"),
      title: title ? title.textContent : "",
      text: text,
      broken: broken,
      dots: sheet ? sheet.querySelectorAll(".wrapped-dot").length : 0,
      close: !!document.getElementById("wrappedClose"),
      back: !!document.getElementById("wrappedBack"),
      next: !!document.getElementById("wrappedNext"),
      clipped: box.width < 200 || box.height < 200,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  });
}

async function walkSlides(page, how) {
  const seen = [];
  let swipeMoves = 0;
  for (let i = 0; i < 10; i++) {
    const report = await slideReport(page);
    seen.push(report.title);
    note(!report.hidden, how + " sheet stays open on slide " + (i + 1));
    note(report.role === "dialog" && report.modal === "true", how + " dialog semantics");
    note(!/NaN|undefined|\$0(?:\.00)?\b/.test(report.text), how + " slide text is clean", report.text);
    note(report.broken.length === 0, how + " no broken images", report.broken.join(", "));
    note(!report.clipped && !report.overflowX, how + " slide is not clipped");
    const next = await page.$("#wrappedNext");
    const label = next ? await next.textContent() : "";
    if (label === "Done") break;
    if (how === "keys") await page.keyboard.press("ArrowRight");
    else if (how === "swipe") {
      const before = (await slideReport(page)).title;
      const stage = await page.$("#wrappedStage");
      const box = await stage.boundingBox();
      const y = box.y + Math.min(box.height * 0.32, 160);
      await page.mouse.move(box.x + box.width * 0.82, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.18, y, { steps: 10 });
      await page.mouse.up();
      await sleep(40);
      const after = (await slideReport(page)).title;
      if (after !== before) swipeMoves += 1;
      else await page.click("#wrappedNext");
    } else await page.click("#wrappedNext");
    await sleep(80);
  }
  seen.swipeMoves = swipeMoves;
  return seen;
}

try {
  await waitServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: existsSync("/usr/local/bin/google-chrome") ? "/usr/local/bin/google-chrome" : undefined
  });

  for (const view of [{ w: 390, h: 844, name: "phone" }, { w: 1440, h: 900, name: "desktop" }]) {
    const emptyPage = await openPage(view.w, view.h, quiet);
    await openWrapped(emptyPage.page);
    const emptyReport = await slideReport(emptyPage.page);
    note(/2026/.test(emptyReport.title) || /Wrapped/.test(emptyReport.title), view.name + " empty recap opens", emptyReport.title);
    note(!/NaN|undefined|error/i.test(emptyReport.text), view.name + " empty recap is friendly", emptyReport.text);
    await emptyPage.page.screenshot({ path: "/opt/cursor/artifacts/wrapped_empty_" + view.name + ".png", fullPage: false });
    await emptyPage.page.keyboard.press("Escape");
    await emptyPage.page.waitForFunction(() => {
      const sheet = document.getElementById("wrappedSheet");
      return !sheet || sheet.hidden;
    });
    note(emptyPage.errors.filter(line => !/favicon|Download the React DevTools/i.test(line)).length === 0, view.name + " empty console is clean", emptyPage.errors.join(" | "));
    await emptyPage.context.close();

    const seededPage = await openPage(view.w, view.h, seededBoot);
    await seededPage.page.evaluate(() => showTab("value"));
    await seededPage.page.waitForSelector("[data-open-wrapped]", { timeout: 25000 });
    await seededPage.page.screenshot({ path: "/opt/cursor/artifacts/wrapped_value_tab_" + view.name + ".png", fullPage: false });
    await openWrapped(seededPage.page);
    const first = await slideReport(seededPage.page);
    note(first.dots >= 5 && first.dots <= 8, view.name + " seeded recap has 5–8 slides", String(first.dots));
    await seededPage.page.screenshot({ path: "/opt/cursor/artifacts/wrapped_seeded_" + view.name + ".png", fullPage: false });
    const how = view.name === "phone" ? "swipe" : "keys";
    const titles = await walkSlides(seededPage.page, how);
    if (view.name === "phone") {
      await seededPage.page.click("#wrappedBack");
      await sleep(60);
      const beforeTap = (await slideReport(seededPage.page)).title;
      const stage = await seededPage.page.$("#wrappedStage");
      const box = await stage.boundingBox();
      await seededPage.page.mouse.click(box.x + box.width * 0.72, box.y + Math.min(box.height * 0.4, 200));
      await sleep(60);
      const afterTap = (await slideReport(seededPage.page)).title;
      note(afterTap !== beforeTap, "phone tap advances a slide", beforeTap + " -> " + afterTap);
    }
    note(titles.length >= 5, view.name + " walked the story", titles.join(" / "));
    const last = await slideReport(seededPage.page);
    const save = await seededPage.page.$("#wrappedSave");
    note(!!save, view.name + " final slide has Save image", last.title);
    if (save) {
      const downloadPromise = seededPage.page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
      await seededPage.page.click("#wrappedSave");
      const download = await downloadPromise;
      note(!!download, view.name + " PNG download starts");
      if (download) {
        const dest = "/opt/cursor/artifacts/binderhunt-2026-wrapped-" + view.name + ".png";
        await download.saveAs(dest);
        const buf = readFileSync(dest);
        note(buf.length > 1000 && buf[0] === 0x89 && buf[1] === 0x50, view.name + " PNG looks like a PNG", String(buf.length));
        const lines = await seededPage.page.evaluate(() => BinderWrapped.summaryLines(BinderWrapped.collect({ storage: localStorage, cards: (typeof scrydex !== "undefined" && scrydex.cards) || {} })));
        note(lines.some(row => row.label === "Cards owned" && row.value === "5"), view.name + " PNG counts stay numeric", JSON.stringify(lines));
      }
    }
    await seededPage.page.screenshot({ path: "/opt/cursor/artifacts/wrapped_finale_" + view.name + ".png", fullPage: false });
    await seededPage.page.click("#wrappedClose");
    await seededPage.page.evaluate(() => showTab("hunt"));
    await seededPage.page.waitForSelector("#deck .card, #deck .empty-state, #deck .ph", { timeout: 25000 });
    const deckBefore = await seededPage.page.evaluate(() => document.querySelectorAll("#deck .card").length);
    await seededPage.page.click("#save");
    await sleep(400);
    const deckAfter = await seededPage.page.evaluate(() => ({
      cards: document.querySelectorAll("#deck .card").length,
      empty: !!document.querySelector("#deck .empty-state"),
      wrapped: JSON.parse(localStorage.getItem("bh.wrapped.v1") || "null")
    }));
    note(deckBefore > 0, view.name + " swipe deck still has cards", String(deckBefore));
    note(deckAfter.cards > 0 || !deckAfter.empty, view.name + " swipe deck did not run dry");
    note(deckAfter.wrapped && deckAfter.wrapped.swipes >= 1, view.name + " wrapped counter records a swipe");
    note(seededPage.errors.filter(line => !/favicon|net::ERR|Failed to load resource/i.test(line)).length === 0, view.name + " seeded console is clean", seededPage.errors.join(" | "));
    await seededPage.context.close();
  }
} catch (error) {
  console.error(error);
  await shutdown(1);
}

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
}
console.log("wrapped checks passed");
await shutdown(0);
