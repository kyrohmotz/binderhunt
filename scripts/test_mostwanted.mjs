// Most Wanted priority, wishlist prune, headline prices, and gift-list share.
// Uses cached files only. Run: npx -y node@22 scripts/test_mostwanted.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/share.js"));
const Wanted = require(resolve(root, "js/mostwanted.js"));
const Raw = require(resolve(root, "js/raw-price.js"));
const cards = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8")).cards;

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/mostwanted.js"), "utf8");
const ui = readFileSync(resolve(root, "js/mostwanted-ui.js"), "utf8");

assert.match(sw, /const VERSION = "bh-51"/);
assert.match(sw, /"js\/mostwanted\.js"/);
assert.match(sw, /"js\/mostwanted-ui\.js"/);
assert.match(sw, /"css\/mostwanted\.css"/);
assert.equal(html.includes("js/mostwanted.js"), false, "most wanted stays off the first paint");
assert.equal(html.includes("js/mostwanted-ui.js"), false, "most wanted ui stays off the first paint");
assert.equal(html.includes("css/mostwanted.css"), false, "most wanted css stays off the first paint");
assert.match(app, /js\/mostwanted\.js/);
assert.match(app, /js\/mostwanted-ui\.js/);
assert.match(app, /css\/mostwanted\.css/);
assert.match(app, /id="mostWanted"/);
assert.match(app, /bh\.mostwanted\.v1/);
assert.doesNotMatch(core, /api\.scrydex\.com|document\.|fetch\(/);
assert.doesNotMatch(ui, /api\.scrydex\.com|intent\/post|x\.com/);
assert.match(ui, /Copy link/);
assert.match(ui, /Save PNG/);
assert.equal(Wanted.KEY, "bh.mostwanted.v1");
assert.equal(Wanted.MAX_SHARE, 9);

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
    thumb: "https://assets.tcgdex.net/en/base/base1/4/low.webp",
    img: "https://assets.tcgdex.net/en/base/base1/4/high.webp"
  }, extra);
}

function headlineOf(id) {
  const rec = cards[id];
  const quote = rec ? Raw.headline(rec) : null;
  return quote && quote.price >= 0.01 ? quote.price : null;
}

assert.equal(Wanted.moneyText(NaN), "");
assert.equal(Wanted.moneyText(0), "");
assert.equal(Wanted.moneyText(-4), "");
assert.equal(Wanted.priceLabel(null), "No price yet");
assert.equal(Wanted.priceLabel(0), "No price yet");
assert.equal(Wanted.priceLabel(12.5), "$12.50");
assert.equal(Wanted.moneyText(1573.39), "$1,573.39");
assert.doesNotMatch(JSON.stringify([
  Wanted.priceLabel(NaN),
  Wanted.priceLabel(undefined),
  Wanted.summary([{ id: "x" }], () => NaN).totalText
]), /NaN|undefined|\$0(?:\.00)?\b|null/);

const store = memory();
const wish = [
  card("base1-4", { name: "Charizard" }),
  card("base1-2", { name: "Blastoise", number: "2", thumb: "https://assets.tcgdex.net/en/base/base1/2/low.webp" }),
  card("base1-15", { name: "Venusaur", number: "15", thumb: "https://assets.tcgdex.net/en/base/base1/15/low.webp" })
];

assert.deepEqual(Wanted.read(store).ids, []);
Wanted.add(store, "base1-4", wish);
Wanted.add(store, "base1-15", wish);
Wanted.add(store, "missing-card", wish);
assert.deepEqual(Wanted.read(store).ids, ["base1-4", "base1-15"]);
assert.equal(Wanted.has(store, "base1-4", wish), true);
Wanted.move(store, "base1-15", -1, wish);
assert.deepEqual(Wanted.liveIds(store, wish), ["base1-15", "base1-4"]);
Wanted.toggle(store, "base1-2", wish);
assert.deepEqual(Wanted.liveIds(store, wish), ["base1-15", "base1-4", "base1-2"]);
Wanted.remove(store, "base1-4");
assert.equal(Wanted.has(store, "base1-4", wish), false);

