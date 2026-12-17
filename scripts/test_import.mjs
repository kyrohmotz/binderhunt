// CSV collection import: parsing, matching, dedupe, and undo.
// The sample fixture is synthetic. It is not a real Collectr export.
// Run: npx -y node@22 scripts/test_import.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Import = require(resolve(root, "js/import-csv.js"));
const Progress = require(resolve(root, "js/set-progress.js"));

const sw = readFileSync(resolve(root, "sw.js"), "utf8");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const app = readFileSync(resolve(root, "js/app.js"), "utf8");
assert.match(sw, /const VERSION = "bh-33"/);
assert.doesNotMatch(readFileSync(resolve(root, "js/import-csv.js"), "utf8"), /fetch\s*\(/);
assert.doesNotMatch(readFileSync(resolve(root, "js/import-ui.js"), "utf8"), /fetch\s*\(/);
assert.match(readFileSync(resolve(root, "js/import-ui.js"), "utf8"), /importDownloadMiss/);
assert.match(html, /Import collection/);
assert.match(app, /Import collection/);
assert.match(sw, /"js\/import-csv\.js"/);
assert.match(sw, /"js\/import-ui\.js"/);
assert.match(sw, /"css\/import\.css"/);
assert.equal(html.includes("js/import-csv.js"), false, "import script stays out of the first paint");
assert.match(html, /id="importSheet"/);
assert.match(app, /id="openImportShelf"/);
assert.match(app, /id="openImport"/);
assert.doesNotMatch(readFileSync(resolve(root, "js/import-csv.js"), "utf8"), /scrydex\.com/i);
assert.doesNotMatch(readFileSync(resolve(root, "js/import-ui.js"), "utf8"), /scrydex\.com/i);

const diff = spawnSync("git", ["diff", "--exit-code", "main", "--", "js/binder-turn.js", "js/card-inspect.js", "css/binder.css", "js/pocket-art.js"], { cwd: root, encoding: "utf8" });
assert.equal(diff.status, 0, "open binder files changed\n" + (diff.stdout || diff.stderr || ""));

function memory(seed) {
  const data = new Map(Object.entries(seed || {}));
  const writes = [];
  return {
    writes,
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { writes.push(["set", key]); data.set(key, String(value)); },
    removeItem(key) { writes.push(["del", key]); data.delete(key); }
  };
}

const catalog = Import.indexCatalog([
  { id: "base1-4", name: "Charizard", setId: "base1", setName: "Base Set", number: "4" },
  { id: "base1-58", name: "Pikachu", setId: "base1", setName: "Base Set", number: "58" },
  { id: "base1-25", name: "Pikachu", setId: "base1", setName: "Base Set", number: "25" },
  { id: "base4-4", name: "Charizard", setId: "base4", setName: "Base Set 2", number: "4" },
  { id: "base2-10", name: "Scyther", setId: "base2", setName: "Jungle", number: "10" },
  { id: "base5-2", name: "Dark Blastoise", setId: "base5", setName: "Team Rocket", number: "20" },
  { id: "ex7-2", name: "Dark Blastoise", setId: "ex7", setName: "Team Rocket Returns", number: "20" },
  { id: "hgss1-1", name: "Arcanine", setId: "hgss1", setName: "HeartGold SoulSilver", number: "1" },
  { id: "sv01-4", name: "Charmander", setId: "sv01", setName: "Scarlet & Violet", number: "4" },
  { id: "sv08-001", name: "Exeggcute", setId: "sv08", setName: "Surging Sparks", number: "001" },
  { id: "sv08-192", name: "Exeggcute", setId: "sv08", setName: "Surging Sparks", number: "192" }
]);

const messy = "\uFEFFPRODUCT NAME, Set   Name , Card   Number ,Total Quantity,Card Condition,Market Price,Notes\r\n" +
  "Charmander,Scarlet & Violet,004,1,Near Mint,1.00,extra\r\n" +
  "\"Pikachu, the mouse\",Base Set,58,1,NM,1,\"quoted, note\"\r\n";
const messyParsed = Import.parseCsv(messy);
assert.equal(messyParsed.ok, true);
assert.deepEqual(messyParsed.columns, { name: 0, set: 1, number: 2, quantity: 3, condition: 4 });
assert.equal(messyParsed.rows[0].name, "Charmander");
assert.equal(messyParsed.rows[0].number, "004");
assert.equal(messyParsed.rows[1].name, "Pikachu, the mouse");
assert.equal(messyParsed.rows[1].set, "Base Set");
assert.equal(messyParsed.columns.pricePaid, undefined);
assert.equal(Import.moneyText(0), "");
assert.equal(Import.moneyText("0.00"), "");
assert.equal(Import.moneyText("$0"), "");
assert.equal(Import.moneyText(NaN), "");
assert.equal(Import.moneyText("sold"), "");
assert.equal(Import.moneyText("$1,240.00"), "$1,240.00");
assert.equal(Import.moneyText(12.5), "$12.50");
assert.equal(Import.gradeLabel({ grade: "Ungraded", grader: "" }), "");
assert.equal(Import.gradeLabel({ grade: "10", grader: "PSA" }), "PSA 10");
assert.equal(Import.gradeLabel({ grade: "PSA 10", grader: "" }), "PSA 10");
assert.equal(Import.gradeLabel({ grade: "PSA 10", grader: "PSA" }), "PSA 10");
assert.equal(Import.gradeLabel({ grade: "9.5", grader: "BGS" }), "BGS 9.5");
assert.equal(Import.gradeLabel({ grade: "", grader: "" }), "");

const quotedNewline = Import.parseCsv("name,set,number\n\"Pika\nchu\",Base Set,58\nAbra,Base Set,43\n");
assert.equal(quotedNewline.ok, true);
assert.equal(quotedNewline.rows.length, 2);
assert.equal(quotedNewline.rows[0].name, "Pika chu");
assert.equal(quotedNewline.rows[1].name, "Abra");
assert.equal(quotedNewline.rows[1].line > quotedNewline.rows[0].line, true);

assert.equal(Import.parseCsv("").ok, false);
assert.equal(Import.parseCsv("price,notes\n1,hi\n").ok, false);
assert.equal(Import.parseCsv("name,set,number\n").rows.length, 0);

const tcg = Import.parseCsv("TCGplayer Id,Product Line,Set Name,Product Name,Number,Rarity,Condition,Total Quantity,Photo URL\n9,Pokemon,Jungle,Scyther,10,Holo,Near Mint,1,http://example.invalid/x\n");
assert.equal(tcg.ok, true);
assert.equal(tcg.rows[0].name, "Scyther");
assert.equal(tcg.rows[0].set, "Jungle");
assert.equal(tcg.rows[0].number, "10");
assert.equal(tcg.rows[0].quantity, 1);
assert.equal(tcg.rows[0].condition, "Near Mint");

const fixtureBytes = readFileSync(resolve(root, "fixtures/collectr-sample.csv"));
assert.equal(fixtureBytes[0], 0xEF);
assert.equal(fixtureBytes.includes(Buffer.from("\r\n")), true);
assert.match(fixtureBytes.toString("utf8"), /Not a real collection/);
const fixture = Import.parseCsv(fixtureBytes.toString("utf8"));
assert.equal(fixture.ok, true, fixture.error);
assert.equal(fixture.rows.length, 7);
assert.equal(fixture.rows[0].name, "Charizard");
assert.equal(fixture.rows[0].set, "Base Set");
assert.equal(fixture.rows[0].number, "4/102");
assert.equal(fixture.rows[1].set, "Base Set, Unlimited");
assert.equal(fixture.rows[1].quantity, 2);
assert.equal(fixture.rows[2].number, "");
assert.equal(fixture.rows[6].quantity, 0);
assert.equal(fixture.columns.grade, 7);
assert.equal(fixture.columns.condition, 8);
assert.equal(fixture.columns.pricePaid, 9);
assert.equal(fixture.columns.quantity, 10);
assert.equal(fixture.rows[0].pricePaid, "12.00");
assert.equal(fixture.rows[0].grade, "");
assert.equal(Import.moneyText(fixture.rows[0].pricePaid), "$12.00");
assert.equal(Import.moneyText(fixture.rows[4].pricePaid), "");
assert.notEqual(fixture.rows[0].pricePaid, "400.00");

const report = Import.matchRows(fixture.rows, catalog);
const byLine = new Map(report.rows.map(row => [row.row.line, row]));
assert.equal(byLine.get(fixture.rows[0].line).status, "matched");
assert.equal(byLine.get(fixture.rows[0].line).via, "number");
assert.equal(byLine.get(fixture.rows[0].line).card.id, "base1-4");
assert.equal(byLine.get(fixture.rows[1].line).card.id, "base1-58");
assert.equal(byLine.get(fixture.rows[2].line).status, "ambiguous");
assert.deepEqual(byLine.get(fixture.rows[2].line).choices.map(card => card.id).sort(), ["base1-25", "base1-58"]);
assert.equal(byLine.get(fixture.rows[3].line).status, "matched");
assert.equal(byLine.get(fixture.rows[3].line).via, "name");
assert.equal(byLine.get(fixture.rows[3].line).card.id, "base2-10");
assert.equal(byLine.get(fixture.rows[4].line).status, "unmatched");
assert.match(byLine.get(fixture.rows[4].line).reason, /Fakemon Island/);
assert.equal(byLine.get(fixture.rows[5].line).card.id, "base1-4");
assert.equal(byLine.get(fixture.rows[6].line).status, "skipped");
assert.match(byLine.get(fixture.rows[6].line).reason, /Quantity is 0/);

const baseOnly = Import.matchRows([{ line: 1, name: "Charizard", set: "Base", number: "4", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(baseOnly.rows[0].card.id, "base1-4");
const hgss = Import.matchRows([{ line: 1, name: "Arcanine", set: "HeartGold & SoulSilver", number: "1", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(hgss.rows[0].card.id, "hgss1-1");
const codeOnly = Import.matchRows([{ line: 1, name: "Charmander", set: "", number: "4", quantity: 1, condition: "Near Mint", setCode: "SVI" }], catalog);
assert.equal(codeOnly.rows[0].status, "matched");
assert.equal(codeOnly.rows[0].card.id, "sv01-4");
const padded = Import.matchRows([{ line: 1, name: "Exeggcute", set: "Surging Sparks", number: "001", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(padded.rows[0].card.id, "sv08-001");
const eggs = Import.matchRows([{ line: 1, name: "Exeggcute", set: "Surging Sparks", number: "", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(eggs.rows[0].status, "ambiguous");
const rocket = Import.matchRows([{ line: 1, name: "Dark Blastoise", set: "Rocket", number: "20", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(rocket.rows[0].status, "ambiguous");
const missingNumber = Import.matchRows([{ line: 1, name: "Missingno", set: "Base Set", number: "999", quantity: 1, condition: "", setCode: "" }], catalog);
assert.equal(missingNumber.rows[0].status, "unmatched");
assert.match(missingNumber.rows[0].reason, /999/);
assert.match(missingNumber.rows[0].reason, /Base Set/);

const paidHeaders = Import.parseCsv('Product Name,Set,Card Number,Market Price (As of 2024-01-01),Price Override,Average Cost Paid,Grade,Grading Company\nCharizard,Base Set,4,400.00,9.99,"$1,240.00",10,PSA\nPikachu,Base Set,58,1.50,2,0,Ungraded,\n"Pikachu, the mouse",Base Set,25,9.00,1,12.50,PSA 10,\n');
assert.equal(paidHeaders.ok, true, paidHeaders.error);
assert.equal(paidHeaders.columns.pricePaid, 5);
assert.equal(paidHeaders.rows[0].pricePaid, "$1,240.00");
assert.equal(Import.moneyText(paidHeaders.rows[0].pricePaid), "$1,240.00");
assert.equal(paidHeaders.rows[0].grade, "10");
assert.equal(paidHeaders.rows[0].grader, "PSA");
assert.equal(Import.gradeLabel(paidHeaders.rows[0]), "PSA 10");
assert.equal(Import.moneyText(paidHeaders.rows[1].pricePaid), "");
assert.equal(Import.gradeLabel(paidHeaders.rows[1]), "");
assert.equal(paidHeaders.rows[2].name, "Pikachu, the mouse");
assert.equal(Import.gradeLabel(paidHeaders.rows[2]), "PSA 10");
const barePrice = Import.parseCsv("name,set,number,Price,Market Price,TCG Market Price\nAbra,Base Set,43,5,6,7\n");
assert.equal(barePrice.rows[0].pricePaid, "");
const costCol = Import.parseCsv("Card Name,Set,Card Number,Cost\nAbra,Base Set,43,$2.00\n");
assert.equal(Import.moneyText(costCol.rows[0].pricePaid), "$2.00");

const genericBytes = readFileSync(resolve(root, "fixtures/generic-sample.csv"));
assert.match(genericBytes.toString("utf8"), /"Pikachu, the mouse"/);
assert.match(genericBytes.toString("utf8"), /"Base Set, Unlimited"/);
const generic = Import.parseCsv(genericBytes.toString("utf8"));
assert.equal(generic.ok, true, generic.error);
assert.equal(generic.rows.length, 7);
assert.equal(generic.columns.name, 0);
assert.equal(generic.columns.set, 1);
assert.equal(generic.columns.setCode, 2);
assert.equal(generic.columns.number, 3);
assert.equal(generic.columns.pricePaid, 8);
assert.equal(generic.rows[0].name, "Pikachu, the mouse");
assert.equal(generic.rows[1].set, "Base Set, Unlimited");
assert.equal(generic.rows[1].setCode, "BS");
assert.equal(generic.rows[1].pricePaid, "$12.50");
assert.equal(Import.gradeLabel(generic.rows[1]), "PSA 10");
assert.equal(Import.moneyText(generic.rows[1].pricePaid), "$12.50");
assert.equal(Import.gradeLabel(generic.rows[2]), "BGS 9.5");
assert.equal(Import.gradeLabel(generic.rows[3]), "");
assert.equal(Import.moneyText(generic.rows[3].pricePaid), "");
const genericReport = Import.matchRows(generic.rows, catalog);
const genericByName = new Map(genericReport.rows.map(row => [row.row.name, row]));
assert.equal(genericByName.get("Pikachu, the mouse").card.id, "base1-58");
assert.equal(genericByName.get("Pikachu, the mouse").via, "number");
assert.equal(genericByName.get("Charizard").card.id, "base1-4");
assert.equal(genericByName.get("Scyther").card.id, "base2-10");
assert.equal(genericByName.get("Charmander").card.id, "sv01-4");
assert.equal(genericByName.get("Missingno").status, "unmatched");
assert.equal(genericByName.get("Exeggcute").card.id, "sv08-001");
assert.equal(genericByName.get("Dark Blastoise").status, "ambiguous");
const genericMiss = Import.unmatchedCsv(genericReport);
assert.match(genericMiss, /"Fakemon Island, Home"/);
assert.doesNotMatch(genericMiss, /Charizard/);
assert.doesNotMatch(genericMiss, /Scyther/);

const commaMiss = Import.matchRows([{ line: 4, name: "Pikachu, the mouse", set: "Fakemon Island, Home", number: "1", quantity: 1, condition: "Damaged", grade: "PSA 10", grader: "", pricePaid: "$1,240.00", setCode: "" }], catalog);
const exported = Import.unmatchedCsv(commaMiss);
assert.match(exported, /"Pikachu, the mouse"/);
assert.match(exported, /"\$1,240\.00"/);
assert.match(exported, /line,name,set,set code,number,quantity,condition,grade,grading company,price paid,reason/);
const back = Import.parseCsv("\uFEFF" + exported);
assert.equal(back.ok, true, back.error);
assert.equal(back.rows[0].name, "Pikachu, the mouse");
assert.equal(back.rows[0].set, "Fakemon Island, Home");
assert.equal(back.rows[0].pricePaid, "$1,240.00");
assert.equal(back.rows[0].grade, "PSA 10");
assert.equal(Import.moneyText(back.rows[0].pricePaid), "$1,240.00");
assert.equal(Import.gradeLabel(back.rows[0]), "PSA 10");

function missRow(line, row) {
  return {
    status: "unmatched",
    reason: "No set name, so this row cannot be matched.",
    row: Object.assign({ line, name: "", set: "", setCode: "", number: "", quantity: 1, condition: "", grade: "", grader: "", pricePaid: "" }, row)
  };
}
const guarded = Import.unmatchedCsv({ rows: [
  missRow(2, { name: "=1+1", grade: "=10", grader: "+PSA", pricePaid: "@12" }),
  missRow(3, { name: "+plus" }),
  missRow(4, { name: "-minus" }),
  missRow(5, { name: "@at" }),
  missRow(6, { name: "\tcmd" }),
  missRow(7, { name: "\rcmd" }),
  missRow(8, { name: " =1+1" }),
  missRow(9, { name: "Abra", set: "Base Set", number: "43", grade: "10", grader: "PSA", pricePaid: "4.00" }),
  missRow(10, { name: "Pikachu, the mouse", set: "Fakemon Island, Home", pricePaid: "$1,240.00", grade: "PSA 10" })
]});
assert.match(guarded, /'=1\+1/);
assert.match(guarded, /'=10/);
assert.match(guarded, /'\+PSA/);
assert.match(guarded, /'@12/);
assert.match(guarded, /'\+plus/);
assert.match(guarded, /'-minus/);
assert.match(guarded, /'@at/);
assert.match(guarded, /'\tcmd/);
assert.match(guarded, /"'\rcmd"/);
assert.match(guarded, /' =1\+1/);
assert.doesNotMatch(guarded, /(^|[,])[=+\-@\t\r]/);
const guardedBack = Import.parseCsv("\uFEFF" + guarded);
assert.equal(guardedBack.ok, true, guardedBack.error);
const guardedByName = new Map(guardedBack.rows.map(row => [row.name, row]));
assert.equal(guardedByName.get("'=1+1").grade, "'=10");
assert.equal(guardedByName.get("'=1+1").grader, "'+PSA");
assert.equal(guardedByName.get("'=1+1").pricePaid, "'@12");
assert.equal(guardedByName.has("+plus"), false);
assert.equal(guardedByName.has("'+plus"), true);
assert.equal(guardedByName.has("-minus"), false);
assert.equal(guardedByName.has("'-minus"), true);
assert.equal(guardedByName.has("@at"), false);
assert.equal(guardedByName.has("'@at"), true);
assert.equal([...guardedByName.keys()].some(name => name === "\tcmd" || name === "cmd"), false);
assert.equal([...guardedByName.keys()].filter(name => name.includes("cmd")).every(name => name.charAt(0) === "'"), true);
assert.equal(guardedByName.get("Abra").set, "Base Set");
assert.equal(guardedByName.get("Abra").number, "43");
assert.equal(guardedByName.get("Abra").grade, "10");
assert.equal(guardedByName.get("Abra").grader, "PSA");
assert.equal(guardedByName.get("Abra").pricePaid, "4.00");
assert.equal(guardedByName.get("Abra").name.charAt(0), "A");
assert.equal(guardedByName.get("Pikachu, the mouse").set, "Fakemon Island, Home");
assert.equal(guardedByName.get("Pikachu, the mouse").pricePaid, "$1,240.00");
assert.equal(guardedByName.get("Pikachu, the mouse").grade, "PSA 10");
assert.match(guarded, /"Pikachu, the mouse"/);
const clash = Import.indexCatalog([
  { id: "sv01-004", name: "Breloom", setId: "sv01", setName: "Scarlet & Violet", number: "004" },
  { id: "sv01-4", name: "Charmander", setId: "sv01", setName: "Scarlet & Violet", number: "4" }
]);
const bothNumbers = Import.matchRows([{ line: 1, name: "Charmander", set: "Scarlet & Violet", number: "004", quantity: 1, condition: "", grade: "", grader: "", pricePaid: "0", setCode: "SVI" }], clash);
assert.equal(bothNumbers.rows[0].status, "matched");
assert.equal(bothNumbers.rows[0].card.id, "sv01-4");
assert.equal(Import.moneyText(bothNumbers.rows[0].row.pricePaid), "");
const onlyWrong = Import.indexCatalog([
  { id: "sv01-004", name: "Breloom", setId: "sv01", setName: "Scarlet & Violet", number: "004" }
]);
const wrongNumber = Import.matchRows([{ line: 1, name: "Charmander", set: "Scarlet & Violet", number: "004", quantity: 1, condition: "", grade: "", grader: "", pricePaid: "0", setCode: "" }], onlyWrong);
assert.equal(wrongNumber.rows[0].status, "ambiguous");
assert.equal(wrongNumber.rows[0].card, null);
assert.deepEqual(wrongNumber.rows[0].choices.map(card => card.id), ["sv01-004"]);
assert.match(wrongNumber.rows[0].reason, /Breloom/);
assert.match(wrongNumber.rows[0].reason, /Charmander/);

const fixtureMiss = Import.unmatchedCsv(report);
assert.match(fixtureMiss, /Fakemon Island/);
assert.match(fixtureMiss, /Quantity is 0/);
assert.doesNotMatch(fixtureMiss, /Charizard/);
assert.doesNotMatch(fixtureMiss, /Scyther/);

const planned = Import.plan(report, { destination: "owned", ownedIds: ["base1-58"], wishIds: [], picks: {} });
assert.deepEqual(planned.add.map(card => card.id), ["base1-4", "base2-10"]);
assert.equal(planned.unresolved, 1);
assert.equal(planned.duplicate.some(row => row.card.id === "base1-58" && row.because === "saved"), true);
assert.equal(planned.duplicate.some(row => row.card.id === "base1-4" && row.because === "file"), true);

const picked = Import.plan(report, { destination: "wish", ownedIds: [], wishIds: [], picks: { [fixture.rows[2].line]: "base1-25" } });
assert.equal(picked.add.some(card => card.id === "base1-25"), true);
assert.equal(picked.unresolved, 0);
const skippedPick = Import.plan(report, { destination: "wish", ownedIds: [], wishIds: [], picks: { [fixture.rows[2].line]: "skip" } });
assert.equal(skippedPick.add.some(card => card.id === "base1-25"), false);
assert.equal(skippedPick.unresolved, 0);

const store = memory({
  "bh.owned.v1": JSON.stringify({ v: 1, ids: ["base1-58"], sets: { "base1-58": "base1" }, celebrated: ["set:base1"], seeded: true, note: "keep" }),
  "bh.filters.v3": JSON.stringify({ set: "sv08" }),
  "bh.settings.v1": JSON.stringify({ sound: false }),
  "bh.binders.v1": JSON.stringify({ discoveryId: "", binders: [] }),
  "bh.log.v1": JSON.stringify({ v: 1, days: [], events: [] }),
  "bh.setprogress.v1": JSON.stringify({ v: 1, sort: "closest" })
});
const baseCards = [
  { id: "base1-4", name: "Charizard", setId: "base1", number: "4" },
  { id: "base1-58", name: "Pikachu", setId: "base1", number: "58" },
  { id: "base1-25", name: "Pikachu", setId: "base1", number: "25" }
];
const beforeProg = Progress.progress(baseCards, ["base1-58"], []);
assert.equal(beforeProg.owned, 1);
assert.equal(beforeProg.pct, 33);
const first = Import.commit(store, planned);
assert.equal(first.ok, true);
assert.deepEqual(first.added.map(card => card.id), ["base1-4", "base2-10"]);
assert.deepEqual(store.writes.map(row => row[1]), [Import.KEYS.owned, Import.KEYS.undo]);
const owned = JSON.parse(store.getItem(Import.KEYS.owned));
assert.deepEqual(owned.ids, ["base1-58", "base1-4", "base2-10"]);
assert.equal(owned.sets["base1-58"], "base1");
assert.equal(owned.sets["base1-4"], "base1");
assert.deepEqual(owned.celebrated, ["set:base1"]);
assert.equal(owned.note, "keep");
assert.equal(owned.seeded, true);
assert.equal(store.getItem(Import.KEYS.wish), null);
assert.equal(store.getItem("bh.setprogress.v1"), JSON.stringify({ v: 1, sort: "closest" }));
assert.equal(store.writes.some(row => row[1] === "bh.setprogress.v1"), false);
const afterProg = Progress.progress(baseCards, owned.ids, []);
assert.equal(afterProg.owned, 2);
assert.equal(afterProg.pct, 67);
assert.equal(store.getItem("bh.filters.v3"), JSON.stringify({ set: "sv08" }));
assert.equal(store.getItem("bh.settings.v1"), JSON.stringify({ sound: false }));
assert.equal(store.getItem("bh.binders.v1"), JSON.stringify({ discoveryId: "", binders: [] }));
assert.equal(store.getItem("bh.log.v1"), JSON.stringify({ v: 1, days: [], events: [] }));

const again = Import.plan(report, { destination: "owned", ownedIds: owned.ids, wishIds: [], picks: {} });
const writeCount = store.writes.length;
const second = Import.commit(store, again);
assert.equal(second.added.length, 0);
assert.equal(store.writes.length, writeCount);
assert.equal(store.getItem(Import.KEYS.wish), null);

const undone = Import.undo(store);
assert.equal(undone.ok, true);
assert.deepEqual(undone.removed, ["base1-4", "base2-10"]);
const restored = JSON.parse(store.getItem(Import.KEYS.owned));
assert.deepEqual(restored.ids, ["base1-58"]);
assert.equal(restored.sets["base1-58"], "base1");
assert.equal(restored.sets["base1-4"], undefined);
assert.deepEqual(restored.celebrated, ["set:base1"]);
assert.equal(restored.note, "keep");
assert.equal(store.getItem(Import.KEYS.undo), null);
assert.equal(store.getItem("bh.setprogress.v1"), JSON.stringify({ v: 1, sort: "closest" }));
const undoneProg = Progress.progress(baseCards, restored.ids, []);
assert.equal(undoneProg.owned, 1);
assert.equal(undoneProg.pct, 33);
assert.equal(store.getItem("bh.filters.v3"), JSON.stringify({ set: "sv08" }));
const afterUndo = store.writes.length;
const secondUndo = Import.undo(store);
assert.equal(secondUndo.ok, false);
assert.equal(store.writes.length, afterUndo);

const wishStore = memory({ "bh.filters.v3": "{}" });
const wishPlan = Import.plan(report, { destination: "wish", ownedIds: [], wishIds: [], picks: { [fixture.rows[2].line]: "base1-25" } });
const wished = Import.commit(wishStore, wishPlan);
assert.equal(wished.wrote.wish, true);
assert.equal(wished.wrote.owned, false);
assert.equal(wishStore.getItem(Import.KEYS.owned), null);
assert.equal(wishStore.getItem("bh.filters.v3"), "{}");
const wish = JSON.parse(wishStore.getItem(Import.KEYS.wish));
assert.equal(wish.some(card => card.id === "base1-4"), true);
assert.equal(wish.some(card => card.id === "base1-25"), true);
wish.forEach(card => {
  assert.equal(Object.hasOwn(card, "condition"), false);
  assert.equal(Object.hasOwn(card, "quantity"), false);
  assert.equal(Object.hasOwn(card, "price"), false);
  assert.equal(Object.hasOwn(card, "grade"), false);
  assert.equal(Object.hasOwn(card, "grader"), false);
  assert.equal(Object.hasOwn(card, "pricePaid"), false);
});
const wishProg = Progress.progress(baseCards, [], wish.map(card => card.id));
assert.equal(wishProg.owned, 0);
assert.equal(wishProg.wishOnly, 3);
const wishAgain = Import.commit(wishStore, Import.plan(report, {
  destination: "wish",
  ownedIds: [],
  wishIds: wish.map(card => card.id),
  picks: { [fixture.rows[2].line]: "base1-25" }
}));
assert.equal(wishAgain.added.length, 0);
const wishUndo = Import.undo(wishStore);
assert.equal(wishUndo.destination, "wish");
assert.equal(wishStore.getItem(Import.KEYS.owned), null);
assert.equal(JSON.parse(wishStore.getItem(Import.KEYS.wish)).length, 0);
assert.equal(wishStore.getItem("bh.filters.v3"), "{}");

const emptyStore = memory({ "bh.settings.v1": "{\"sound\":false}" });
const before = emptyStore.writes.length;
Import.commit(emptyStore, { destination: "owned", add: [] });
assert.equal(emptyStore.writes.length, before);
assert.equal(emptyStore.getItem(Import.KEYS.owned), null);
assert.equal(emptyStore.getItem("bh.settings.v1"), "{\"sound\":false}");

const broken = memory({ "bh.owned.v1": "{", "bh.filters.v3": "[]" });
const broke = Import.commit(broken, planned);
assert.equal(broke.ok, false);
assert.equal(broken.getItem(Import.KEYS.owned), "{");
assert.equal(broken.getItem(Import.KEYS.undo), null);
assert.equal(broken.getItem("bh.filters.v3"), "[]");

const pools = JSON.parse(readFileSync(resolve(root, "data/pack-pools.json"), "utf8"));
const real = Import.indexCatalog(Import.cardsFromPools(pools));
const realHit = Import.matchRows([{ line: 2, name: "Charizard", set: "Base Set", number: "4/102", quantity: 1, condition: "Near Mint", setCode: "" }], real);
assert.equal(realHit.rows[0].status, "matched");
assert.equal(realHit.rows[0].card.id, "base1-4");
assert.match(realHit.rows[0].card.thumb, /base1\/4\/low\.webp$/);
const realEggs = Import.matchRows([{ line: 3, name: "Exeggcute", set: "Surging Sparks", number: "", quantity: 1, condition: "", setCode: "" }], real);
assert.equal(realEggs.rows[0].status, "ambiguous");
assert.equal(realEggs.rows[0].choices.length >= 2, true);

function importRow(line, name, set, number, pricePaid) {
  return { line, name, set, number, quantity: 1, condition: "", grade: "", grader: "", pricePaid: pricePaid || "", setCode: "" };
}
const sameCard = Import.matchRows([
  importRow(2, "Charizard VMAX", "Darkness Ablaze", "20"),
  importRow(3, "Pikachu V", "Vivid Voltage", "43"),
  importRow(4, "PikachuV", "Vivid Voltage", "43"),
  importRow(5, "CharizardVMAX", "Darkness Ablaze", "20"),
  importRow(6, "Mew EX", "151", "151"),
  importRow(7, "Mew-EX", "151", "151"),
  importRow(8, "MewEX", "151", "151"),
  importRow(9, "Pikachu, the mouse", "Base Set", "58"),
  importRow(10, "Pikachu (Reverse Holofoil)", "Base Set", "58"),
  importRow(11, "Charizard - Holofoil", "Base Set", "4"),
  importRow(12, "Charizard - 1st Edition", "Base Set", "4"),
  importRow(13, "Flabebe", "Flashfire", "62"),
  importRow(14, "Farfetch\u2019d", "Base Set", "27"),
  importRow(15, "Farfetchd", "Base Set", "27"),
  importRow(16, "Nidoran\u2640", "Legendary Collection", "82"),
  importRow(17, "Dark Charizard", "Team Rocket", "4"),
  importRow(18, "Brock's Geodude", "Gym Heroes", "66")
], real);
const sameByLine = new Map(sameCard.rows.map(row => [row.row.line, row]));
assert.equal(sameByLine.get(2).status, "matched");
assert.equal(sameByLine.get(2).card.id, "swsh3-20");
assert.equal(sameByLine.get(2).card.name, "Charizard VMAX");
assert.equal(sameByLine.get(3).card.id, "swsh4-43");
assert.equal(sameByLine.get(3).card.name, "Pikachu V");
assert.equal(sameByLine.get(4).card.id, "swsh4-43");
assert.equal(sameByLine.get(5).card.id, "swsh3-20");
assert.equal(sameByLine.get(6).status, "matched");
assert.equal(sameByLine.get(6).via, "number");
assert.equal(sameByLine.get(6).card.id, "sv03.5-151");
assert.equal(sameByLine.get(6).card.name, "Mew ex");
assert.equal(sameByLine.get(7).card.id, "sv03.5-151");
assert.equal(sameByLine.get(8).card.id, "sv03.5-151");
assert.equal(sameByLine.get(9).status, "matched");
assert.equal(sameByLine.get(9).via, "number");
assert.equal(sameByLine.get(9).card.id, "base1-58");
assert.equal(sameByLine.get(9).card.name, "Pikachu");
assert.equal(sameByLine.get(10).card.id, "base1-58");
assert.equal(sameByLine.get(11).card.id, "base1-4");
assert.equal(sameByLine.get(12).card.id, "base1-4");
assert.equal(sameByLine.get(13).card.id, "xy2-62");
assert.equal(sameByLine.get(13).card.name, "Flabébé");
assert.equal(sameByLine.get(14).card.id, "base1-27");
assert.equal(sameByLine.get(14).card.name, "Farfetch'd");
assert.equal(sameByLine.get(15).card.id, "base1-27");
assert.equal(sameByLine.get(16).card.id, "lc-82");
assert.equal(sameByLine.get(16).card.name, "Nidoran ♀");
assert.equal(sameByLine.get(17).card.id, "base5-4");
assert.equal(sameByLine.get(17).card.name, "Dark Charizard");
assert.equal(sameByLine.get(18).card.id, "gym1-66");
assert.equal(sameByLine.get(18).card.name, "Brock's Geodude");

const mewExCatalog = Import.indexCatalog([
  { id: "ex12-1", name: "Mew EX", setId: "ex12", setName: "Legend Maker", number: "1" }
]);
const mewExLower = Import.matchRows([importRow(1, "Mew ex", "Legend Maker", "1")], mewExCatalog);
assert.equal(mewExLower.rows[0].status, "matched");
assert.equal(mewExLower.rows[0].card.id, "ex12-1");
assert.equal(mewExLower.rows[0].card.name, "Mew EX");

const lvxCatalog = Import.indexCatalog([
  { id: "dp1-1", name: "Charizard G LV.X", setId: "dp1", setName: "Diamond and Pearl", number: "1" }
]);
assert.equal(Import.matchRows([importRow(1, "Charizard G LVX", "Diamond and Pearl", "1")], lvxCatalog).rows[0].status, "matched");
assert.equal(Import.matchRows([importRow(1, "Charizard G Lv. X", "Diamond and Pearl", "1")], lvxCatalog).rows[0].status, "matched");
assert.equal(Import.matchRows([importRow(1, "Charizard", "Diamond and Pearl", "1")], lvxCatalog).rows[0].status, "ambiguous");

const speciesCatalog = Import.indexCatalog([
  { id: "sm1-1", name: "Toxapex", setId: "sm1", setName: "Sun and Moon", number: "1" },
  { id: "sv1-1", name: "Smoliv", setId: "sv1", setName: "Sample Set", number: "2" }
]);
assert.equal(Import.matchRows([importRow(1, "Toxapex", "Sun and Moon", "1")], speciesCatalog).rows[0].status, "matched");
assert.equal(Import.matchRows([importRow(1, "Toxap ex", "Sun and Moon", "1")], speciesCatalog).rows[0].status, "ambiguous");
assert.equal(Import.matchRows([importRow(1, "Smoliv", "Sample Set", "2")], speciesCatalog).rows[0].status, "matched");
assert.equal(Import.matchRows([importRow(1, "Smoli V", "Sample Set", "2")], speciesCatalog).rows[0].status, "ambiguous");

const wrongCard = Import.matchRows([
  importRow(2, "Charizard VMAX", "Base Set", "4", "8.00"),
  importRow(3, "Pikachu", "Vivid Voltage", "43"),
  importRow(4, "Charizard", "Darkness Ablaze", "20"),
  importRow(5, "Mew", "Scarlet & Violet", "4"),
  importRow(6, "Charmander", "Scarlet & Violet", "004", "0"),
  importRow(7, "Charizard", "Team Rocket", "4"),
  importRow(8, "Geodude", "Gym Heroes", "66"),
  importRow(9, "Charizard V", "Darkness Ablaze", "20")
], real);
wrongCard.rows.forEach(row => {
  assert.equal(row.status, "ambiguous", row.row.name + " " + row.status);
  assert.equal(row.card, null);
});
assert.equal(wrongCard.rows[0].choices.some(card => card.id === "base1-4" && card.name === "Charizard"), true);
assert.equal(wrongCard.rows[1].choices.some(card => card.id === "swsh4-43" && card.name === "Pikachu V"), true);
assert.equal(wrongCard.rows[2].choices.some(card => card.id === "swsh3-20" && card.name === "Charizard VMAX"), true);
assert.equal(wrongCard.rows[3].choices.some(card => card.id === "sv01-004" && card.name === "Breloom"), true);
assert.equal(wrongCard.rows[4].choices.some(card => card.id === "sv01-004" && card.name === "Breloom"), true);
assert.equal(wrongCard.rows[5].choices.some(card => card.id === "base5-4" && card.name === "Dark Charizard"), true);
assert.equal(wrongCard.rows[6].choices.some(card => card.name === "Brock's Geodude"), true);
assert.equal(wrongCard.rows[7].choices.some(card => card.id === "swsh3-20"), true);
const wrongPlan = Import.plan(wrongCard, { destination: "owned", ownedIds: [], wishIds: [], picks: {} });
assert.deepEqual(wrongPlan.add, []);
assert.equal(wrongPlan.unresolved, wrongCard.rows.length);
const wrongStore = memory({ "bh.filters.v3": "{}" });
const wrongCommit = Import.commit(wrongStore, wrongPlan);
assert.equal(wrongCommit.added.length, 0);
assert.equal(wrongStore.getItem(Import.KEYS.owned), null);
assert.equal(wrongStore.getItem("bh.filters.v3"), "{}");
assert.equal(wrongPlan.add.some(card => card.name === "Breloom" || card.id === "sv01-004"), false);

console.log("import ok", Import.summarize(report));
