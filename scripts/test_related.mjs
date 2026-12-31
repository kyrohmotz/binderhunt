// Keep hunting related-card shelves, price window, and in-profile back stack.
// Run: npx -y node@22 scripts/test_related.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
require(resolve(root, "js/raw-price.js"));
require(resolve(root, "js/browse.js"));
require(resolve(root, "js/art.js"));
const Related = require(resolve(root, "js/related.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const core = readFileSync(resolve(root, "js/related.js"), "utf8");
assert.match(sw, /const VERSION = "bh-48"/);
assert.match(sw, /"js\/related\.js"/);
assert.match(sw, /"js\/related-ui\.js"/);
assert.match(sw, /"css\/related\.css"/);
assert.equal(html.includes("js/related.js"), false, "related stays off the first paint");
assert.equal(html.includes("js/related-ui.js"), false, "related ui stays off the first paint");
assert.equal(html.includes("css/related.css"), false, "related css stays off the first paint");
assert.match(app, /js\/related\.js/);
assert.match(app, /js\/related-ui\.js/);
assert.match(app, /css\/related\.css/);
assert.doesNotMatch(core, /api\.scrydex\.com|tcgdex\.net|document\.|fetch\(/);
assert.equal(Related.moneyText(NaN), "");
assert.equal(Related.moneyText(0), "");
assert.equal(Related.moneyText(-4), "");
assert.equal(Related.compactMoney(0), "");
assert.ok(!/NaN|\$0/.test(Related.moneyText(12.5)));
assert.equal(Related.moneyText(12.5), "$12.50");

const fixture = {
  "base1-4": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 120 }] },
  "base1-5": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 80 }] },
  "base4-4": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 45 }] },
  "g1-1": { name: "Gengar", illustrator: "Tomokazu Komiya", history: [{ d: "2026/10/01", v: "holofoil", m: 40 }] },
  "g1-2": { name: "Gengar", illustrator: "Tomokazu Komiya", history: [{ d: "2026/10/01", v: "holofoil", m: 55 }] },
  "g1-5": { name: "Haunter", illustrator: "Tomokazu Komiya", history: [{ d: "2026/10/01", v: "holofoil", m: 18 }] },
  "g1-3": { name: "Gengar", illustrator: "Ken Sugimori", history: [{ d: "2026/10/01", v: "normal", m: 0 }] },
  "g1-4": { name: "Gengar", illustrator: "Ken Sugimori" },
  "pika-1": { name: "Pikachu", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "normal", m: 42 }] },
  "pika-2": { name: "Pikachu", illustrator: "Atsuko Nishida", history: [{ d: "2026/10/01", v: "normal", m: 41 }] },
  "mew-1": { name: "Mewtwo", illustrator: "Ken Sugimori", history: [{ d: "2026/10/01", v: "holofoil", m: 200 }] },
  "train-1": { name: "Professor Juniper", history: [{ d: "2026/10/01", v: "normal", m: 3 }] },
  "zero-1": { name: "Eevee", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "normal", m: 0 }, { d: "2026/10/02", v: "normal", m: NaN }] }
};

const current = { id: "g1-1", name: "Gengar", artist: "Tomokazu Komiya" };
const shelves = Related.shelves(current, fixture);
const byKind = Object.fromEntries(shelves.map(shelf => [shelf.kind, shelf]));

assert.ok(byKind.pokemon, "same Pokémon shelf");
assert.equal(byKind.pokemon.species, "Gengar");
assert.ok(byKind.pokemon.cards.every(card => card.id !== "g1-1"), "current card excluded from Pokémon shelf");
assert.ok(byKind.pokemon.cards.every(card => Related.speciesOf(card.name) === "Gengar"));
assert.deepEqual(byKind.pokemon.cards.map(card => card.id), ["g1-2", "g1-3", "g1-4"]);
assert.ok(byKind.pokemon.cards[0].price === 55);
assert.equal(byKind.pokemon.cards.filter(card => card.price).length, 1);

assert.ok(byKind.illustrator, "same illustrator shelf");
assert.equal(byKind.illustrator.artist, "Tomokazu Komiya");
assert.ok(byKind.illustrator.cards.every(card => card.id !== "g1-1"));
assert.deepEqual(byKind.illustrator.cards.map(card => card.id), ["g1-2", "g1-5"]);
assert.equal(Related.shelves({ id: "g1-1", name: "Gengar" }, {
  "g1-1": fixture["g1-1"],
  "g1-2": fixture["g1-2"]
}).some(shelf => shelf.kind === "illustrator"), false, "illustrator shelf omitted under 2 matches");

