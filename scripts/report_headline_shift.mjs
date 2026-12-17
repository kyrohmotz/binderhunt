// Compare the headline raw price on this branch with the cheapest-standard
// rule on origin/main. Reads data/scrydex.json and prints a short summary.
// It does not fetch Scrydex and does not rewrite the cache.
// Run: node scripts/report_headline_shift.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const New = require(resolve(root, "js/raw-price.js"));
const oldSource = execFileSync("git", ["show", "origin/main:js/raw-price.js"], { cwd: root, encoding: "utf8" });
const oldPath = join(mkdtempSync(join(tmpdir(), "bh-raw-")), "raw-price.js");
writeFileSync(oldPath, oldSource);
const Old = require(oldPath);
const cards = JSON.parse(readFileSync(resolve(root, "data/scrydex.json"), "utf8")).cards;

function money(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

const changes = [];
let priced = 0;
let same = 0;
const reasons = { edition: 0, reverse: 0, other: 0 };

Object.keys(cards).forEach(id => {
  const rec = cards[id];
  const before = Old.headline(rec);
  const after = New.headline(rec);
  if (!before && !after) return;
  if (!before || !after) {
    changes.push({ id, name: rec && rec.name || id, before, after, delta: after ? after.price : -before.price });
    return;
  }
  priced += 1;
  if (before.variant === after.variant && before.price === after.price) {
    same += 1;
    return;
  }
  const oldKey = String(before.variant || "").toLowerCase();
  if (/firstedition|1stedition|shadowless/.test(oldKey)) reasons.edition += 1;
  else if (oldKey.includes("reverse")) reasons.reverse += 1;
  else reasons.other += 1;
  changes.push({
    id,
    name: rec && rec.name || id,
    before,
    after,
    delta: Math.round((after.price - before.price) * 100) / 100
  });
});

changes.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.id.localeCompare(b.id));
const top = changes.slice(0, 20);

console.log("priced cards " + priced);
console.log("unchanged " + same);
console.log("headline changed " + changes.length);
console.log("old row was 1st edition or shadowless " + reasons.edition);
console.log("old row was reverse holo " + reasons.reverse);
console.log("old row was another printing " + reasons.other);
console.log("20 biggest absolute changes");
top.forEach(row => {
  const oldText = row.before ? row.before.variant + " " + money(row.before.price) : "none";
  const newText = row.after ? row.after.variant + " " + money(row.after.price) : "none";
  const sign = row.delta > 0 ? "+" : "";
  console.log(row.id + " " + row.name + " | " + oldText + " -> " + newText + " | " + sign + money(row.delta));
});
