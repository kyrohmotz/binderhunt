/* Set market summary and card sort from prices already saved in this repo.
   Loaded as a classic script (window.BinderSetMarket) and as CommonJS.
   A price is the headline raw market from js/raw-price.js: the common
   standard printing, or a premium printing when that is all the card
   has. Oddball rows count only when the card has no standard printing.
   Graded rows are ignored. Zero, NaN, and anything
   under one cent are unpriced.
   The page stores the sort in bh.setsort.v1 and does not write any other key. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderSetMarket = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.setsort.v1";
  const SORTS = ["number", "price-desc", "price-asc", "rarity"];
  const POOL_BUCKETS = { c: "common", u: "uncommon", r: "rare", h: "holo", x: "ultra", a: "ultra" };

  function norm(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function rawPrice() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g.BinderRawPrice && g.BinderRawPrice.headline) return g.BinderRawPrice;
    if (typeof require === "function") {
      try { return require("./raw-price.js"); } catch (e) { return null; }
    }
    return null;
  }

  function moneyText(value) {
    const amount = typeof value === "number" ? value : NaN;
    if (!Number.isFinite(amount) || amount < 0.01) return "";
    let text = "";
    try {
      text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
    } catch (e) {
      text = "$" + amount.toFixed(2);
    }
    if (!text || /NaN|Infinity|undefined/i.test(text) || /^[^0-9]*0(?:\.00)?$/.test(text)) return "";
    return text;
  }

  /* Same buckets the pack rip uses, so a common without a price says Bulk
     and a rare without one says it has no price yet. */
  function bucketOf(rarity) {
    const t = norm(rarity).toLowerCase();
    if (!t || t === "—" || t === "-" || t === "unknown") return "";
    if (t.indexOf("uncommon") !== -1) return "uncommon";
    if (t.indexOf("common") !== -1) return "common";
    if (/illustration|hyper rare|secret|ultra|shiny ultra|radiant|amazing|mega hyper|ace spec|classic collection|legend|rare prime|double rare|shiny rare/.test(t)) return "ultra";
    if (t.indexOf("holo") !== -1 || t.indexOf("☆") !== -1) return "holo";
    if (t === "rare" || /^rare\b/.test(t)) return "rare";
    return "rare";
  }

  function displayLabel(card) {
    const text = moneyText(card && card.price);
    if (text) return text;
    const bucket = card && card.bucket;
    if (bucket === "common" || bucket === "uncommon") return "Bulk";
    return "No price yet";
  }

  function latestRaw(rec) {
    const lib = rawPrice();
    const quote = lib && lib.headline(rec);
    return quote ? quote.price : null;
  }

  function numId(value) {
    const n = parseInt(String(value || "").replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
  }

  function rarityRank(rarity) {
    const t = norm(rarity).toLowerCase();
    if (!t || t === "—" || t === "-" || t === "unknown") return -1;
    if (t.indexOf("mega hyper") !== -1 || t === "hyper rare") return 90;
    if (t.indexOf("special illustration") !== -1) return 85;
    if (t.indexOf("illustration") !== -1) return 80;
    if (t.indexOf("secret") !== -1) return 75;
    if (t.indexOf("shiny ultra") !== -1) return 74;
    if (t.indexOf("ultra") !== -1 || t.indexOf("ace spec") !== -1) return 70;
    if (t.indexOf("amazing") !== -1 || t.indexOf("radiant") !== -1) return 66;
    if (t.indexOf("prime") !== -1 || t === "legend") return 64;
    if (t.indexOf("classic collection") !== -1 || t.indexOf("full art") !== -1) return 60;
    if (t.indexOf("vmax") !== -1 || t.indexOf("vstar") !== -1) return 55;
    if (t.indexOf("double rare") !== -1 || t.indexOf("rare holo ex") !== -1) return 50;
    if (t.indexOf("shiny") !== -1) return 44;
    if (t.indexOf("holo") !== -1 || t.indexOf("☆") !== -1) return 40;
    if (t.indexOf("uncommon") !== -1) return 10;
    if (t.indexOf("common") !== -1) return 0;
    if (t.indexOf("rare") !== -1) return 20;
    return -1;
  }

  function raritiesFromPool(set, setId) {
    const map = new Map();
    if (!set || typeof set !== "object" || !setId) return map;
    Object.keys(POOL_BUCKETS).forEach(key => {
      const list = Array.isArray(set[key]) ? set[key] : [];
      list.forEach(raw => {
        const parts = String(raw || "").split("\t");
        const local = norm(parts[0]);
        if (!local || local.length > 12) return;
        const rarity = norm(parts[2]);
        map.set(String(setId) + "-" + local, {
          rarity: rarity,
          bucket: bucketOf(rarity) || POOL_BUCKETS[key]
        });
      });
    });
    return map;
  }

  function cacheCards(setId, cache) {
    const prefix = String(setId || "") + "-";
    if (prefix === "-") return [];
    const bag = cache && typeof cache === "object" ? cache : {};
    return Object.keys(bag).filter(id => id.indexOf(prefix) === 0).map(id => {
      const rec = bag[id];
      const name = rec && typeof rec.name === "string" ? rec.name : "";
      return { id: id, name: name, localId: id.slice(prefix.length) };
    });
  }

  function decorate(cards, cache, rarityMap) {
    const seen = new Set();
    const bag = cache && typeof cache === "object" ? cache : {};
    const out = [];
    (Array.isArray(cards) ? cards : []).forEach(card => {
      if (!card || !card.id || seen.has(card.id)) return;
      const id = String(card.id);
      seen.add(id);
      const known = rarityMap && typeof rarityMap.get === "function" ? rarityMap.get(id) : null;
      const rarity = norm(card.rarity) || (known && known.rarity) || "";
      const bucket = bucketOf(rarity) || (known && known.bucket) || "";
      const price = latestRaw(bag[id]);
      const number = card.localId != null && String(card.localId) !== ""
        ? String(card.localId)
        : (card.number != null ? String(card.number) : "");
      const row = {
        id: id,
        name: norm(card.name) || "Card",
        localId: number,
        number: number,
        image: typeof card.image === "string" ? card.image : "",
        rarity: rarity,
        bucket: bucket,
        price: price
      };
      row.label = displayLabel(row);
      out.push(row);
    });
    return out;
  }

  function byNumber(a, b) {
    return numId(a.number) - numId(b.number)
      || String(a.number || "").localeCompare(String(b.number || ""))
      || String(a.id || "").localeCompare(String(b.id || ""));
  }

  function normalizeSort(sort) {
    return SORTS.indexOf(sort) >= 0 ? sort : "number";
  }

  function sortCards(rows, mode) {
    const list = (Array.isArray(rows) ? rows : []).slice();
    const sort = normalizeSort(mode);
    if (sort === "number") return list.sort(byNumber);
    if (sort === "rarity") {
      return list.sort((a, b) => rarityRank(b && b.rarity) - rarityRank(a && a.rarity) || byNumber(a, b));
    }
    const dir = sort === "price-asc" ? 1 : -1;
    return list.sort((a, b) => {
      const ap = !!(a && a.price != null);
      const bp = !!(b && b.price != null);
      if (ap !== bp) return ap ? -1 : 1;
      if (ap && bp && a.price !== b.price) return (a.price - b.price) * dir;
      return byNumber(a, b);
    });
  }

  function isPriced(row) {
    if (!row || !(row.price >= 0.01) || !Number.isFinite(row.price)) return false;
    const text = row.label || moneyText(row.price);
    if (!text || /NaN|Infinity/i.test(text)) return false;
    if (/^[^0-9]*0(?:\.00)?$/.test(text)) return false;
    return true;
  }

  function summary(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const priced = list.filter(isPriced);
    let cents = 0;
    priced.forEach(row => { cents += Math.round(row.price * 100); });
    const total = cents >= 1 ? cents / 100 : null;
    const totalLabel = total != null ? moneyText(total) : "";
    const chase = sortCards(priced, "price-desc").slice(0, 5);
    let line = "";
    if (priced.length === 1) line = "1 card priced";
    else if (priced.length) line = priced.length + " cards priced";
    if (line && totalLabel) line += " · " + totalLabel + " for one of each";
    return {
      priced: priced.length,
      total: totalLabel ? total : null,
      totalLabel: totalLabel,
      chase: chase,
      line: line
    };
  }

  function readPref(storage) {
    const blank = { v: 1, sort: "number" };
    if (!storage || typeof storage.getItem !== "function") return blank;
    try {
      const raw = JSON.parse(storage.getItem(KEY) || "null");
      if (!raw || raw.v !== 1 || typeof raw !== "object") return blank;
      return { v: 1, sort: normalizeSort(raw.sort) };
    } catch (e) {
      return blank;
    }
  }

  function writePref(storage, sort) {
    const payload = { v: 1, sort: normalizeSort(sort) };
    if (storage && typeof storage.setItem === "function") storage.setItem(KEY, JSON.stringify(payload));
    return payload;
  }

  return {
    KEY,
    SORTS,
    moneyText,
    bucketOf,
    displayLabel,
    latestRaw,
    rarityRank,
    raritiesFromPool,
    cacheCards,
    decorate,
    normalizeSort,
    sortCards,
    summary,
    readPref,
    writePref
  };
});
