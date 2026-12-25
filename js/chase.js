/* Species and illustrator master-set chase math.
   Loaded as a classic script (window.BinderChase) and as CommonJS.
   Reads only records already in memory. It does not fetch Scrydex or
   TCGdex. Headline prices come from BinderRawPrice. Graded rows are
   ignored. Zero, NaN, and anything under one cent are unpriced and are
   never formatted as NaN or $0. Pins live in bh.chase.v1. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderChase = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.chase.v1";
  const PIN_CAP = 12;
  const SORTS = ["price-desc", "price-asc", "newest", "oldest", "name"];
  const FILTERS = ["all", "missing", "owned", "wishlisted"];
  const TYPES = ["pokemon", "artist"];

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function browse() { return lib("browse.js", "BinderBrowse"); }
  function rawPrice() { return lib("raw-price.js", "BinderRawPrice"); }

  function norm(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function keyOf(value) {
    return norm(value).toLowerCase();
  }

  function positive(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function moneyText(value) {
    const n = positive(value);
    if (!n) return "";
    let text = "";
    try {
      text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
    } catch (e) {
      text = "$" + n.toFixed(2);
    }
    if (!text || /NaN|Infinity|undefined/i.test(text) || /^[^0-9]*0(?:\.00)?$/.test(text)) return "";
    return text;
  }

  function compactMoney(value) {
    const n = positive(value);
    if (!n) return "";
    if (n >= 10000) return "$" + Math.round(n / 1000) + "k";
    if (n >= 100) return "$" + Math.round(n).toLocaleString("en-US");
    if (Math.abs(n - Math.round(n)) < 0.001) return "$" + String(Math.round(n));
    return "$" + n.toFixed(2);
  }

  function headlineOf(rec) {
    const R = rawPrice();
    if (R && typeof R.headline === "function") {
      const quote = R.headline(rec);
      return quote ? positive(quote.price) : null;
    }
    const B = browse();
    if (B && typeof B.latestPrice === "function") return positive(B.latestPrice(rec));
    return null;
  }

  function speciesOf(name) {
    const B = browse();
    if (B && typeof B.pokemonSpecies === "function") return B.pokemonSpecies(name) || "";
    return "";
  }

  function artistOf(rec) {
    const B = browse();
    if (!rec || typeof rec !== "object") return "";
    const raw = typeof rec.illustrator === "string" ? rec.illustrator : rec.artist;
    if (B && typeof B.cleanPerson === "function") return B.cleanPerson(raw);
    return typeof raw === "string" ? norm(raw).slice(0, 80) : "";
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function artFor(id) {
    const B = browse();
    if (B && typeof B.artFor === "function") return B.artFor(id);
    const Art = lib("art.js", "BinderArt");
    if (Art && typeof Art.artFor === "function") return Art.artFor(id);
    const parts = splitId(id);
    return { image: "", thumb: "", img: "", backup: "", setId: parts.setId, number: parts.number };
  }

  function dayKey(value) {
    const m = String(value || "").match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!m) return 0;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return 0;
    return y * 10000 + mo * 100 + d;
  }

  function latestDay(rec) {
    const rows = rec && Array.isArray(rec.history) ? rec.history : [];
    let best = 0;
    rows.forEach(row => {
      if (!row || typeof row !== "object") return;
      const day = dayKey(row.d);
      if (day > best) best = day;
    });
    return best;
  }

  function asSet(value) {
    if (!value) return new Set();
    if (typeof value.has === "function" && typeof value.forEach === "function" && !Array.isArray(value)) return value;
    const out = new Set();
    const list = Array.isArray(value) ? value : [];
    list.forEach(item => {
      const id = item && typeof item === "object" ? item.id : item;
      if (id) out.add(String(id));
    });
    return out;
  }

  function uniqueCards(cards) {
    const seen = new Set();
    const out = [];
    (Array.isArray(cards) ? cards : []).forEach(card => {
      if (!card || !card.id || seen.has(card.id)) return;
      seen.add(card.id);
      out.push(card);
    });
    return out;
  }

  function recordOf(id, rec, extra) {
    const info = extra && typeof extra === "object" ? extra : {};
    const bag = rec && typeof rec === "object" ? rec : {};
    const name = norm(info.name || bag.name || id);
    const parts = splitId(id);
    const art = artFor(id);
    const price = headlineOf(bag) || positive(info.price);
    const artist = artistOf(bag) || artistOf(info);
    const when = latestDay(bag) || dayKey(info.released) || dayKey(info.when) || 0;
    return {
      id: String(id),
      name: name,
      species: speciesOf(name),
      artist: artist,
      price: price,
      setId: norm(info.setId || bag.setId) || parts.setId,
      number: norm(info.number || bag.number || bag.localId) || parts.number,
      image: (typeof info.image === "string" && info.image) || art.image || "",
      img: (typeof info.img === "string" && info.img) || art.img || "",
      thumb: (typeof info.thumb === "string" && info.thumb) || art.thumb || "",
      backup: art.backup || "",
      when: when,
      source: info.source || "cache"
    };
  }

  function catalogList(cards) {
    if (!cards) return [];
    if (Array.isArray(cards)) {
      return cards.filter(row => row && (row.id || typeof row === "string")).map(row => {
        if (typeof row === "string") return recordOf(row, {}, {});
        const id = norm(row.id);
        return recordOf(id, row, row);
      }).filter(row => row.id);
    }
    if (typeof cards !== "object") return [];
    return Object.keys(cards).map(id => {
      const rec = cards[id];
      if (!rec || typeof rec !== "object" || rec.missing) return null;
      return recordOf(id, rec, rec);
    }).filter(Boolean);
  }

  function addToGroup(map, label, row) {
    const key = keyOf(label);
    if (!key) return;
    let group = map.get(key);
    if (!group) {
      group = { name: norm(label), cards: [] };
      map.set(key, group);
    }
    if (!group.cards.some(card => card.id === row.id)) group.cards.push(row);
  }

  function indexCatalog(cards, extraRows) {
    const list = catalogList(cards);
    const byId = new Map();
    const bySpecies = new Map();
    const byArtist = new Map();
    list.forEach(row => {
      if (!row.id || byId.has(row.id)) return;
      byId.set(row.id, row);
      if (row.species) addToGroup(bySpecies, row.species, row);
      if (row.artist) addToGroup(byArtist, row.artist, row);
    });
    (Array.isArray(extraRows) ? extraRows : []).forEach(extra => {
      if (!extra || !extra.id) return;
      const id = String(extra.id);
      let row = byId.get(id);
      if (!row) {
        // Opened catalog cards join the illustrator shelf only, matching BinderBrowse.noteArtist.
        row = recordOf(id, extra, extra);
        if (!row.id) return;
        byId.set(id, row);
      }
      const artist = artistOf(extra) || row.artist;
      if (artist && keyOf(row.artist) !== keyOf(artist)) {
        row.artist = artist;
      }
      if (row.artist) addToGroup(byArtist, row.artist, row);
    });
    return { list: [...byId.values()], byId: byId, bySpecies: bySpecies, byArtist: byArtist };
  }

  function cardsFor(index, type, name) {
    if (!index || !name) return [];
    const key = keyOf(name);
    if (!key) return [];
    const map = type === "artist" || type === "illustrator" ? index.byArtist : index.bySpecies;
    const group = map && map.get(key);
    return group ? group.cards.slice() : [];
  }

  function statusOf(card, owned, wish) {
    const id = card && card.id ? String(card.id) : "";
    if (!id) return "missing";
    if (owned.has(id)) return "owned";
    if (wish.has(id)) return "wishlisted";
    return "missing";
  }

  function progress(cards, owned, wish) {
    const list = uniqueCards(cards);
    const total = list.length;
    const blank = {
      total: 0, owned: 0, wishOnly: 0, wishlisted: 0, missing: 0,
      missingCards: [], pct: null, complete: false
    };
    if (!total) return blank;
    const have = asSet(owned);
    const saved = asSet(wish);
    let ownedN = 0;
    let wishOnly = 0;
    let wishlisted = 0;
    const missingCards = [];
    list.forEach(card => {
      if (saved.has(card.id)) wishlisted += 1;
      if (have.has(card.id)) {
        ownedN += 1;
        return;
      }
      missingCards.push(card);
      if (saved.has(card.id)) wishOnly += 1;
    });
    const raw = Math.round((ownedN / total) * 100);
    const pct = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : null;
    return {
      total: total,
      owned: ownedN,
      wishOnly: wishOnly,
      wishlisted: wishlisted,
      missing: missingCards.length,
      missingCards: missingCards,
      pct: pct,
      complete: ownedN >= total
    };
  }

  function barSegments(model) {
    if (!model || !(model.total > 0) || model.pct == null || !Number.isFinite(model.pct)) return null;
    const own = (model.owned / model.total) * 100;
    const wish = (model.wishOnly / model.total) * 100;
    if (!Number.isFinite(own) || !Number.isFinite(wish)) return null;
    const owned = Math.max(0, Math.min(100, own));
    const wished = Math.max(0, Math.min(100 - owned, wish));
    return { owned: owned, wish: wished, pct: model.pct };
  }

  function isPriced(row) {
    return !!(row && positive(row.price));
  }

  function sumCents(rows) {
    let cents = 0;
    (Array.isArray(rows) ? rows : []).forEach(row => {
      const price = positive(row && row.price);
      if (price) cents += Math.round(price * 100);
    });
    return cents;
  }

  function valuation(cards, owned, wish) {
    const list = uniqueCards(cards);
    const have = asSet(owned);
    const saved = asSet(wish);
    const priced = list.filter(isPriced);
    const ownedPriced = priced.filter(card => have.has(card.id));
    const missingPriced = priced.filter(card => !have.has(card.id));
    const totalCents = sumCents(priced);
    const ownedCents = sumCents(ownedPriced);
    const remainCents = sumCents(missingPriced);
    const total = totalCents >= 1 ? totalCents / 100 : null;
    const ownedValue = ownedCents >= 1 ? ownedCents / 100 : null;
    const remaining = remainCents >= 1 ? remainCents / 100 : null;
    const unpriced = list.length - priced.length;
    let note = "";
    if (priced.length === 1) note = "1 card priced";
    else if (priced.length) note = priced.length + " cards priced";
    if (unpriced === 1) note += (note ? " · " : "") + "1 unpriced";
    else if (unpriced > 1) note += (note ? " · " : "") + unpriced + " unpriced";
    return {
      priced: priced.length,
      unpriced: unpriced,
      total: total,
      totalLabel: moneyText(total),
      ownedValue: ownedValue,
      ownedLabel: moneyText(ownedValue),
      remaining: remaining,
      remainingLabel: moneyText(remaining),
      note: note,
      wishlisted: list.filter(card => saved.has(card.id)).length
    };
  }

  function normalizeFilter(filter) {
    return FILTERS.indexOf(filter) >= 0 ? filter : "all";
  }

  function normalizeSort(sort) {
    return SORTS.indexOf(sort) >= 0 ? sort : "price-desc";
  }

  function normalizeType(type) {
    if (type === "illustrator" || type === "artist") return "artist";
    return "pokemon";
  }

  function filterCounts(cards, owned, wish) {
    const list = uniqueCards(cards);
    const have = asSet(owned);
    const saved = asSet(wish);
    const counts = { all: list.length, missing: 0, owned: 0, wishlisted: 0 };
    list.forEach(card => {
      if (have.has(card.id)) counts.owned += 1;
      else counts.missing += 1;
      if (saved.has(card.id)) counts.wishlisted += 1;
    });
    return counts;
  }

  function filterCards(cards, filter, owned, wish) {
    const list = uniqueCards(cards);
    const mode = normalizeFilter(filter);
    if (mode === "all") return list;
    const have = asSet(owned);
    const saved = asSet(wish);
    return list.filter(card => {
      if (mode === "owned") return have.has(card.id);
      if (mode === "wishlisted") return saved.has(card.id);
      return !have.has(card.id);
    });
  }

  function byName(a, b) {
    return String(a && a.name || "").localeCompare(String(b && b.name || ""))
      || String(a && a.id || "").localeCompare(String(b && b.id || ""));
  }

  function eraYear(setId) {
    const s = String(setId || "");
    if (/^me/.test(s) || /^30th/.test(s)) return 2025;
    if (/^sv/.test(s)) return 2023;
    if (/^swsh/.test(s) || /^cel/.test(s) || /^pgo/.test(s)) return 2020;
    if (/^sm/.test(s) || /^det/.test(s)) return 2017;
    if (/^xy/.test(s)) return 2014;
    if (/^bw/.test(s) || /^dv/.test(s)) return 2011;
    if (/^(hgss|col)/.test(s)) return 2010;
    if (/^(dp|pl)/.test(s)) return 2007;
    if (/^ex/.test(s)) return 2003;
    if (/^ecard/.test(s)) return 2002;
    if (/^neo/.test(s) || /^gym/.test(s) || /^base/.test(s) || /^si/.test(s)) return 1999;
    return 0;
  }

  function setOrder(setId) {
    const year = eraYear(setId);
    if (!year) return 0;
    const num = parseFloat(String(setId || "").replace(/^[a-z]+/i, "").replace(/[^\d.]/g, "")) || 0;
    return year * 1000 + num;
  }

  function whenOf(card, dates) {
    const setId = card && card.setId;
    if (dates && setId && dates[setId] != null && dates[setId] !== "") {
      const raw = dates[setId];
      const day = dayKey(raw);
      if (day) return day;
    }
    const ordered = setOrder(setId);
    if (ordered) return ordered;
    if (dates && setId && dates[setId] != null && dates[setId] !== "") {
      const raw = dates[setId];
      const n = typeof raw === "number" ? raw : Number(String(raw).replace(/[^\d.]/g, ""));
      if (Number.isFinite(n) && n > 0) return n;
    }
    if (card && card.when) return card.when;
    return 0;
  }

  function sortCards(rows, mode, dates) {
    const list = (Array.isArray(rows) ? rows : []).slice();
    const sort = normalizeSort(mode);
    if (sort === "name") return list.sort(byName);
    if (sort === "newest" || sort === "oldest") {
      const dir = sort === "newest" ? -1 : 1;
      return list.sort((a, b) => {
        const aw = whenOf(a, dates);
        const bw = whenOf(b, dates);
        if (aw !== bw) return (aw - bw) * dir;
        return byName(a, b);
      });
    }
    const dir = sort === "price-asc" ? 1 : -1;
    return list.sort((a, b) => {
      const ap = positive(a && a.price);
      const bp = positive(b && b.price);
      if (!!ap !== !!bp) return ap ? -1 : 1;
      if (ap && bp && ap !== bp) return (ap - bp) * dir;
      return byName(a, b);
    });
  }

  function blankPins() {
    return { v: 1, pins: [] };
  }

  function cleanPin(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = normalizeType(raw.type);
    if (TYPES.indexOf(type) < 0) return null;
    const name = norm(raw.name || raw.key).slice(0, 80);
    const key = keyOf(raw.key || name);
    if (!name || !key) return null;
    const pinnedAt = typeof raw.pinnedAt === "number" && Number.isFinite(raw.pinnedAt) ? raw.pinnedAt : 0;
    return { type: type, key: key, name: name, pinnedAt: pinnedAt };
  }

  function readPins(storage) {
    const blank = blankPins();
    if (!storage || typeof storage.getItem !== "function") return blank;
    try {
      const raw = JSON.parse(storage.getItem(KEY) || "null");
      if (!raw || raw.v !== 1 || typeof raw !== "object") return blank;
      const seen = new Set();
      const pins = [];
      (Array.isArray(raw.pins) ? raw.pins : []).forEach(item => {
        const pin = cleanPin(item);
        if (!pin) return;
        const id = pin.type + ":" + pin.key;
        if (seen.has(id)) return;
        seen.add(id);
        pins.push(pin);
      });
      pins.sort((a, b) => (b.pinnedAt - a.pinnedAt) || a.name.localeCompare(b.name));
      return { v: 1, pins: pins.slice(0, PIN_CAP) };
    } catch (e) {
      return blank;
    }
  }

  function writePins(storage, pins) {
    const cleaned = [];
    const seen = new Set();
    (Array.isArray(pins) ? pins : []).forEach(item => {
      const pin = cleanPin(item);
      if (!pin) return;
      const id = pin.type + ":" + pin.key;
      if (seen.has(id)) return;
      seen.add(id);
      cleaned.push(pin);
    });
    cleaned.sort((a, b) => (b.pinnedAt - a.pinnedAt) || a.name.localeCompare(b.name));
    const payload = { v: 1, pins: cleaned.slice(0, PIN_CAP) };
    if (storage && typeof storage.setItem === "function") {
      try { storage.setItem(KEY, JSON.stringify(payload)); } catch (e) {}
    }
    return payload;
  }

  function isPinned(storage, type, name) {
    const wantType = normalizeType(type);
    const wantKey = keyOf(name);
    if (!wantKey) return false;
    return readPins(storage).pins.some(pin => pin.type === wantType && pin.key === wantKey);
  }

  function togglePin(storage, type, name, now) {
    const pinType = normalizeType(type);
    const display = norm(name).slice(0, 80);
    const key = keyOf(display);
    if (!display || !key) return readPins(storage);
    const current = readPins(storage);
    const stamp = typeof now === "number" && Number.isFinite(now) ? now : Date.now();
    const without = current.pins.filter(pin => !(pin.type === pinType && pin.key === key));
    if (without.length !== current.pins.length) return writePins(storage, without);
    const next = [{ type: pinType, key: key, name: display, pinnedAt: stamp }].concat(without);
    return writePins(storage, next);
  }

  function unpin(storage, type, name) {
    const pinType = normalizeType(type);
    const key = keyOf(name);
    const current = readPins(storage);
    return writePins(storage, current.pins.filter(pin => !(pin.type === pinType && pin.key === key)));
  }

  function wishlistMissing(cards, owned, wish) {
    const list = uniqueCards(cards);
    const have = asSet(owned);
    const saved = asSet(wish);
    const add = [];
    list.forEach(card => {
      if (have.has(card.id) || saved.has(card.id)) return;
      add.push(card);
    });
    return { add: add, count: add.length };
  }

  function applyWishlist(wishList, cardsToAdd) {
    const list = Array.isArray(wishList) ? wishList.slice() : [];
    const have = new Set(list.map(card => card && card.id).filter(Boolean));
    const added = [];
    (Array.isArray(cardsToAdd) ? cardsToAdd : []).forEach(card => {
      if (!card || !card.id || have.has(card.id)) return;
      have.add(card.id);
      list.push(card);
      added.push(card.id);
    });
    return { wish: list, added: added };
  }

  function undoWishlist(wishList, addedIds) {
    const drop = asSet(addedIds);
    const list = Array.isArray(wishList) ? wishList : [];
    return list.filter(card => card && card.id && !drop.has(card.id));
  }

  function chaseTypeFromBrowse(kind) {
    return kind === "illustrator" || kind === "artist" ? "artist" : "pokemon";
  }

  function browseKindFromChase(type) {
    return normalizeType(type) === "artist" ? "illustrator" : "pokemon";
  }

  return {
    KEY: KEY,
    PIN_CAP: PIN_CAP,
    SORTS: SORTS,
    FILTERS: FILTERS,
    positive: positive,
    moneyText: moneyText,
    compactMoney: compactMoney,
    headlineOf: headlineOf,
    speciesOf: speciesOf,
    artistOf: artistOf,
    indexCatalog: indexCatalog,
    cardsFor: cardsFor,
    statusOf: statusOf,
    progress: progress,
    barSegments: barSegments,
    valuation: valuation,
    normalizeFilter: normalizeFilter,
    normalizeSort: normalizeSort,
    normalizeType: normalizeType,
    filterCounts: filterCounts,
    filterCards: filterCards,
    sortCards: sortCards,
    readPins: readPins,
    writePins: writePins,
    isPinned: isPinned,
    togglePin: togglePin,
    unpin: unpin,
    wishlistMissing: wishlistMissing,
    applyWishlist: applyWishlist,
    undoWishlist: undoWishlist,
    chaseTypeFromBrowse: chaseTypeFromBrowse,
    browseKindFromChase: browseKindFromChase
  };
});