const noArtist = Related.shelves({ id: "train-1", name: "Professor Juniper" }, fixture);
assert.equal(noArtist.some(shelf => shelf.kind === "illustrator"), false, "missing illustrator omits that shelf");
assert.equal(noArtist.some(shelf => shelf.kind === "pokemon"), false, "trainer has no Pokémon shelf");

const lonely = Related.shelves({ id: "mew-1", name: "Mewtwo", artist: "Ken Sugimori" }, {
  "mew-1": fixture["mew-1"],
  "solo-1": { name: "Mewtwo", illustrator: "Ken Sugimori", history: [{ d: "2026/10/01", v: "holofoil", m: 12 }] }
});
assert.equal(lonely.some(shelf => shelf.kind === "pokemon"), false, "Pokémon shelf omitted under 2 matches");
assert.equal(lonely.some(shelf => shelf.kind === "illustrator"), false, "illustrator shelf omitted under 2 matches");

assert.ok(byKind.price, "similar price shelf");
assert.equal(byKind.price.target, 40);
assert.ok(byKind.price.cards.every(card => card.id !== "g1-1"));
assert.ok(byKind.price.cards.every(card => card.price > 0 && Number.isFinite(card.price)));
assert.ok(byKind.price.cards.every(card => Math.abs(card.price - 40) <= 40 * 0.35 + 1e-9));
assert.ok(byKind.price.cards.every(card => Related.speciesOf(card.name) !== "Gengar"), "similar price prefers other species");
assert.ok(!byKind.price.cards.some(card => card.id === "zero-1" || card.id === "g1-3" || card.id === "mew-1"));
const priceIds = byKind.price.cards.map(card => card.id);
assert.deepEqual(priceIds, ["pika-2", "pika-1", "base4-4"]);
for (let i = 1; i < byKind.price.cards.length; i++) {
  const prev = Math.abs(byKind.price.cards[i - 1].price - 40);
  const next = Math.abs(byKind.price.cards[i].price - 40);
  assert.ok(prev < next || (prev === next && byKind.price.cards[i - 1].id < byKind.price.cards[i].id));
}

const unpricedCurrent = Related.shelves({ id: "g1-4", name: "Gengar", artist: "Ken Sugimori" }, fixture);
assert.equal(unpricedCurrent.some(shelf => shelf.kind === "price"), false, "no similar-price shelf without a headline");
assert.ok(unpricedCurrent.some(shelf => shelf.kind === "pokemon"));

const zeroCurrent = Related.shelves({ id: "zero-1", name: "Eevee", artist: "Mitsuhiro Arita" }, fixture);
assert.equal(zeroCurrent.some(shelf => shelf.kind === "price"), false);

const onlySamePrice = Related.shelves({ id: "base1-4", name: "Charizard", artist: "Mitsuhiro Arita" }, {
  "base1-4": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 100 }] },
  "base1-5": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 110 }] },
  "base4-4": { name: "Charizard", illustrator: "Mitsuhiro Arita", history: [{ d: "2026/10/01", v: "holofoil", m: 90 }] }
});
const samePrice = onlySamePrice.find(shelf => shelf.kind === "price");
assert.ok(samePrice && samePrice.cards.length === 2, "falls back to same species when nothing else is close");

shelves.forEach(shelf => {
  shelf.cards.forEach(card => {
    const text = Related.moneyText(card.price);
    assert.ok(!text || (!/NaN/.test(text) && text !== "$0.00" && text !== "$0"));
  });
});

const stack = Related.createStack(20);
assert.equal(stack.peek(), null);
stack.push({ id: "a", name: "Alpha" });
stack.push({ id: "b", name: "Beta" });
stack.push({ id: "b", name: "Beta" });
assert.equal(stack.size(), 2);
assert.equal(stack.peek().name, "Beta");
assert.equal(stack.pop().id, "b");
assert.equal(stack.pop().id, "a");
assert.equal(stack.pop(), null);
for (let i = 0; i < 25; i++) stack.push({ id: "n" + i, name: "Card " + i });
assert.equal(stack.size(), 20);
assert.equal(stack.list()[0].id, "n5");
assert.equal(stack.peek().id, "n24");
stack.clear();
assert.equal(stack.size(), 0);

