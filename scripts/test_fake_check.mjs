// Spot a fake: era boundaries from the set release date, and the
// number-versus-printed-total check. No network. The checklist must not
// invent a year, and a missing price must not become $0 or NaN.
// Run: node scripts/test_fake_check.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Fake = require(resolve(root, "js/fake-check.js"));
const source = readFileSync(resolve(root, "js/fake-check.js"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const sw = readFileSync(resolve(root, "sw.js"), "utf8");

assert.equal(Fake.KEY, "bh.fakecheck.v1");
assert.match(sw, /const VERSION = "bh-33"/);
assert.match(sw, /"js\/fake-check\.js"/);
assert.ok(html.indexOf('"js/fake-check.js"') !== -1 && html.indexOf('"js/fake-check.js"') < html.indexOf('"js/app.js"'), "fake-check.js loads before app.js");
assert.match(app, /id="fakeSlot"/);
assert.match(app, /BinderFakeCheck/);
assert.match(app, /aria-expanded/);
assert.doesNotMatch(source, /fetch\(|api\.scrydex|tcgdex\.net/);
assert.doesNotMatch(source, /localStorage\s*\./, "the module writes through the storage it is given");

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

const dates = [
  ["1999-01-09", "wotc", 1999],
  ["2003-05-12", "wotc", 2003],
  ["2003-06-01", "ex", 2003],
  ["2003-07-01", "ex", 2003],
  ["2007-04-30", "ex", 2007],
  ["2007-05-01", "dp", 2007],
  ["2010-01-31", "dp", 2010],
  ["2010-02-10", "hgss", 2010],
  ["2011-03-15", "hgss", 2011],
  ["2011-04-25", "bw", 2011],
  ["2014-02-05", "xy", 2014],
  ["2017-02-03", "sm", 2017],
  ["2020-02-07", "swsh", 2020],
  ["2023-01-20", "swsh", 2023],
  ["2023-03-31", "sv", 2023],
  ["2025-05-30", "sv", 2025],
  ["2025-09-25", "sv", 2025],
  ["2025-09-26", "me", 2025]
];
for (const [day, id, year] of dates) {
  const era = Fake.eraFor(day, "nope");
  assert.equal(era.id, id, day);
  assert.equal(era.year, year, day);
  assert.equal(era.from, "date", day);
}

const fromSet = Fake.eraFor("", "base1");
assert.equal(fromSet.id, "wotc");
assert.equal(fromSet.year, null);
assert.equal(fromSet.from, "set");
assert.equal(Fake.eraFor("—", "sv03.5").id, "sv");
assert.equal(Fake.eraFor("—", "sv03.5").year, null);
assert.equal(Fake.eraFor("1998-12-01", "").id, "unknown");
assert.equal(Fake.eraFor("1999-02-31", "base1").id, "wotc");
assert.equal(Fake.eraFor("1999-02-31", "base1").year, null);
assert.equal(Fake.eraFor("2004-03-01", "pop1").id, "ex");
assert.equal(Fake.eraFor("", "pop1").id, "ex");
assert.equal(Fake.eraFor("", "lc").id, "wotc");

const baseCopy = Fake.checklist({ id: "base1-4", setId: "base1", set: "Base Set", number: "4", rarity: "Rare", holo: true, name: "Charizard" }).items.find(item => item.id === "copyright").text;
assert.match(baseCopy, /©1995, 96, 98 Nintendo, Creatures, GAMEFREAK/);
assert.match(baseCopy, /©1999 Wizards/);
assert.doesNotMatch(baseCopy, /set year \(/);

const dated = Fake.checklist({ id: "base1-4", setId: "base1", number: "4", rarity: "Rare" }, { releaseDate: "1999-01-09" });
assert.match(dated.items[0].text, /©1995, 96, 98 Nintendo, Creatures, GAMEFREAK and ©1999 Wizards/);
assert.equal(dated.era.year, 1999);

const rocket = Fake.copyrightLine(Fake.eraFor("2000-04-24", "base5"));
assert.match(rocket, /through the set year \(2000\)/);

const modern = Fake.checklist({ id: "sv03.5-199", setId: "sv03.5", name: "Charizard ex", number: "199", rarity: "Special illustration rare" }, { releaseDate: "2023-09-22", printedTotal: 165 });
assert.match(modern.items[0].text, /©2023 Pokémon \/ Nintendo \/ Creatures \/ GAME FREAK/);
assert.doesNotMatch(modern.items[0].text, /Wizards line/);
const undatedModern = Fake.checklist({ id: "sv03.5-199", setId: "sv03.5", number: "199", rarity: "Special illustration rare" }).items[0].text;
assert.match(undatedModern, /©20XX Pokémon \/ Nintendo \/ Creatures \/ GAME FREAK/);
assert.doesNotMatch(undatedModern, /©2023/);

function item(list, id) {
  const found = list.find(row => row.id === id);
  assert.ok(found, id);
  return found;
}

const inside = item(Fake.checklist({ number: "4", rarity: "Rare", setId: "base1" }, { printedTotal: 102 }).items, "number");
assert.equal(inside.flag, false);
assert.match(inside.text, /inside the printed total \(102\)/);

const secret = item(Fake.checklist({ number: "199", rarity: "Special illustration rare", setId: "sv03.5" }, { printedTotal: 165 }).items, "number");
assert.equal(secret.flag, false);
assert.match(secret.text, /past the printed total \(165\)/);
assert.match(secret.text, /Special illustration rare/);

const flagged = item(Fake.checklist({ number: "199", rarity: "Common", setId: "sv03.5" }, { printedTotal: 165 }).items, "number");
assert.equal(flagged.flag, true);
assert.match(flagged.text, /usually a secret rare/);
assert.match(flagged.text, /Common/);

const coarseSecrets = [
  ["neo4-107", "107", "neo4", 105],
  ["ecard2-148", "148", "ecard2", 147],
  ["base5-83", "83", "base5", 82],
  ["ex12-93", "93", "ex12", 92]
];
for (const [id, number, setId, total] of coarseSecrets) {
  const row = item(Fake.checklist({ id, number, rarity: "Rare", setId }, { printedTotal: total }).items, "number");
  assert.equal(row.flag, false, id);
  assert.match(row.text, /known secret/, id);
  assert.match(row.text, /Rare/, id);
  assert.doesNotMatch(row.text, /so check both/, id);
  const directRow = Fake.numberItem(number, total, "Rare", setId);
  assert.equal(directRow.flag, false, id);
}

const promo = item(Fake.checklist({ id: "svp-500", number: "500", rarity: "Promo", setId: "svp" }, { printedTotal: 225 }).items, "number");
assert.equal(promo.flag, false);
assert.match(promo.text, /promo number/);
assert.doesNotMatch(promo.text, /past the printed total|inside the printed total/);
const promoSet = item(Fake.checklist({ id: "basep-40", number: "40", rarity: "Common", setId: "basep" }, { printedTotal: 53 }).items, "number");
assert.equal(promoSet.flag, false);
assert.match(promoSet.text, /promo number/);
assert.doesNotMatch(promoSet.text, /past the printed total|inside the printed total/);
const promoKit = Fake.numberItem("12", 12, "Common", "tk-ex-p");
assert.equal(promoKit.flag, false);
assert.match(promoKit.text, /promo number/);
const promosA = Fake.numberItem("8", 100, "Promo", "P-A");
assert.equal(promosA.flag, false);
assert.doesNotMatch(promosA.text, /past the printed total/);

const secretInside = item(Fake.checklist({ number: "4", rarity: "Hyper rare", setId: "base1" }, { printedTotal: 102 }).items, "number");
assert.equal(secretInside.flag, true);

const vmax = item(Fake.checklist({ number: "203", rarity: "Holo Rare VMAX", setId: "swsh1" }, { printedTotal: 202 }).items, "number");
assert.equal(vmax.flag, false);
assert.match(vmax.text, /Holo Rare VMAX/);

const gallery = item(Fake.checklist({ number: "TG12", rarity: "Rare Ultra", setId: "swsh12" }, { printedTotal: 159 }).items, "number");
assert.equal(gallery.flag, false);
assert.match(gallery.text, /gallery or promo/);
assert.doesNotMatch(gallery.text, /past the printed total/);

const ecard = item(Fake.checklist({ number: "H1", rarity: "Rare Holo", setId: "ecard2" }, { printedTotal: 147 }).items, "number");
assert.equal(ecard.flag, false);
assert.match(ecard.text, /e-Card holo/);

const noTotal = item(Fake.checklist({ number: "4", rarity: "Rare", setId: "base1" }).items, "number");
assert.equal(noTotal.flag, false);
assert.match(noTotal.text, /isn't saved/);

assert.equal(Fake.checklist({ setId: "base1", rarity: "Rare" }).items.some(row => row.id === "number"), false);

const direct = Fake.numberItem("201", 165, "Common", "sv03.5");
assert.equal(direct.flag, true);
assert.equal(Fake.numberItem("0", 165, "Common", "sv1"), null);
assert.equal(Fake.numberItem("", 165, "Rare", "sv1"), null);

function texts(card, ctx) {
  return Fake.checklist(card, ctx).items.map(row => row.text).join("\n");
}
for (const label of ["", "—", "$0", "$0.00", "€0.00", "NaN", "Infinity", 0]) {
  const body = texts({ id: "base1-4", setId: "base1", number: "4", rarity: "Rare", holo: true }, { printedTotal: 102, priceLabel: label });
  assert.equal(body.includes("Price too good"), false, "price line for " + label);
  assert.doesNotMatch(body, /NaN|Infinity|\$0(?:\.00)?\b|€0(?:\.00)?\b/);
}
const priced = Fake.checklist({ id: "base1-4", setId: "base1", number: "4", rarity: "Rare Holo", holo: true, name: "Charizard", category: "Pokemon" }, { releaseDate: "1999-01-09", printedTotal: 102, priceLabel: "$420.00" });
const price = item(priced.items, "price");
assert.match(price.text, /half of \$420\.00/);
assert.doesNotMatch(price.text, /\$0|NaN/);
assert.match(item(priced.items, "holo").text, /cosmos/);
assert.match(item(priced.items, "rip").text, /don't/i);
assert.match(item(priced.items, "light").text, /black/);
assert.equal(priced.disclaimer, "A guide, not authentication. Grading companies authenticate cards.");
assert.equal(priced.disclaimer.includes("\n"), false);

const fireworks = item(Fake.checklist({ setId: "lc", set: "Legendary Collection", rarity: "Rare Holo", holo: true, name: "Charizard" }, { releaseDate: "2002-05-24" }).items, "holo");
assert.match(fireworks.text, /fireworks/);

const texture = item(Fake.checklist({ setId: "sv03.5", name: "Charizard ex", rarity: "Special illustration rare", holo: true }, { releaseDate: "2023-09-22" }).items, "holo");
assert.match(texture.text, /texture/i);

const flat = item(Fake.checklist({ setId: "sv03.5", name: "Caterpie", rarity: "Common", holo: false }, { releaseDate: "2023-09-22" }).items, "holo");
assert.match(flat.text, /usually flat/);

const eggs = item(Fake.checklist(
  { id: "sv08-001", setId: "sv08", name: "Exeggcute", number: "001", rarity: "Common", holo: false },
  { releaseDate: "2024-11-08", variantKey: "reverse-holofoil", printedTotal: 191, priceLabel: "$0.26" }
).items, "holo");
assert.match(eggs.text, /reverse holo/i);
assert.doesNotMatch(eggs.text, /usually flat/);

assert.doesNotMatch(app, /mountFakeCheck\([^)]*\bundefined\b/);
assert.match(app, /mountFakeCheck\(card, selectedVariant\(card\), fakeOpenNow\(\)\)/);
assert.match(app, /mountFakeCheck\(profileCard, selectedVariant\(profileCard\), fakeOpenNow\(\)\)/);
assert.match(app, /variant === undefined \? selectedVariant\(card\) : variant/);

const ids = priced.items.map(row => row.id);
assert.equal(new Set(ids).size, ids.length);
assert.deepEqual(ids.filter(id => id !== "price"), ["copyright", "number", "print", "holo", "back", "light", "stock", "rip"]);
for (const row of priced.items) {
  assert.ok(row.text && !/NaN|\$0(?:\.00)?\b/.test(row.text));
}

function memory(seed) {
  const data = Object.assign({}, seed);
  const writes = [];
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { writes.push(key); data[key] = String(value); },
    data,
    writes
  };
}
const store = memory({
  binderhuntWish: "[{\"id\":\"base1-4\"}]",
  "bh.settings.v1": "{\"currency\":\"USD\"}",
  "bh.filters.v3": "{}"
});
let state = Fake.setChecked(store, "base1-4", "copyright", true);
assert.equal(Fake.isChecked(state, "base1-4", "copyright"), true);
state = Fake.setChecked(store, "base1-4", "light", true);
state = Fake.setChecked(store, "base1-4", "copyright", false);
assert.equal(Fake.isChecked(Fake.read(store), "base1-4", "copyright"), false);
assert.equal(Fake.isChecked(Fake.read(store), "base1-4", "light"), true);
assert.deepEqual(store.writes, store.writes.map(() => "bh.fakecheck.v1"));
assert.equal(store.data.binderhuntWish, "[{\"id\":\"base1-4\"}]");
assert.equal(store.data["bh.settings.v1"], "{\"currency\":\"USD\"}");
assert.equal(store.data["bh.filters.v3"], "{}");
assert.equal(JSON.parse(store.data["bh.fakecheck.v1"]).cards["base1-4"].join(","), "light");

for (let i = 0; i < 105; i++) Fake.setChecked(store, "card-" + i, "rip", true);
const kept = Fake.read(store);
assert.ok(kept.order.length <= 100);
assert.equal(kept.cards["card-0"], undefined);
assert.ok(kept.cards["card-104"]);

const session = memory({});
Fake.setChecked(session, "sv1-1", "back", true);
session.setItem = () => { throw new Error("full"); };
const after = Fake.setChecked(session, "sv1-1", "stock", true);
assert.equal(Fake.isChecked(after, "sv1-1", "back"), true);
assert.equal(Fake.isChecked(after, "sv1-1", "stock"), true);
const remembered = Fake.read(session);
assert.equal(Fake.isChecked(remembered, "sv1-1", "back"), true);
assert.equal(Fake.isChecked(remembered, "sv1-1", "stock"), true);

console.log("ok fake-check");