const stale = memory();
stale.setItem(Wanted.KEY, JSON.stringify({ v: 1, ids: ["base1-4", "gone-1", "base1-4", "nope id"] }));
assert.deepEqual(Wanted.read(stale).ids, ["base1-4", "gone-1"]);
assert.deepEqual(Wanted.liveIds(stale, wish), ["base1-4"]);
Wanted.write(stale, ["base1-4", "gone-1", "base1-2"]);
assert.deepEqual(Wanted.prune(stale, wish).ids, ["base1-4", "base1-2"]);
assert.deepEqual(Wanted.cardsInOrder(stale, wish).map(item => item.id), ["base1-4", "base1-2"]);

const priced = Wanted.summary(wish, item => headlineOf(item.id));
assert.equal(priced.count, 3);
assert.ok(priced.priced >= 1, "cached headline prices exist for Base starters");
assert.equal(priced.totalText.includes("NaN"), false);
assert.notEqual(priced.totalText, "$0.00");
const blank = Wanted.summary([card("no-price")], () => null);
assert.equal(blank.totalText, "No price yet");
assert.equal(blank.total, null);

const shareCards = Wanted.cardsInOrder(stale, wish);
const payload = Wanted.buildShare(shareCards, item => headlineOf(item.id));
assert.equal(payload.kind, "wanted");
assert.equal(payload.cards.length, 2);
assert.equal(payload.cards[0].id, "base1-4");
const url = Wanted.shareUrl(payload, "https://kyrohmotz.github.io/binderhunt/index.html?card=ignore");
assert.equal(url.startsWith("https://kyrohmotz.github.io/binderhunt/?"), true);
assert.match(url, /(?:^|[?&])share=wanted(?:&|$)/);
assert.equal(url.includes("index.html"), false);
assert.equal(url.includes("intent"), false);
const back = Wanted.readQuery(url);
assert.equal(back.kind, "wanted");
assert.equal(back.cards[0].name, "Charizard");
assert.equal(back.cards[0].art, "https://assets.tcgdex.net/en/base/base1/4/low.webp");
assert.equal(Wanted.readQuery("?share=binder&name=Jungle"), null);
assert.equal(Wanted.readQuery("?card=base1-4"), null);

const many = [];
for (let i = 1; i <= 11; i++) many.push(card("base1-" + i, { name: "Card " + i, number: String(i) }));
const capped = Wanted.buildShare(many, () => 3.5);
assert.equal(capped.cards.length, 9);
assert.equal(capped.count, 11);
assert.equal(Wanted.readQuery(Wanted.shareUrl(capped)).cards.length, 9);
assert.equal(Wanted.countLine(Wanted.readQuery(Wanted.shareUrl(capped))), "11 starred · top 9 shown");
assert.equal(capped.total, Wanted.readQuery(Wanted.shareUrl(capped)).total);
assert.equal(Wanted.shareLabel(capped), Wanted.shareLabel(Wanted.readQuery(Wanted.shareUrl(capped))));
assert.equal(Wanted.shareLabel(capped), "11 starred · top 9 shown · $31.50 for these 9");

const dozen = [];
for (let i = 1; i <= 12; i++) dozen.push(card("sv08-" + i, { name: "Gift " + i, number: String(i), price: 100 + i }));
const dozenShare = Wanted.buildShare(dozen, item => item.price);
const dozenBack = Wanted.readQuery(Wanted.shareUrl(dozenShare));
assert.equal(dozenShare.cards.length, 9);
assert.equal(dozenShare.count, 12);
assert.equal(dozenShare.total, dozenBack.total);
assert.equal(dozenShare.totalText, dozenBack.totalText);
assert.equal(Wanted.shareLabel(dozenShare), Wanted.shareLabel(dozenBack));
assert.match(Wanted.shareLabel(dozenShare), /^12 starred · top 9 shown · \$[0-9,]+\.\d{2} for these 9$/);
assert.equal(dozenShare.totalText, Wanted.summary(dozenShare.cards, item => item.price).totalText);
assert.notEqual(dozenShare.total, Wanted.summary(dozen, item => item.price).total);
assert.match(ui, /L\.shareLabel\(payload\)/);
assert.equal((ui.match(/L\.shareLabel\(payload\)/g) || []).length >= 2, true);