const cache = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8"));
const liveShelves = Related.shelves({ id: "base1-4", name: "Charizard" }, cache.cards);
assert.ok(liveShelves.length >= 1, "cached Charizard has related shelves");
liveShelves.forEach(shelf => {
  assert.ok(shelf.cards.length > 0);
  assert.ok(shelf.cards.every(card => card.id !== "base1-4"));
  shelf.cards.forEach(card => {
    if (card.price != null) {
      assert.ok(card.price > 0 && Number.isFinite(card.price));
      assert.ok(Related.moneyText(card.price));
    }
  });
});
const livePoke = liveShelves.find(shelf => shelf.kind === "pokemon");
if (livePoke) {
  assert.ok(livePoke.cards.length >= 2);
  const priced = livePoke.cards.filter(card => card.price);
  for (let i = 1; i < priced.length; i++) assert.ok(priced[i - 1].price >= priced[i].price);
}

console.log("related logic ok", liveShelves.map(shelf => shelf.kind + ":" + shelf.cards.length).join(", "));

const PORT = 8817;
const vendor = "/tmp/binderhunt-playwright";
const shotDir = "/opt/cursor/artifacts";
mkdirSync(shotDir, { recursive: true });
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
  localStorage.setItem("bh.onboard.v1", JSON.stringify({done:true,skipped:true}));
  localStorage.setItem("binderhuntWish", JSON.stringify([{ id:"base1-4", name:"Charizard", set:"Base", setId:"base1", number:"4" }]));
  localStorage.setItem("bh.binders.v1", JSON.stringify({discoveryId:"",binders:[]}));
  localStorage.setItem("bh.settings.v1", JSON.stringify({sound:false,haptics:false,reduce:"off",currency:"USD"}));
  localStorage.setItem("bh.owned.v1", JSON.stringify({v:1,ids:["base1-58"],sets:{},celebrated:[],seeded:true}));
  localStorage.setItem("bh.daily.v1", JSON.stringify({ v:1, current:0, best:0, lastPlayed:"", prompted:iso, days:{} }));
  localStorage.setItem("bh.filters.v3", JSON.stringify({set:"",rarities:[],era:"",type:"",names:[],artist:"",min:null,max:null,pricePreset:"",graded:false,gem:false}));
  localStorage.setItem("bh.pwa.v1", JSON.stringify({ swipes:0, dismissed:true }));
})();`;

await waitServer();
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

async function openPage(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: width < 800,
    isMobile: width < 800
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", err => errors.push(String(err && err.message || err).split("\n")[0]));
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!text || /logo\.webp|symbol\.webp|Failed to load resource/i.test(text)) return;
    errors.push(text.split("\n")[0]);
  });
  page.on("request", req => {
    if (/api\.scrydex\.com|scrydex\.com\/v/i.test(req.url())) errors.push("unexpected Scrydex request " + req.url());
  });
  await page.addInitScript(boot);
  await page.goto("http://127.0.0.1:" + PORT + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof openProfile === "function");
  await page.waitForFunction(() => typeof scrydex !== "undefined" && scrydex && scrydex.ready, null, { timeout: 60000 });
  return { page, errors };
}

async function scrollRelatedKeep(page) {
  await page.waitForFunction(() => {
    const el = document.getElementById("relatedKeep");
    return !!(el && el.isConnected && el.querySelector(".related-tile"));
  }, null, { timeout: 20000 });
  await page.evaluate(() => {
    const el = document.getElementById("relatedKeep");
    if (el && el.isConnected) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
}

async function inspectProfile(page, label) {
  await page.evaluate(() => openProfile({ id: "base1-4", name: "Charizard", setId: "base1", number: "4" }));
  await page.waitForSelector("#relatedKeep", { timeout: 20000 });
  await page.waitForFunction(() => document.querySelectorAll("#relatedKeep .related-tile").length > 0);
  await scrollRelatedKeep(page);
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll("#relatedKeep img")];
    return imgs.length > 0 && imgs.every(img => img.complete && (img.naturalWidth > 20 || img.parentNode.querySelector(".related-art-fallback")));
  }, null, { timeout: 20000 });
  const info = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll("#relatedKeep [role='tab']")].map(tab => tab.textContent.trim());
    const prices = [...document.querySelectorAll("#relatedKeep .related-price")].map(node => node.textContent.trim());
    const names = [...document.querySelectorAll("#relatedKeep .related-name")].map(node => node.textContent.trim());
    const imgs = [...document.querySelectorAll("#relatedKeep img")];
    const broken = imgs.filter(img => img.complete && img.naturalWidth === 0 && !img.closest(".related-art").querySelector(".related-art-fallback")).length;
    const vw = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth > vw + 1;
    const tiles = [...document.querySelectorAll("#relatedKeep .related-tile")].map(el => {
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right, width: box.width };
    });
    const keep = document.getElementById("relatedKeep").getBoundingClientRect();
    return {
      tabs,
      prices,
      names,
      broken,
      overflow,
      vw,
      keepRight: keep.right,
      tiles,
      see: (document.getElementById("relatedSeeAll") || {}).textContent || "",
      saved: document.querySelectorAll("#relatedKeep .related-saved").length,
      title: (document.getElementById("relatedKeepTitle") || {}).textContent || ""
    };
  });
  note(info.title === "Keep hunting", label + " shows Keep hunting", info.title);
  note(info.tabs.some(tab => /^Same Pokémon/.test(tab)), label + " has Same Pokémon tab", JSON.stringify(info.tabs));
  note(info.tabs.some(tab => /^Same Illustrator/.test(tab)), label + " has Same Illustrator tab", JSON.stringify(info.tabs));
  note(info.tabs.some(tab => /^Around \$/.test(tab)), label + " has Around $ tab", JSON.stringify(info.tabs));
  note(!info.prices.some(text => /NaN|\$0(?:\.00)?\b/.test(text)), label + " prices are clean", JSON.stringify(info.prices.slice(0, 6)));
  note(info.broken === 0, label + " has no broken images", String(info.broken));
  note(!info.overflow && info.keepRight <= info.vw + 1, label + " has no horizontal page overflow", JSON.stringify({ overflow: info.overflow, keepRight: info.keepRight, vw: info.vw }));
  note(info.see === "See all", label + " shows See all on the first shelf", info.see);
  note(info.names.every(name => name && name.length > 0), label + " tiles show card names", JSON.stringify(info.names.slice(0, 4)));
  return info;
}

async function shot(page, name) {
  const file = resolve(shotDir, name + ".png");
  await page.screenshot({ path: file, fullPage: false });
  console.log("screenshot", file);
}

const phone = await openPage(390, 844);
await phone.page.waitForSelector("#deck .card", { timeout: 30000 }).catch(() => {});
await inspectProfile(phone.page, "390");
await shot(phone.page, "related-keep-hunting-390");

const firstId = await phone.page.evaluate(() => (document.querySelector("#relatedKeep .related-tile") || {}).getAttribute("data-related-id"));
await phone.page.locator("#relatedKeep .related-tile").first().click();
await phone.page.waitForFunction(id => {
  const marker = document.querySelector("#profile [data-profile-id]");
  return marker && marker.getAttribute("data-profile-id") === id;
}, firstId);
await phone.page.waitForSelector("#relatedBack");
const backLabel = await phone.page.locator("#relatedBack").innerText();
note(/^← Back to /.test(backLabel), "390 back button names the previous card", backLabel);
await shot(phone.page, "related-back-390");
await phone.page.locator("#relatedBack").click();
await phone.page.waitForFunction(() => {
  const marker = document.querySelector("#profile [data-profile-id]");
  return marker && marker.getAttribute("data-profile-id") === "base1-4";
});
note(await phone.page.locator("#relatedBack").count() === 0, "390 back returns to Charizard and clears the button");

const tabCount = await phone.page.locator("#relatedKeep [role='tab']").count();
for (let i = 0; i < tabCount; i++) {
  await phone.page.locator("#relatedKeep [role='tab']").nth(i).click();
  await scrollRelatedKeep(phone.page);
  const pane = await phone.page.evaluate(() => ({
    selected: [...document.querySelectorAll("#relatedKeep [role='tab']")].filter(tab => tab.getAttribute("aria-selected") === "true").length,
    tiles: document.querySelectorAll("#relatedKeep .related-tile").length,
    prices: [...document.querySelectorAll("#relatedKeep .related-price")].map(node => node.textContent)
  }));
  note(pane.selected === 1 && pane.tiles > 0, "390 shelf tab " + i + " shows cards", JSON.stringify(pane));
  note(!pane.prices.some(text => /NaN|\$0(?:\.00)?\b/.test(text)), "390 shelf tab " + i + " prices stay clean");
}

await phone.page.locator("#relatedKeep [role='tab']").first().click();
await phone.page.locator("#relatedSeeAll").click();
await phone.page.waitForFunction(() => document.getElementById("browseTitle") && /Charizard/.test(document.getElementById("browseTitle").textContent || ""));
note(await phone.page.locator("#profile").isHidden() || !(await phone.page.locator("#profile [data-profile-id]").count()), "390 See all closes the profile and opens browse");
await shot(phone.page, "related-see-all-390");

await phone.page.evaluate(() => { closeProfile(); showTab("hunt"); });
await phone.page.waitForSelector("#deck .card");
const beforeSwipe = await phone.page.evaluate(() => topCard() && topCard().card && topCard().card.id);
const box = await phone.page.locator("#deck .card").last().boundingBox();
note(!!box, "390 hunt card is on the table");
if (box) {
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await phone.page.evaluate(({ x, y }) => {
    const el = topCard();
    if (!el) return;
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, button: 0, buttons: 1 }));
    window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x - 170, clientY: y, button: 0, buttons: 1 }));
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x - 170, clientY: y, button: 0, buttons: 0 }));
  }, { x, y });
  await phone.page.waitForFunction(id => {
    const top = typeof topCard === "function" ? topCard() : null;
    return top && top.card && top.card.id !== id;
  }, beforeSwipe, { timeout: 8000 }).catch(() => {});
  const afterSwipe = await phone.page.evaluate(() => topCard() && topCard().card && topCard().card.id);
  note(afterSwipe && afterSwipe !== beforeSwipe, "390 hunt touch swipe still works", beforeSwipe + " -> " + afterSwipe);
}
note(!phone.errors.length, "390 no console errors", phone.errors.slice(0, 6).join(" | "));
await phone.page.close();

const desk = await openPage(1440, 900);
await desk.page.waitForSelector("#deck .card", { timeout: 30000 }).catch(() => {});
await inspectProfile(desk.page, "1440");
await shot(desk.page, "related-keep-hunting-1440");
await desk.page.locator("#relatedKeep [role='tab']").nth(1).click();
await scrollRelatedKeep(desk.page);
await desk.page.waitForFunction(() => {
  const imgs = [...document.querySelectorAll("#relatedKeep img")];
  return imgs.length > 0 && imgs.every(img => img.complete && img.naturalWidth > 20);
}, null, { timeout: 20000 });
await shot(desk.page, "related-illustrator-1440");
const deskFirst = await desk.page.evaluate(() => (document.querySelector("#relatedKeep .related-tile") || {}).getAttribute("data-related-id"));
await desk.page.locator("#relatedKeep .related-tile").first().click();
await desk.page.waitForSelector("#relatedBack");
await shot(desk.page, "related-back-1440");
await desk.page.locator("#relatedBack").click();
await desk.page.waitForFunction(() => document.querySelector("#profile [data-profile-id]") && document.querySelector("#profile [data-profile-id]").getAttribute("data-profile-id") === "base1-4");
note(true, "1440 back stack returns to Charizard");

await desk.page.waitForSelector("#relatedKeep");
await scrollRelatedKeep(desk.page);
const huntBeforeKeys = await desk.page.evaluate(() => ({
  top: typeof topCard === "function" && topCard() && topCard().card ? topCard().card.id : "",
  wish: Array.isArray(wish) ? wish.map(card => card.id) : [],
  pinned: !!profilePinned,
  profileId: profileCard && profileCard.id,
  keep: !!document.getElementById("relatedKeep"),
  tab: tab
}));
note(huntBeforeKeys.tab === "hunt" && huntBeforeKeys.pinned && huntBeforeKeys.keep && huntBeforeKeys.profileId === "base1-4", "1440 Hunt stays active with the profile open", JSON.stringify(huntBeforeKeys));

await desk.page.locator("#relatedKeep [role='tab'][aria-selected='true']").focus();
await desk.page.keyboard.press("ArrowRight");
await sleep(400);
const afterTabArrow = await desk.page.evaluate(() => ({
  top: typeof topCard === "function" && topCard() && topCard().card ? topCard().card.id : "",
  wish: Array.isArray(wish) ? wish.map(card => card.id) : [],
  pinned: !!profilePinned,
  profileId: profileCard && profileCard.id,
  keep: !!document.getElementById("relatedKeep"),
  selected: (document.querySelector("#relatedKeep [role='tab'][aria-selected='true']") || {}).textContent || "",
  focus: document.activeElement && document.activeElement.getAttribute("role")
}));
note(afterTabArrow.top === huntBeforeKeys.top, "1440 ArrowRight on a Keep hunting tab does not swipe Hunt", huntBeforeKeys.top + " -> " + afterTabArrow.top);
note(JSON.stringify(afterTabArrow.wish) === JSON.stringify(huntBeforeKeys.wish), "1440 ArrowRight on a Keep hunting tab does not wishlist the Hunt card", JSON.stringify(afterTabArrow.wish));
note(afterTabArrow.pinned && afterTabArrow.profileId === "base1-4" && afterTabArrow.keep, "1440 ArrowRight on a Keep hunting tab keeps the profile open", JSON.stringify(afterTabArrow));
note(afterTabArrow.focus === "tab" && afterTabArrow.selected !== "", "1440 ArrowRight on a Keep hunting tab still moves the shelf tab", JSON.stringify(afterTabArrow));

await desk.page.locator("#relatedKeep .related-tile").first().focus();
await desk.page.keyboard.press("ArrowRight");
await sleep(400);
const afterTileArrow = await desk.page.evaluate(() => ({
  top: typeof topCard === "function" && topCard() && topCard().card ? topCard().card.id : "",
  wish: Array.isArray(wish) ? wish.map(card => card.id) : [],
  pinned: !!profilePinned,
  profileId: profileCard && profileCard.id,
  keep: !!document.getElementById("relatedKeep"),
  focusId: document.activeElement && document.activeElement.getAttribute("data-related-id")
}));
note(afterTileArrow.top === huntBeforeKeys.top, "1440 ArrowRight on a Keep hunting tile does not swipe Hunt", huntBeforeKeys.top + " -> " + afterTileArrow.top);
note(JSON.stringify(afterTileArrow.wish) === JSON.stringify(huntBeforeKeys.wish), "1440 ArrowRight on a Keep hunting tile does not wishlist the Hunt card", JSON.stringify(afterTileArrow.wish));
note(afterTileArrow.pinned && afterTileArrow.profileId === "base1-4" && afterTileArrow.keep, "1440 ArrowRight on a Keep hunting tile keeps the profile open", JSON.stringify(afterTileArrow));
note(!!afterTileArrow.focusId, "1440 ArrowRight on a Keep hunting tile keeps focus in the rail", JSON.stringify(afterTileArrow));

await desk.page.locator("#relatedKeep .related-tile").first().focus();
await desk.page.keyboard.press("ArrowLeft");
await sleep(400);
const afterTileLeft = await desk.page.evaluate(() => ({
  top: typeof topCard === "function" && topCard() && topCard().card ? topCard().card.id : "",
  wish: Array.isArray(wish) ? wish.map(card => card.id) : [],
  pinned: !!profilePinned,
  keep: !!document.getElementById("relatedKeep")
}));
note(afterTileLeft.top === huntBeforeKeys.top && JSON.stringify(afterTileLeft.wish) === JSON.stringify(huntBeforeKeys.wish) && afterTileLeft.pinned && afterTileLeft.keep, "1440 ArrowLeft on a Keep hunting tile does not swipe Hunt or close the profile", JSON.stringify(afterTileLeft));

await desk.page.evaluate(() => { closeProfile(); showTab("hunt"); });
await desk.page.waitForSelector("#deck .card");
const deskBefore = await desk.page.evaluate(() => topCard() && topCard().card && topCard().card.id);
const deskBox = await desk.page.locator("#deck .card").last().boundingBox();
if (deskBox) {
  const x = deskBox.x + deskBox.width / 2;
  const y = deskBox.y + deskBox.height / 2;
  await desk.page.mouse.move(x, y);
  await desk.page.mouse.down();
  await desk.page.mouse.move(x - 180, y, { steps: 12 });
  await desk.page.mouse.up();
  await desk.page.waitForFunction(id => {
    const top = typeof topCard === "function" ? topCard() : null;
    return top && top.card && top.card.id !== id;
  }, deskBefore, { timeout: 8000 }).catch(() => {});
}
const deskAfter = await desk.page.evaluate(() => topCard() && topCard().card && topCard().card.id);
note(deskAfter && deskAfter !== deskBefore, "1440 hunt mouse swipe still works", deskBefore + " -> " + deskAfter);
note(!desk.errors.length, "1440 no console errors", desk.errors.slice(0, 6).join(" | "));
await desk.page.close();

if (problems.length) {
  console.error(problems.join("\n"));
  await shutdown(1);
}
console.log("related cards ok");
await shutdown(0);