const evil = Wanted.buildShare([{
  id: "base1-4",
  name: "Charizard",
  set: "Base",
  number: "4",
  img: "https://evil.example/card.png",
  thumb: "javascript:alert(1)"
}], () => 0);
assert.equal(evil.cards[0].art, "");
assert.equal(evil.cards[0].price, null);
assert.equal(Wanted.shareUrl(evil).includes("evil.example"), false);
assert.equal(Wanted.shareUrl(evil).toLowerCase().includes("nan"), false);

const sorted = Wanted.sortCards([
  card("a", { price: 4 }),
  card("b", { price: null }),
  card("c", { price: 12 })
], "price", item => item.price);
assert.deepEqual(sorted.map(item => item.id), ["c", "a", "b"]);

const PORT = 8877;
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

const wishStored = JSON.stringify([
  { id: "base1-4", name: "Charizard", set: "Base", setId: "base1", number: "4", thumb: "https://assets.tcgdex.net/en/base/base1/4/low.webp", img: "https://assets.tcgdex.net/en/base/base1/4/high.webp" },
  { id: "base1-2", name: "Blastoise", set: "Base", setId: "base1", number: "2", thumb: "https://assets.tcgdex.net/en/base/base1/2/low.webp", img: "https://assets.tcgdex.net/en/base/base1/2/high.webp" },
  { id: "base1-15", name: "Venusaur", set: "Base", setId: "base1", number: "15", thumb: "https://assets.tcgdex.net/en/base/base1/15/low.webp", img: "https://assets.tcgdex.net/en/base/base1/15/high.webp" }
]);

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
  localStorage.setItem("binderhuntWish", ${JSON.stringify(wishStored)});
  localStorage.setItem("bh.binders.v1", JSON.stringify({ discoveryId:"", binders:[] }));
  localStorage.setItem("bh.mostwanted.v1", JSON.stringify({ v:1, ids:["base1-15", "gone-card", "base1-4"] }));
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

async function openWanted(page) {
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof showTab === "function", { timeout: 25000 });
  await page.evaluate(() => showTab("binders"));
  await page.waitForSelector("#openWish", { timeout: 15000 });
  await page.click("#openWish");
  await page.waitForSelector("#mostWanted", { timeout: 15000 });
  await page.click("#mostWanted");
  await page.waitForSelector("#wantedTitle", { timeout: 15000 });
}

try {
  const hunt = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const early = [];
  hunt.on("request", req => { if (/mostwanted\.(js|css)/.test(req.url())) early.push(req.url()); });
  const errors = [];
  hunt.on("pageerror", err => errors.push(String(err)));
  hunt.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  await hunt.addInitScript(boot);
  await hunt.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await hunt.waitForSelector("#deck .card", { timeout: 25000 }).catch(() => {});
  await sleep(700);
  note(!early.length, "first paint does not fetch most wanted assets", early.join(" "));
  const deckBefore = await hunt.locator("#deck .card").count();
  note(deckBefore >= 1, "swipe deck still renders", String(deckBefore));
  await hunt.mouse.move(195, 420);
  await hunt.mouse.down();
  await hunt.mouse.move(320, 420, { steps: 8 });
  await hunt.mouse.up();
  await sleep(400);
  const deckAfter = await hunt.locator("#deck .card").count();
  note(deckAfter >= 1, "deck does not run dry after a mouse swipe", String(deckAfter));
  const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const touchErrors = [];
  touch.on("pageerror", err => touchErrors.push(String(err)));
  touch.on("console", msg => { if (msg.type() === "error") touchErrors.push(msg.text()); });
  await touch.addInitScript(boot);
  await touch.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await touch.waitForSelector("#deck .card", { timeout: 25000 });
  const cardBox = await touch.locator("#deck .card").first().boundingBox();
  if (cardBox) {
    const session = await touch.context().newCDPSession(touch);
    const x1 = cardBox.x + cardBox.width / 2;
    const y1 = cardBox.y + cardBox.height / 2;
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x1, y: y1 }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x1 + 130, y: y1 }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await sleep(500);
  const touchAfter = await touch.locator("#deck .card").count();
  note(touchAfter >= 1, "deck does not run dry after a touch swipe", String(touchAfter));
  note(touchErrors.length === 0, "no console errors after touch swipe", touchErrors.join(" | "));
  await touch.close();
  note(errors.length === 0, "no console errors on hunt", errors.join(" | "));
  await hunt.close();

  const sizes = [
    { name: "390x844", width: 390, height: 844, shot: "/opt/cursor/artifacts/mostwanted-390x844.png" },
    { name: "1440x900", width: 1440, height: 900, shot: "/opt/cursor/artifacts/mostwanted-1440x900.png" }
  ];

  for (const size of sizes) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    const pageErrors = [];
    const scrydex = [];
    page.on("pageerror", err => pageErrors.push(String(err)));
    page.on("console", msg => { if (msg.type() === "error") pageErrors.push(msg.text()); });
    page.on("request", req => { if (/scrydex\.com/i.test(req.url())) scrydex.push(req.url()); });
    await page.addInitScript(boot);
    await openWanted(page);
    await page.waitForFunction(() => {
      const total = document.getElementById("wantedTotal");
      return total && total.textContent && total.textContent !== "No price yet";
    }, { timeout: 20000 }).catch(() => {});
    const view = await page.evaluate(() => {
      const total = (document.getElementById("wantedTotal") || {}).textContent || "";
      const count = (document.getElementById("wantedCount") || {}).textContent || "";
      const names = [...document.querySelectorAll(".wanted-copy b")].map(node => node.textContent);
      const stars = [...document.querySelectorAll(".wanted-star")].map(btn => btn.getAttribute("aria-pressed"));
      const top = document.querySelector(".top, .stage .top, header");
      const topBox = top ? top.getBoundingClientRect() : null;
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      return { total, count, names, stars, overflow, topVisible: !topBox || (topBox.width > 0 && topBox.height > 0) };
    });
    note(view.names[0] === "Venusaur" && view.names[1] === "Charizard", size.name + " keeps stored priority and drops missing ids", JSON.stringify(view.names));
    note(!badMoney(view.total) && view.total !== "$0.00", size.name + " summary uses a real total or No price yet", view.total);
    note(/2 cards/.test(view.count), size.name + " summary counts live Most Wanted cards", view.count);
    note(view.overflow === false, size.name + " no horizontal overflow");
    note(view.topVisible, size.name + " top bar stays intact");
    const toolsFit = await page.evaluate(() => {
      const chips = [...document.querySelectorAll(".wanted-wrap .booktools .chip")];
      return chips.length > 0 && chips.every(chip => {
        const box = chip.getBoundingClientRect();
        return box.left >= -1 && box.right <= window.innerWidth + 1 && box.width > 24;
      });
    });
    note(toolsFit, size.name + " Most Wanted tools stay fully on screen");
    await page.screenshot({ path: size.shot, fullPage: false });

    await page.click("[data-wanted-down='base1-15']");
    const moved = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null"));
    note(moved && moved.ids[0] === "base1-4" && moved.ids[1] === "base1-15", size.name + " move down reorders", JSON.stringify(moved));

    await page.click("#wantedFilterAll");
    await page.click("[data-wanted-star='base1-2']");
    const starred = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null"));
    note(starred && starred.ids.includes("base1-2"), size.name + " star marks a wishlist card", JSON.stringify(starred));
    const starBtn = page.locator("[data-wanted-star='base1-2']");
    await starBtn.focus();
    await page.keyboard.press("Enter");
    const unstarred = await page.evaluate(() => JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null"));
    note(unstarred && !unstarred.ids.includes("base1-2"), size.name + " keyboard toggles the star off", JSON.stringify(unstarred));

    await page.click("#shareWanted");
    await page.waitForSelector("#wantedSheet:not([hidden])", { timeout: 10000 });
    const share = await page.evaluate(() => {
      const sheet = document.getElementById("wantedSheet");
      const text = sheet ? sheet.innerText : "";
      const buttons = [...sheet.querySelectorAll("button")].map(btn => btn.textContent.trim());
      const link = (document.getElementById("wantedLink") || {}).value || "";
      return { text, buttons, link, hasX: /Open X|intent\/post/i.test(text) };
    });
    note(share.buttons.includes("Copy link") && share.buttons.includes("Save PNG"), size.name + " share actions are Copy link and Save PNG", share.buttons.join(","));
    note(!share.hasX, size.name + " share sheet has no X auto-send");
    note(/share=wanted/.test(share.link) && /Charizard/.test(share.text), size.name + " share poster lists cards", share.link);
    note(!badMoney(share.text), size.name + " share prices stay honest", share.text.slice(0, 180));
    if (size.name === "390x844") await page.screenshot({ path: "/opt/cursor/artifacts/mostwanted-share-390x844.png", fullPage: false });
    await page.keyboard.press("Escape");
    await sleep(150);
    const closed = await page.evaluate(() => document.getElementById("wantedSheet").hidden);
    note(closed, size.name + " Escape closes share");

    await page.click("#backWish");
    await page.waitForSelector("#mostWanted", { timeout: 10000 });
    await page.locator(".book .iconish.more").first().click();
    await page.waitForSelector("#menuRemove", { timeout: 8000 });
    await page.click("#menuRemove");
    await sleep(200);
    const afterRemove = await page.evaluate(() => ({
      wish: JSON.parse(localStorage.getItem("binderhuntWish") || "[]").map(card => card.id),
      wanted: JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null")
    }));
    note(afterRemove.wanted && afterRemove.wanted.ids.every(id => afterRemove.wish.includes(id)), size.name + " removing a wishlist card drops it from Most Wanted", JSON.stringify(afterRemove));
    note(scrydex.length === 0, size.name + " no Scrydex calls", scrydex.join(" "));
    note(pageErrors.length === 0, size.name + " no console errors", pageErrors.join(" | "));
    await page.close();
  }

  const widths = [320, 375, 768, 1024, 1280];
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
    await page.addInitScript(boot);
    await openWanted(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    note(!overflow, width + "px Most Wanted fits without overflow");
    await page.close();
  }

  const received = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const recvErrors = [];
  received.on("pageerror", err => recvErrors.push(String(err)));
  received.on("console", msg => { if (msg.type() === "error") recvErrors.push(msg.text()); });
  const query = Wanted.shareUrl(Wanted.buildShare([
    card("base1-4", { name: "Charizard" }),
    card("base1-2", { name: "Blastoise", number: "2", thumb: "https://assets.tcgdex.net/en/base/base1/2/low.webp" })
  ], item => item.id === "base1-4" ? 400 : null)).split("?")[1];
  await received.goto("http://127.0.0.1:" + PORT + "/index.html?" + query, { waitUntil: "domcontentloaded" });
  await received.waitForSelector("#wantedSheet:not([hidden])", { timeout: 20000 });
  const recv = await received.evaluate(() => ({
    title: (document.getElementById("wantedShareTitle") || {}).textContent || "",
    wish: localStorage.getItem("binderhuntWish"),
    wanted: localStorage.getItem("bh.mostwanted.v1"),
    text: (document.getElementById("wantedPoster") || {}).innerText || "",
    buttons: [...document.querySelectorAll("#wantedSheet button")].map(btn => btn.textContent.trim())
  }));
  note(recv.title === "Shared Most Wanted", "received link opens a read-only showcase", recv.title);
  note(recv.wish == null && recv.wanted == null, "received link does not write wishlist storage", JSON.stringify(recv));
  note(/Charizard/.test(recv.text) && /No price yet/.test(recv.text), "received showcase shows names and missing prices", recv.text.slice(0, 200));
  note(recv.buttons.includes("Copy link") && recv.buttons.includes("Save PNG") && !recv.buttons.includes("Open X"), "received showcase keeps Copy link and Save PNG only", recv.buttons.join(","));
  note(recvErrors.length === 0, "received showcase has no console errors", recvErrors.join(" | "));
  await received.close();

  const twelve = [];
  for (let i = 1; i <= 12; i++) {
    twelve.push({
      id: "base1-" + i,
      name: "Gift " + i,
      set: "Base",
      setId: "base1",
      number: String(i),
      thumb: "https://assets.tcgdex.net/en/base/base1/" + i + "/low.webp",
      img: "https://assets.tcgdex.net/en/base/base1/" + i + "/high.webp"
    });
  }
  const twelveBoot = boot.replace(
    /localStorage\.setItem\("binderhuntWish", .*?\);/,
    "localStorage.setItem(\"binderhuntWish\", " + JSON.stringify(JSON.stringify(twelve)) + ");"
  ).replace(
    /localStorage\.setItem\("bh\.mostwanted\.v1", .*?\);/,
    "localStorage.setItem(\"bh.mostwanted.v1\", " + JSON.stringify(JSON.stringify({ v: 1, ids: twelve.map(card => card.id) })) + ");"
  );
  const sender = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await sender.addInitScript(twelveBoot);
  await openWanted(sender);
  await sender.waitForFunction(() => {
    const total = document.getElementById("wantedTotal");
    return total && total.textContent && total.textContent !== "No price yet";
  }, { timeout: 20000 }).catch(() => {});
  await sender.click("#shareWanted");
  await sender.waitForSelector("#wantedSheet:not([hidden])", { timeout: 10000 });
  const senderShare = await sender.evaluate(() => ({
    label: (document.querySelector("#wantedPoster .wanted-count") || {}).textContent || "",
    link: (document.getElementById("wantedLink") || {}).value || "",
    pngSource: String(window.BinderMostWanted && BinderMostWanted.shareLabel ? "shareLabel" : "")
  }));
  const expected = Wanted.shareLabel(Wanted.readQuery(senderShare.link));
  note(senderShare.label === expected, "12-card sender sheet matches the received-link total and label", senderShare.label + " vs " + expected);
  note(/12 starred · top 9 shown · \$[0-9,]+\.\d{2} for these 9/.test(senderShare.label), "12-card sender label names the shown cards", senderShare.label);
  note(senderShare.pngSource === "shareLabel", "PNG paints the same shareLabel text source");
  const pngUi = readFileSync(resolve(root, "js/mostwanted-ui.js"), "utf8");
  note(/ctx\.fillText\(L\.shareLabel\(payload\)/.test(pngUi), "PNG text source is shareLabel");
  await sender.close();

  const twelveRecv = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const twelveQuery = senderShare.link.split("?")[1];
  await twelveRecv.goto("http://127.0.0.1:" + PORT + "/index.html?" + twelveQuery, { waitUntil: "domcontentloaded" });
  await twelveRecv.waitForSelector("#wantedSheet:not([hidden])", { timeout: 20000 });
  const twelveRecvLabel = await twelveRecv.evaluate(() => (document.querySelector("#wantedPoster .wanted-count") || {}).textContent || "");
  note(twelveRecvLabel === senderShare.label, "12-card received link shows the same total and label", twelveRecvLabel);
  await twelveRecv.close();
} catch (error) {
  problems.push(String(error && error.stack || error));
  console.log("FAIL", error);
}

console.log(problems.length ? "\n" + problems.length + " failed" : "\nall most wanted checks passed");
await shutdown(problems.length ? 1 : 0);
