/* Filter sheet extras for the swipe deck.
   Live match count, saved presets (bh.filterpresets.v1), and a zero-match
   state that names the tightest filter. The count uses data already in
   the page: the catalog set size from the sets list the hunt loads, an
   exact tally when those loaded cards already have every field the
   filters need, or a lower bound from cards saved in this browser. A set
   plus another filter, when that tally is not exact, names the set size
   and says the hunt is searching it. It does not call Scrydex and does
   not write bh.filters.v3 except by asking the hunt to apply a preset.
   Loaded as a classic script (window.BinderFilterUx) and as CommonJS. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderFilterUx = api;
  if (typeof document !== "undefined" && document.getElementById && document.getElementById("deck")) api.install();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const PRESET_KEY = "bh.filterpresets.v1";
  const PRESET_MAX = 12;
  const NAME_MAX = 40;
  const ERA_ORDER = ["Mega Evolution", "Scarlet & Violet", "Sword & Shield", "Sun & Moon", "XY", "Black & White", "HeartGold & SoulSilver", "Diamond & Pearl", "EX", "WOTC", "Other"];
  const ERA_GROUPS = [
    { id: "vintage", label: "WotC / Vintage", eras: ["WOTC"] },
    { id: "exds", label: "EX / DS", eras: ["EX", "Diamond & Pearl", "HeartGold & SoulSilver"] },
    { id: "bwxy", label: "BW / XY", eras: ["Black & White", "XY"] },
    { id: "sm", label: "Sun & Moon", eras: ["Sun & Moon"] },
    { id: "swsh", label: "Sword & Shield", eras: ["Sword & Shield"] },
    { id: "svmega", label: "SV / Mega", eras: ["Scarlet & Violet", "Mega Evolution"] }
  ];
  const TIGHT_ORDER = ["graded", "rarities", "price", "type", "artist", "names", "set", "era", "gem"];
  const SEED_LINE = /^([AB])\s+(\S+)\s+#\s+(.*?)\s+·\s+(.*?)\s+·\s+([0-9.]+)\s+(USD|EUR)\s*$/;

  let censusCards = [];
  let censusReady = false;
  let censusFailed = false;
  let censusJob = null;
  let scrydexStamp = 0;
  let installed = false;

  function positive(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    const text = value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
    if (!text || text === "[object Object]") return "";
    return text.slice(0, max);
  }

  function cleanList(value, max) {
    if (!Array.isArray(value)) return [];
    const out = [];
    value.forEach(item => {
      if (typeof item !== "string" || out.length >= 24) return;
      const text = cleanText(item, max);
      if (text && !out.includes(text)) out.push(text);
    });
    return out;
  }

  function sanitizeFilters(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const preset = src.pricePreset === "under10" || src.pricePreset === "mid" || src.pricePreset === "high" ? src.pricePreset : "";
    return {
      set: cleanText(src.set, 40),
      rarities: cleanList(src.rarities, 60),
      era: cleanText(src.era, 40),
      type: cleanText(src.type, 32),
      names: cleanList(src.names, 24),
      artist: cleanText(src.artist, 80),
      min: positive(src.min),
      max: positive(src.max),
      pricePreset: preset,
      graded: src.graded === true,
      gem: src.gem === true
    };
  }

  function cloneFilters(filters) {
    const next = sanitizeFilters(filters);
    next.rarities = next.rarities.slice();
    next.names = next.names.slice();
    return next;
  }

  function clearKey(filters, key) {
    const next = cloneFilters(filters);
    if (key === "graded") next.graded = false;
    else if (key === "rarities") next.rarities = [];
    else if (key === "price") { next.pricePreset = ""; next.min = null; next.max = null; }
    else if (key === "type") next.type = "";
    else if (key === "artist") next.artist = "";
    else if (key === "names") next.names = [];
    else if (key === "set") next.set = "";
    else if (key === "era") next.era = "";
    else if (key === "gem") next.gem = false;
    return next;
  }

  function sameFilters(a, b) {
    return JSON.stringify(sanitizeFilters(a)) === JSON.stringify(sanitizeFilters(b));
  }

  function eraOf(id) {
    const s = String(id || "");
    if (/^me/.test(s)) return "Mega Evolution";
    if (/^sv/.test(s)) return "Scarlet & Violet";
    if (/^swsh/.test(s)) return "Sword & Shield";
    if (/^sm/.test(s)) return "Sun & Moon";
    if (/^xy/.test(s)) return "XY";
    if (/^bw/.test(s)) return "Black & White";
    if (/^(hgss|col)/.test(s)) return "HeartGold & SoulSilver";
    if (/^(dp|pl)/.test(s)) return "Diamond & Pearl";
    if (/^ex/.test(s)) return "EX";
    if (/^(base|gym|neo|ecard|pop|np|si)/.test(s)) return "WOTC";
    return "Other";
  }

  function defaultEraMatches(setId, era) {
    if (!era) return true;
    const group = ERA_GROUPS.find(item => item.id === era);
    const got = eraOf(setId);
    if (group) return group.eras.includes(got);
    return got === era;
  }

  function defaultSpeciesHit(cardName, species) {
    const n = String(cardName || "").toLowerCase();
    const s = String(species || "").toLowerCase().trim();
    if (!s) return false;
    if (n === s) return true;
    const edges = [" ", "-"];
    for (let i = 0; i < edges.length; i++) {
      if (n.startsWith(s + edges[i]) || n.endsWith(edges[i] + s)) return true;
      for (let j = 0; j < edges.length; j++) {
        if (n.includes(edges[i] + s + edges[j])) return true;
      }
    }
    return false;
  }

  function blankCard() {
    return { id: "", name: "", setId: "", rarity: null, types: null, price: null, artist: null, graded: null, gemReady: false };
  }

  function parseSeed(text, eurUsd) {
    const rate = typeof eurUsd === "number" && Number.isFinite(eurUsd) && eurUsd > 0 ? eurUsd : 0;
    const cards = [];
    String(text || "").split(/\n/).forEach(line => {
      const raw = line.trim();
      if (!raw || raw.charAt(0) === "#") return;
      const match = SEED_LINE.exec(raw);
      if (!match) return;
      const id = match[2];
      const cut = id.lastIndexOf("-");
      if (cut <= 0) return;
      const amount = Number(match[5]);
      let price = null;
      if (Number.isFinite(amount) && amount > 0) {
        if (match[6] === "USD") price = amount;
        else if (rate) price = Math.round(amount * rate * 100) / 100;
      }
      const card = blankCard();
      card.id = id;
      card.name = cleanText(match[3], 80);
      card.setId = id.slice(0, cut);
      card.rarity = cleanText(match[4], 60) || null;
      card.price = price;
      cards.push(card);
    });
    return cards;
  }

  function mergePoolCard(card, row) {
    if (!row || typeof row !== "object") return card;
    if (typeof row.name === "string" && row.name.trim()) card.name = cleanText(row.name, 80);
    if (typeof row.setId === "string" && row.setId.trim()) card.setId = cleanText(row.setId, 40);
    if (typeof row.rarity === "string" && row.rarity.trim()) card.rarity = cleanText(row.rarity, 60);
    if (Array.isArray(row.types) && row.types.some(type => typeof type === "string" && type.trim())) {
      card.types = row.types.filter(type => typeof type === "string" && type.trim()).map(type => type.trim());
    }
    const price = positive(row.price);
    if (price != null) card.price = price;
    if (typeof row.artist === "string" && row.artist.trim()) card.artist = cleanText(row.artist, 80);
    return card;
  }

  function buildCensus(seedText, pool, eurUsd) {
    const byId = new Map();
    parseSeed(seedText, eurUsd).forEach(card => { if (card.id) byId.set(card.id, card); });
    (Array.isArray(pool) ? pool : []).forEach(row => {
      if (!row || typeof row.id !== "string" || !row.id) return;
      const card = byId.get(row.id) || blankCard();
      card.id = row.id;
      if (!card.setId) {
        const cut = row.id.lastIndexOf("-");
        card.setId = cut > 0 ? row.id.slice(0, cut) : "";
      }
      mergePoolCard(card, row);
      byId.set(row.id, card);
    });
    return [...byId.values()];
  }

  function latestHistoryPrice(rec) {
    const rows = rec && Array.isArray(rec.history) ? rec.history : [];
    const latest = new Map();
    rows.forEach(row => {
      if (!row || typeof row !== "object") return;
      const price = positive(row.m);
      const day = String(row.d || "").match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
      if (!price || !day) return;
      const key = Number(day[1]) * 10000 + Number(day[2]) * 100 + Number(day[3]);
      const variant = String(row.v || "");
      const prev = latest.get(variant);
      if (!prev || key >= prev.day) latest.set(variant, { day: key, price: price });
    });
    let best = null;
    latest.forEach(item => { if (best == null || item.price < best) best = item.price; });
    return best;
  }

  function absorbRecords(cards, records) {
    const bag = records && typeof records === "object" ? records : {};
    const byId = new Map();
    (cards || []).forEach(card => { if (card && card.id) byId.set(card.id, card); });
    Object.keys(bag).forEach(id => {
      const rec = bag[id];
      if (!id || !rec || typeof rec !== "object" || rec.missing) return;
      let card = byId.get(id);
      if (!card) {
        card = blankCard();
        card.id = id;
        const cut = id.lastIndexOf("-");
        card.setId = cut > 0 ? id.slice(0, cut) : "";
        byId.set(id, card);
      }
      const name = cleanText(rec.name, 80);
      if (name) card.name = name;
      const artist = cleanText(typeof rec.illustrator === "string" ? rec.illustrator : rec.artist, 80);
      if (artist) card.artist = artist;
      else if (card.artist == null && (typeof rec.illustrator === "string" || typeof rec.artist === "string")) card.artist = "";
      if (Array.isArray(rec.graded)) card.graded = rec.graded.length > 0;
      const price = latestHistoryPrice(rec);
      if (price != null && card.price == null) card.price = price;
    });
    return [...byId.values()];
  }

  function priceState(card, filters) {
    const n = positive(card && card.price);
    if (filters.pricePreset === "under10") return n != null && n < 10 ? "pass" : "fail";
    if (filters.pricePreset === "mid") return n != null && n >= 10 && n <= 50 ? "pass" : "fail";
    if (filters.pricePreset === "high") return n != null && n >= 50 ? "pass" : "fail";
    if (filters.min != null && (n == null || n < filters.min)) return "fail";
    if (filters.max != null && (n == null || n > filters.max)) return "fail";
    return "pass";
  }

  function fold(state, closed) {
    if (state === "unchecked" && closed) return "fail";
    return state;
  }

  function judgeCard(card, filters, ctx) {
    const context = ctx || {};
    const closed = !!context.closed;
    const spec = filters || sanitizeFilters(null);
    if (!card || !card.id) return "fail";
    if (typeof context.digital === "function" && context.digital(card)) return "fail";
    if (typeof context.themeOk === "function" && !context.themeOk(card)) return "fail";
    const states = [];
    states.push(spec.set && card.setId !== spec.set ? "fail" : "pass");
    if ((spec.names || []).length) {
      const hit = context.speciesHit || defaultSpeciesHit;
      states.push(spec.names.some(name => hit(card.name, name)) ? "pass" : "fail");
    }
    if (spec.type) {
      const gemLike = !!spec.gem || !!card.gemReady || !!context.gemPool;
      const types = Array.isArray(card.types) ? card.types.filter(type => typeof type === "string" && type) : null;
      if (gemLike) states.push(!types || !types.length || types.indexOf(spec.type) !== -1 ? "pass" : "fail");
      else if (!types || !types.length) states.push("unchecked");
      else states.push(types.indexOf(spec.type) !== -1 ? "pass" : "fail");
    }
    if (spec.artist) {
      if (card.artist == null) states.push("unchecked");
      else {
        const allowed = context.artistAllowed
          ? context.artistAllowed(card.artist, spec.artist)
          : card.artist.toLowerCase() === spec.artist.toLowerCase();
        states.push(allowed ? "pass" : "fail");
      }
    }
    if (spec.era) {
      const eraMatches = context.eraMatches || defaultEraMatches;
      states.push(eraMatches(card.setId, spec.era) ? "pass" : "fail");
    }
    if ((spec.rarities || []).length) {
      if (card.rarity == null || card.rarity === "") states.push("unchecked");
      else states.push(spec.rarities.indexOf(card.rarity) !== -1 ? "pass" : "fail");
    }
    states.push(priceState(card, spec));
    if (spec.graded) {
      if (card.graded == null) states.push("unchecked");
      else states.push(card.graded ? "pass" : "fail");
    }
    if (spec.gem && !card.gemReady && !context.gemPool) states.push("fail");
    if (states.some(state => fold(state, closed) === "fail")) return "fail";
    if (states.some(state => fold(state, closed) === "unchecked")) return "unchecked";
    return "pass";
  }

  function countCards(cards, filters, ctx) {
    const list = Array.isArray(cards) ? cards : [];
    let passes = 0;
    let unchecked = 0;
    list.forEach(card => {
      const state = judgeCard(card, filters, ctx);
      if (state === "pass") passes += 1;
      else if (state === "unchecked") unchecked += 1;
    });
    return { passes: passes, unchecked: unchecked, total: list.length };
  }

  function matchLabel(passes) {
    const n = typeof passes === "number" && Number.isFinite(passes) && passes > 0 ? Math.floor(passes) : 0;
    if (n === 1) return "1 card matches";
    let text = String(n);
    try { text = new Intl.NumberFormat("en-US").format(n); } catch (e) {}
    return text + " cards match";
  }

  const NONE_YET = "None in saved cards yet. The hunt will search the full catalog.";

  function grouped(n) {
    const value = Math.max(0, Math.floor(n));
    try { return new Intl.NumberFormat("en-US").format(value); } catch (e) { return String(value); }
  }

  function lowerLabel(passes) {
    const n = Math.floor(passes);
    const word = n === 1 ? "match" : "matches";
    return "At least " + grouped(n) + " " + word + " so far, more turn up as you hunt";
  }

  function blocksSetTotal(spec) {
    return !!(spec.type || spec.artist || (spec.names && spec.names.length) || (spec.rarities && spec.rarities.length) || spec.graded || spec.gem || spec.pricePreset || spec.min != null || spec.max != null);
  }

  function priceActive(spec) {
    return !!(spec.pricePreset || spec.min != null || spec.max != null);
  }

  function knownRarity(value) {
    const text = typeof value === "string" ? cleanText(value, 60) : "";
    if (!text || text === "—" || text === "-" || text.toLowerCase() === "unknown") return "";
    return text;
  }

  /* A missing price, type, or rarity is not a decided miss. The hunt can
     still learn it while dealing. */
  function canDecide(card, spec) {
    if (!card || !card.id) return false;
    if (spec.type) {
      const types = Array.isArray(card.types) ? card.types.filter(type => typeof type === "string" && type.trim()) : [];
      if (!types.length) return false;
    }
    if (spec.artist && typeof card.artist !== "string") return false;
    if ((spec.rarities || []).length && !knownRarity(card.rarity)) return false;
    if (spec.graded && typeof card.graded !== "boolean") return false;
    if (priceActive(spec) && positive(card.price) == null) return false;
    if ((spec.names || []).length && !cleanText(card.name, 80)) return false;
    return true;
  }

  /* Null when the list is not a complete, decided set. Otherwise the
     exact number of cards that pass. */
  function comboExact(filters, cards, ctx) {
    const spec = sanitizeFilters(filters);
    if (!spec.set || !blocksSetTotal(spec)) return null;
    const list = Array.isArray(cards) ? cards : [];
    if (!list.length) return null;
    for (let i = 0; i < list.length; i++) {
      if (!canDecide(list[i], spec)) return null;
    }
    const counted = countCards(list, spec, ctx || { closed: true });
    if (counted.unchecked) return null;
    return counted.passes;
  }

  function setSizeOf(facts) {
    const size = facts && facts.setSize;
    if (typeof size === "number" && Number.isFinite(size) && size > 0) return Math.floor(size);
    return 0;
  }

  function searchingLabel(size, name, id) {
    const n = Math.max(0, Math.floor(size));
    const count = grouped(n);
    const noun = n === 1 ? "card" : "cards";
    const title = cleanText(name, 80);
    const idText = cleanText(id, 40);
    if (title && title !== idText) return "Searching " + count + " " + title + " " + noun + " for matches.";
    return "Searching " + count + " " + noun + " in this set for matches.";
  }

  /* Exact when the number cannot be smaller than the hunt's deal.
     A set plus any other filter keeps that set's size: exact when the
     loaded cards already decide it, otherwise a search line. That line
     never quotes the saved subset. Without a set, a local zero stays
     "none saved yet" and is never phrased as "no cards". */
  function presentCount(filters, info) {
    const spec = sanitizeFilters(filters);
    const facts = info || {};
    if (facts.pending) return { counting: true, exact: false, text: "" };
    if (spec.gem && typeof facts.gemCount === "number" && Number.isFinite(facts.gemCount)) {
      return { counting: false, exact: true, text: matchLabel(facts.gemCount) };
    }
    if (spec.set && !blocksSetTotal(spec)) {
      if (facts.eraOk === false || facts.exactEmpty) return { counting: false, exact: true, text: matchLabel(0) };
      const size = setSizeOf(facts);
      if (size > 0) return { counting: false, exact: true, text: matchLabel(Math.max(size, Math.floor(facts.passes || 0))) };
    }
    if (spec.set && blocksSetTotal(spec)) {
      if (facts.eraOk === false || facts.exactEmpty) return { counting: false, exact: true, text: matchLabel(0) };
      if (typeof facts.exactCount === "number" && Number.isFinite(facts.exactCount) && facts.exactCount >= 0) {
        return { counting: false, exact: true, text: matchLabel(Math.floor(facts.exactCount)) };
      }
      const size = setSizeOf(facts);
      if (size > 0) return { counting: false, exact: false, text: searchingLabel(size, facts.setName, spec.set) };
      if (facts.failed) return { counting: false, exact: false, text: "The saved list didn't load." };
      return { counting: false, exact: false, text: "Searching this set for matches." };
    }
    if (facts.failed) return { counting: false, exact: false, text: "The saved list didn't load." };
    const passes = typeof facts.passes === "number" && Number.isFinite(facts.passes) && facts.passes > 0 ? Math.floor(facts.passes) : 0;
    if (!passes) return { counting: false, exact: false, text: NONE_YET };
    return { counting: false, exact: false, text: lowerLabel(passes) };
  }

  function mostRestrictive(cards, filters, facts, ctx) {
    const spec = sanitizeFilters(filters);
    const base = countCards(cards, spec, ctx).passes;
    const list = Array.isArray(facts) ? facts : [];
    let best = null;
    list.forEach(fact => {
      if (!fact || !fact.key || fact.locked) return;
      const loosened = clearKey(spec, fact.key);
      const restored = countCards(cards, loosened, ctx).passes - base;
      const soloSpec = clearKey(sanitizeFilters(null), fact.key);
      if (fact.key === "set") soloSpec.set = spec.set;
      else if (fact.key === "names") soloSpec.names = spec.names.slice();
      else if (fact.key === "artist") soloSpec.artist = spec.artist;
      else if (fact.key === "type") soloSpec.type = spec.type;
      else if (fact.key === "rarities") soloSpec.rarities = spec.rarities.slice();
      else if (fact.key === "era") soloSpec.era = spec.era;
      else if (fact.key === "price") { soloSpec.pricePreset = spec.pricePreset; soloSpec.min = spec.min; soloSpec.max = spec.max; }
      else if (fact.key === "graded") soloSpec.graded = spec.graded;
      else if (fact.key === "gem") soloSpec.gem = spec.gem;
      const solo = countCards(cards, soloSpec, ctx).passes;
      const rank = TIGHT_ORDER.indexOf(fact.key);
      const row = {
        key: fact.key,
        label: fact.label || fact.key,
        restored: restored,
        solo: solo,
        rank: rank < 0 ? 99 : rank
      };
      if (!best || row.restored > best.restored || (row.restored === best.restored && row.solo < best.solo) || (row.restored === best.restored && row.solo === best.solo && row.rank < best.rank)) best = row;
    });
    return best;
  }

  function emptyCopy(tight) {
    const label = tight && tight.label ? String(tight.label) : "";
    return {
      headline: "Nothing fits these filters.",
      detail: label
        ? label + " is the tightest filter. Loosen it and cards come back."
        : "Loosen a filter and cards come back.",
      loosenKey: tight && tight.key ? tight.key : "",
      loosenLabel: label ? "Loosen " + label : ""
    };
  }

  function normalizeStore(raw) {
    const presets = [];
    const list = raw && typeof raw === "object"
      ? (Array.isArray(raw) ? raw : (Array.isArray(raw.presets) ? raw.presets : []))
      : [];
    list.forEach(item => {
      if (!item || typeof item !== "object") return;
      const name = cleanText(item.name, NAME_MAX);
      const id = cleanText(item.id, 40);
      if (!name || !id) return;
      if (presets.some(preset => preset.id === id || preset.name.toLowerCase() === name.toLowerCase())) return;
      presets.push({ id: id, name: name, filters: sanitizeFilters(item.filters) });
    });
    return { v: 1, presets: presets.slice(0, PRESET_MAX) };
  }

  function readPresets(storage) {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return { v: 1, presets: [] };
    try {
      const raw = JSON.parse(store.getItem(PRESET_KEY) || "null");
      return normalizeStore(raw);
    } catch (e) {
      return { v: 1, presets: [] };
    }
  }

  function writePresets(storage, presets) {
    storage.setItem(PRESET_KEY, JSON.stringify({ v: 1, presets: presets.slice(0, PRESET_MAX) }));
  }

  function makeId() {
    return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function savePreset(storage, name, filters) {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return { ok: false, reason: "storage" };
    const clean = cleanText(name, NAME_MAX);
    if (!clean) return { ok: false, reason: "name" };
    const book = readPresets(store);
    const snap = sanitizeFilters(filters);
    const existing = book.presets.find(preset => preset.name.toLowerCase() === clean.toLowerCase());
    try {
      if (existing) {
        existing.filters = snap;
        writePresets(store, book.presets);
        return { ok: true, updated: true, preset: existing };
      }
      if (book.presets.length >= PRESET_MAX) return { ok: false, reason: "limit" };
      const preset = { id: makeId(), name: clean, filters: snap };
      book.presets.unshift(preset);
      writePresets(store, book.presets);
      return { ok: true, updated: false, preset: preset };
    } catch (e) {
      return { ok: false, reason: "storage" };
    }
  }

  function deletePreset(storage, id) {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return { ok: false, reason: "storage" };
    const book = readPresets(store);
    const next = book.presets.filter(preset => preset.id !== id);
    if (next.length === book.presets.length) return { ok: false, reason: "missing" };
    try {
      writePresets(store, next);
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: "storage" };
    }
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function liveFilters() {
    if (typeof filters === "undefined" || !filters) return sanitizeFilters(null);
    return cloneFilters(filters);
  }

  function contextFor(closed, gemPool) {
    return {
      closed: !!closed,
      gemPool: !!gemPool,
      digital: typeof isDigital === "function" ? isDigital : null,
      speciesHit: typeof speciesHit === "function" ? speciesHit : defaultSpeciesHit,
      eraMatches: typeof eraMatches === "function" ? eraMatches : defaultEraMatches,
      artistAllowed: typeof BinderBrowse !== "undefined" && BinderBrowse && typeof BinderBrowse.artistAllowed === "function"
        ? BinderBrowse.artistAllowed
        : null,
      themeOk: typeof discoveryBinder === "function" && typeof matchesTheme === "function" && typeof themeOf === "function"
        ? card => {
          const binder = discoveryBinder();
          if (!binder) return true;
          try { return matchesTheme(card, themeOf(binder)); } catch (e) { return true; }
        }
        : null
    };
  }

  function gemPoolCards() {
    if (typeof gemCatalog === "undefined" || !Array.isArray(gemCatalog)) return null;
    let heat = {};
    let limit = 3;
    try {
      if (typeof BinderGems !== "undefined" && BinderGems && typeof BinderGems.saveHeat === "function") {
        heat = BinderGems.saveHeat(typeof logState !== "undefined" && logState ? logState.events : []) || {};
        if (typeof BinderGems.GEM_HEAT === "number") limit = BinderGems.GEM_HEAT;
      }
    } catch (e) { heat = {}; }
    return gemCatalog.filter(card => card && card.id && (heat[card.id] || 0) < limit).map(card => {
      const price = typeof usdOf === "function" ? positive(usdOf(card)) : positive(card.price);
      return {
        id: card.id,
        name: card.name || "",
        setId: card.setId || "",
        rarity: card.rarity || null,
        types: Array.isArray(card.types) ? card.types : null,
        price: price,
        artist: card.artist || null,
        graded: null,
        gemReady: true
      };
    });
  }

  function artistPoolCards() {
    if (typeof BinderBrowse === "undefined" || !BinderBrowse || typeof browseIndex === "undefined" || !browseIndex) return null;
    if (typeof browseReady !== "undefined" && !browseReady) return null;
    const spec = liveFilters();
    if (!spec.artist) return null;
    const rows = BinderBrowse.cardsForArtist(browseIndex, spec.artist) || [];
    return rows.map(row => ({
      id: row.id,
      name: row.name || "",
      setId: row.setId || "",
      rarity: null,
      types: null,
      price: positive(row.price),
      artist: row.artist || spec.artist,
      graded: null,
      gemReady: false
    }));
  }

  function eraAllows(setId, era) {
    if (!era) return true;
    if (typeof eraMatches === "function") return !!eraMatches(setId, era);
    return defaultEraMatches(setId, era);
  }

  function catalogSetSize(setId) {
    if (!setId || typeof meta === "undefined" || !meta || !Array.isArray(meta.sets)) return 0;
    const set = meta.sets.find(item => item && item.id === setId);
    if (!set) return 0;
    if (typeof setTotal === "function") {
      const n = setTotal(set);
      return typeof n === "number" && n > 0 ? n : 0;
    }
    const count = set.cardCount;
    if (!count || typeof count !== "object") return 0;
    const total = Number(count.total);
    const official = Number(count.official);
    if (Number.isFinite(total) && total > 0) return Math.round(total);
    if (Number.isFinite(official) && official > 0) return Math.round(official);
    return 0;
  }

  /* Cards pullSet would queue, once that set list is already in memory.
     Null means the hunt has not cached the list. Reading it adds no request. */
  function walkedSetCount(setId) {
    if (!setId || typeof setLists === "undefined" || !setLists || typeof setLists.has !== "function" || !setLists.has(setId)) return null;
    const bag = setLists.get(setId) || {};
    const cards = Array.isArray(bag.cards) ? bag.cards : [];
    let n = 0;
    cards.forEach(card => {
      if (!card || !card.id || !card.image) return;
      const setKey = String(card.id).split("-")[0];
      if (typeof isPocketId === "function" && isPocketId(setKey)) return;
      if (typeof isDigital === "function" && isDigital(card)) return;
      n += 1;
    });
    return n;
  }

  function setImageless(setId) {
    return !!(setId && typeof imageless !== "undefined" && imageless && typeof imageless.has === "function" && imageless.has(setId));
  }

  function honestSetFacts(spec) {
    if (!spec.set || spec.gem || blocksSetTotal(spec) || setImageless(spec.set)) return null;
    if (!eraAllows(spec.set, spec.era)) return { eraOk: false, setSize: 0, passes: 0 };
    const walked = walkedSetCount(spec.set);
    const size = Math.max(catalogSetSize(spec.set), walked == null ? 0 : walked);
    if (size > 0) return { eraOk: true, setSize: size, passes: 0 };
    if (walked === 0) return { eraOk: true, setSize: 0, exactEmpty: true, passes: 0 };
    if (typeof meta === "undefined" || !meta || !meta.ready) return { pending: true };
    return null;
  }

  function gemDealCount() {
    if (typeof gemsForHunt !== "function") return null;
    try {
      const list = gemsForHunt();
      return Array.isArray(list) ? list.length : null;
    } catch (e) {
      return null;
    }
  }

  function currentPool() {
    const spec = liveFilters();
    if (spec.gem) {
      const gems = gemPoolCards();
      if (!gems) return { cards: [], ready: false, closed: false, failed: false };
      return { cards: gems, ready: true, closed: true, failed: false, gemPool: true };
    }
    if (spec.artist && !spec.names.length) {
      const rows = artistPoolCards();
      if (!rows) return { cards: censusCards, ready: censusReady, closed: false, failed: censusFailed };
      return { cards: rows, ready: true, closed: true, failed: false };
    }
    return { cards: censusCards, ready: censusReady, closed: false, failed: censusFailed };
  }

  function currentFacts() {
    const facts = typeof filterFacts === "function" ? filterFacts().slice() : [];
    const spec = liveFilters();
    if (spec.gem && !facts.some(fact => fact && fact.key === "gem")) facts.push({ key: "gem", label: "Gemfinder", locked: false });
    return facts;
  }

  function reportNow() {
    const pool = currentPool();
    const spec = liveFilters();
    const ctx = contextFor(pool.closed, pool.gemPool || spec.gem);
    const count = pool.ready ? countCards(pool.cards, spec, ctx) : { passes: 0, unchecked: 0, total: 0 };
    return {
      ready: pool.ready,
      failed: pool.failed,
      closed: pool.closed,
      passes: count.passes,
      unchecked: count.unchecked,
      total: count.total,
      cards: pool.cards,
      ctx: ctx,
      filters: spec
    };
  }

  function setDisplayName(setId) {
    let name = "";
    if (typeof setName === "function") {
      try { name = setName(setId) || ""; } catch (e) { name = ""; }
    }
    if ((!name || name === setId) && typeof meta !== "undefined" && meta && Array.isArray(meta.sets)) {
      const set = meta.sets.find(item => item && item.id === setId);
      if (set && set.name) name = set.name;
    }
    name = cleanText(name, 80);
    if (!name || name === setId) return "";
    return name;
  }

  function overlayCard(card, extra, opts) {
    if (!extra || typeof extra !== "object") return card;
    const allowPrice = !opts || opts.price !== false;
    const name = cleanText(extra.name, 80);
    if (name) card.name = name;
    const rarity = knownRarity(extra.rarity);
    if (rarity) card.rarity = rarity;
    if (Array.isArray(extra.types) && extra.types.some(type => typeof type === "string" && type.trim())) {
      card.types = extra.types.filter(type => typeof type === "string" && type.trim()).map(type => type.trim());
    }
    if (allowPrice) {
      let price = null;
      if (typeof usdOf === "function") {
        try { price = positive(usdOf(extra)); } catch (e) { price = null; }
      }
      if (price == null) price = positive(extra.price);
      if (price != null) card.price = price;
    }
    if (typeof extra.artist === "string") card.artist = cleanText(extra.artist, 80);
    if (typeof extra.graded === "boolean") card.graded = extra.graded;
    return card;
  }

  function applySavedGrade(card) {
    if (!card || typeof scrydex === "undefined" || !scrydex || !scrydex.ready || !scrydex.cards) return;
    const rec = scrydex.cards[card.id];
    if (!rec || typeof rec !== "object" || rec.missing || !Array.isArray(rec.graded)) card.graded = false;
    else card.graded = rec.graded.length > 0;
  }

  /* The set list the hunt has already cached, with prices and traits from
     cards this page has already read. Null when that list is not in memory.
     Reading it does not fetch. */
  function loadedSetCards(setId) {
    if (!setId || typeof setLists === "undefined" || !setLists || typeof setLists.has !== "function" || !setLists.has(setId)) return null;
    const bag = setLists.get(setId) || {};
    const raw = Array.isArray(bag.cards) ? bag.cards : [];
    const censusById = new Map();
    (censusCards || []).forEach(card => { if (card && card.id) censusById.set(card.id, card); });
    const out = [];
    raw.forEach(row => {
      if (!row || !row.id || !row.image) return;
      const setKey = String(row.id).split("-")[0];
      if (typeof isPocketId === "function" && isPocketId(setKey)) return;
      if (typeof isDigital === "function" && isDigital(row)) return;
      const card = blankCard();
      card.id = row.id;
      card.setId = setId;
      overlayCard(card, row, { price: false });
      // Saved seed prices are a subset. The hunt prices a card when it deals
      // it, so only a card already hydrated on this page can decide a price.
      overlayCard(card, censusById.get(row.id), { price: false });
      if (typeof cardCache !== "undefined" && cardCache && typeof cardCache.get === "function" && cardCache.has(row.id)) {
        overlayCard(card, cardCache.get(row.id));
      }
      applySavedGrade(card);
      out.push(card);
    });
    return out.length ? out : null;
  }

  /* Illustrator hunts deal only the priced shelf already in memory. */
  function exactArtistCombo(spec) {
    if (!spec.artist || (spec.names || []).length || spec.type || (spec.rarities || []).length || spec.graded) return null;
    if (typeof browseReady !== "undefined" && !browseReady) return null;
    const rows = artistPoolCards();
    if (!rows) return null;
    if (!rows.length) return 0;
    return comboExact(spec, rows, contextFor(true, false));
  }

  function exactComboCount(spec) {
    if (!eraAllows(spec.set, spec.era)) return 0;
    const artistCount = exactArtistCombo(spec);
    if (artistCount != null) return artistCount;
    if (spec.artist && !(spec.names || []).length) return null;
    const walked = walkedSetCount(spec.set);
    const cards = loadedSetCards(spec.set);
    if (!cards || walked == null || cards.length !== walked) return null;
    return comboExact(spec, cards, contextFor(true, false));
  }

  function comboPending(spec) {
    if (!spec.set || spec.gem || !blocksSetTotal(spec)) return false;
    if (walkedSetCount(spec.set) != null) return false;
    if (catalogSetSize(spec.set) > 0) return false;
    if (setImageless(spec.set)) return false;
    return typeof meta === "undefined" || !meta || !meta.ready;
  }

  function comboSheetFacts(spec) {
    const walked = walkedSetCount(spec.set);
    const size = Math.max(catalogSetSize(spec.set), walked == null ? 0 : walked);
    const name = setDisplayName(spec.set);
    if (!(size > 0) && walked == null && !setImageless(spec.set) && (typeof meta === "undefined" || !meta || !meta.ready)) {
      return { pending: true };
    }
    if (!eraAllows(spec.set, spec.era)) return { eraOk: false, setSize: 0, setName: name, passes: 0 };
    if (setImageless(spec.set) || walked === 0) return { exactEmpty: true, setSize: 0, setName: name, eraOk: true };
    const exactCount = exactComboCount(spec);
    if (exactCount != null) return { exactCount: exactCount, setSize: size, setName: name, eraOk: true };
    if (size > 0) return { setSize: size, setName: name, eraOk: true, passes: 0 };
    return { setName: name, eraOk: true, passes: 0 };
  }

  /* Sheet copy. Unknown types stay unchecked (closed is false) so a missing
     local type is not treated as a miss. Gemfinder uses the hunt's own pocket.
     A set plus another filter uses the set size, not the saved subset. */
  function sheetFacts() {
    const spec = liveFilters();
    if (spec.gem) {
      if (typeof gemCatalog === "undefined" || !Array.isArray(gemCatalog)) return { pending: true };
      let gemCount = gemDealCount();
      if (gemCount == null) {
        const cards = gemPoolCards() || [];
        gemCount = countCards(cards, spec, contextFor(true, true)).passes;
      }
      return { gemCount: gemCount };
    }
    if (spec.set && blocksSetTotal(spec)) return comboSheetFacts(spec);
    const honest = honestSetFacts(spec);
    if (honest) return honest;
    if (!censusReady) return { pending: true };
    const pool = currentPool();
    if (!pool.ready) return pool.failed ? { failed: true, passes: 0 } : { pending: true };
    const open = countCards(pool.cards, spec, contextFor(false, false));
    return { passes: open.passes, unchecked: open.unchecked, failed: !!pool.failed && open.passes === 0 };
  }

  function tightNow(report) {
    const facts = currentFacts();
    if (report && report.ready && report.cards && report.cards.length) {
      const measured = mostRestrictive(report.cards, report.filters, facts, report.ctx);
      if (measured) return measured;
    }
    if (typeof widenTarget === "function") {
      const drop = widenTarget();
      if (drop) return { key: drop.key, label: drop.label };
    }
    const fact = facts.find(item => item && !item.locked);
    return fact ? { key: fact.key, label: fact.label } : null;
  }

  let settleGen = 0;
  let settleTimer = 0;

  function ensureMatchNode() {
    if (document.getElementById("filterMatch")) return;
    const live = document.getElementById("filterLive");
    const sheet = document.getElementById("filterSheet");
    const card = sheet && sheet.querySelector(".sheet-card");
    if (!card) return;
    const wrap = document.createElement("div");
    wrap.className = "filter-match-wrap";
    wrap.innerHTML = `<p id="filterMatchBusy" class="filter-match-busy" hidden>Counting…</p><p id="filterMatch" class="filter-match" aria-live="polite" aria-atomic="true" hidden><b id="filterMatchText"></b><small id="filterMatchNote"></small></p>`;
    if (live && live.parentNode === card) live.insertAdjacentElement("afterend", wrap);
    else {
      const body = document.getElementById("filterBody");
      if (body) card.insertBefore(wrap, body);
      else card.appendChild(wrap);
    }
  }

  function showCounting() {
    ensureMatchNode();
    const busy = document.getElementById("filterMatchBusy");
    const live = document.getElementById("filterMatch");
    if (busy) busy.hidden = false;
    if (live) live.hidden = true;
  }

  function commitCount() {
    ensureMatchNode();
    const copy = presentCount(liveFilters(), sheetFacts());
    const live = document.getElementById("filterMatch");
    const text = document.getElementById("filterMatchText");
    const note = document.getElementById("filterMatchNote");
    const busy = document.getElementById("filterMatchBusy");
    if (!live || !text) return;
    if (copy.counting) {
      showCounting();
      return;
    }
    const noteText = "";
    const visible = !live.hidden && (!busy || busy.hidden);
    if (visible && text.textContent === copy.text && (!note || note.textContent === noteText)) return;
    if (note) note.textContent = noteText;
    if (busy) busy.hidden = true;
    live.hidden = false;
    if (live.getAttribute("aria-live") !== "polite") live.setAttribute("aria-live", "polite");
    if (text.textContent !== copy.text) text.textContent = copy.text;
  }

  function finishSettled(gen, tries) {
    if (gen !== settleGen) return;
    const spec = liveFilters();
    if (!spec.gem || tries <= 0) {
      commitCount();
      return;
    }
    const seen = gemDealCount();
    settleTimer = setTimeout(() => {
      if (gen !== settleGen) return;
      if (gemDealCount() !== seen) finishSettled(gen, tries - 1);
      else commitCount();
    }, 80);
  }

  function refreshCount() {
    const gen = ++settleGen;
    clearTimeout(settleTimer);
    const spec = liveFilters();
    if (spec.set && blocksSetTotal(spec) && !spec.gem && !comboPending(spec)) {
      commitCount();
      return;
    }
    const pending = [];
    const honest = honestSetFacts(spec);
    const gemWait = !!(spec.gem && (typeof gemCatalog === "undefined" || !Array.isArray(gemCatalog)) && typeof loadGemCatalog === "function");
    const setWait = !!(honest && honest.pending) || comboPending(spec);
    const haveExact = !!(honest && !honest.pending);
    const censusWait = !spec.gem && !haveExact && !setWait && !censusReady;
    if (gemWait || setWait || censusWait) showCounting();
    if (gemWait) pending.push(loadGemCatalog().catch(() => {}));
    if (setWait && typeof metaPromise !== "undefined" && metaPromise) pending.push(Promise.resolve(metaPromise).catch(() => {}));
    if (censusWait) pending.push(ensureCensus());
    Promise.all(pending).then(() => {
      if (gen !== settleGen) return;
      // Gemfinder waits until the pocket stops changing. Every other ready
      // count is published on this turn. A 30ms delay let a slower startup
      // announce the broad "at least" total and then the gem total.
      if (!spec.gem) {
        commitCount();
        return;
      }
      settleTimer = setTimeout(() => finishSettled(gen, 3), 80);
    });
  }

  function loosen(key, label) {
    if (!key) return;
    if (key === "gem" && typeof setGemMode === "function") {
      setGemMode(false);
      return;
    }
    if (typeof clearFilterKey === "function") clearFilterKey(key);
    else if (typeof filters !== "undefined") {
      const next = clearKey(filters, key);
      Object.keys(next).forEach(name => { filters[name] = next[name]; });
    }
    if (typeof saveFilters === "function") saveFilters();
    if (typeof restart === "function") restart();
    if (typeof announce === "function") announce((label || "That filter") + " loosened.");
    const sheet = document.getElementById("filterSheet");
    if (sheet && !sheet.hidden && typeof syncFilterControls === "function") syncFilterControls();
  }

function clearDeckChrome() {
  const row = document.getElementById("deckCaption");
  if (row) row.hidden = true;
}

function paintZero(deck, copy, facts) {
  if (!deck || deck.querySelector(".card")) return;
  clearDeckChrome();
    const unlocked = (facts || []).filter(fact => fact && !fact.locked && fact.key !== "gem");
    const actions = [];
    if (copy.loosenKey) actions.push(`<button class="chip" id="widenDeck" type="button" data-loosen="${esc(copy.loosenKey)}" aria-label="${esc("Loosen the " + (copy.loosenLabel || "filter").replace(/^Loosen /, "") + " filter")}">${esc(copy.loosenLabel || "Loosen")}</button>`);
    if (unlocked.length > 1 || (copy.loosenKey && unlocked.length > 1)) actions.push(`<button class="chip" id="clearDeck" type="button">Clear filters</button>`);
    else if (!copy.loosenKey && unlocked.length) actions.push(`<button class="chip" id="clearDeck" type="button">Clear filters</button>`);
    if (!actions.length) actions.push(`<button class="chip" id="editDeck" type="button">Edit filters</button>`);
    const picture = typeof toad === "function" ? toad() : "";
    deck.dataset.status = "empty";
    deck.dataset.huntEnd = "none";
    deck.removeAttribute("aria-busy");
    deck.setAttribute("aria-label", copy.headline);
    deck.innerHTML = `<div class="empty-state" role="status" data-hunt-end="none"><p><b>${esc(copy.headline)}</b></p><p class="fine">${esc(copy.detail)} Nothing stays hidden once the filters are clear.</p>${picture}<div class="huntpicks">${actions.join("")}</div></div>`;
    wireZero(deck, copy);
  }

  function wireZero(deck, copy) {
    const widen = deck.querySelector("#widenDeck");
    const clear = deck.querySelector("#clearDeck");
    const edit = deck.querySelector("#editDeck");
    if (widen && copy && copy.loosenKey) {
      widen.onclick = () => loosen(copy.loosenKey, copy.loosenLabel.replace(/^Loosen /, "") || copy.loosenKey);
    }
    if (clear) clear.onclick = () => { if (typeof clearAllFilters === "function") clearAllFilters(); };
    if (edit) edit.onclick = () => { if (typeof openFilter === "function") openFilter("all", document.getElementById("openFilters")); };
  }

function refineZero(deck, report) {
  const box = deck.querySelector('.empty-state[data-hunt-end="none"]');
  if (!box) return false;
  clearDeckChrome();
    const tight = tightNow(report || reportNow());
    const copy = emptyCopy(tight);
    const fine = box.querySelector(".fine");
    if (fine) fine.textContent = copy.detail + " Nothing stays hidden once the filters are clear.";
    const title = box.querySelector("b");
    if (title) title.textContent = copy.headline;
    let widen = box.querySelector("#widenDeck");
    if (copy.loosenKey) {
      if (!widen) {
        const host = box.querySelector(".huntpicks") || box;
        widen = document.createElement("button");
        widen.type = "button";
        widen.className = "chip";
        widen.id = "widenDeck";
        host.prepend(widen);
      }
      widen.dataset.loosen = copy.loosenKey;
      widen.textContent = copy.loosenLabel;
      widen.setAttribute("aria-label", "Loosen the " + (tight && tight.label ? tight.label : "filter") + " filter");
      widen.onclick = () => loosen(copy.loosenKey, tight && tight.label);
    }
    const clear = box.querySelector("#clearDeck");
    if (clear && !clear.onclick) clear.onclick = () => { if (typeof clearAllFilters === "function") clearAllFilters(); };
    return true;
  }

  function afterDeck() {
    const deck = document.getElementById("deck");
    if (!deck) return;
    if (typeof tab !== "undefined" && tab !== "hunt") return;
    if (deck.querySelector(".card")) return;
    if (refineZero(deck, reportNow())) return;
    if (deck.dataset.status === "busy" || deck.dataset.status === "error" || deck.dataset.status === "paused") return;
    const blank = !deck.querySelector(".card, .skel, .empty-state");
    if (blank) {
      const picture = typeof toad === "function" ? toad() : "";
      deck.dataset.status = "empty";
      deck.innerHTML = `<div class="empty-state" role="status"><p>The hunt is still shuffling the table.</p>${picture}</div>`;
    }
  }

  function renderPresets(section) {
    const book = readPresets(localStorage);
    const spec = liveFilters();
    const rows = book.presets.map(preset => {
      const on = sameFilters(preset.filters, spec);
      return `<li class="preset-row"><span class="preset-name">${esc(preset.name)}</span><button type="button" class="chip${on ? " on" : ""}" data-apply-preset="${esc(preset.id)}" aria-pressed="${on ? "true" : "false"}" aria-label="${esc("Use " + preset.name)}">Use</button><button type="button" class="chip" data-delete-preset="${esc(preset.id)}" aria-label="${esc("Delete " + preset.name)}">Delete</button></li>`;
    }).join("");
    section.innerHTML = `<h3>Saved filters</h3><div class="filter-preset-save"><label class="field">Name<input id="presetName" type="text" maxlength="40" autocomplete="off" placeholder="Name these filters" enterkeyhint="done" aria-label="Name these filters"></label><button type="button" class="chip" id="presetSave">Save filters</button></div><p class="fine" id="presetNote" role="status"></p><ul class="filter-presets" id="presetList">${rows}</ul>`;
    const input = section.querySelector("#presetName");
    const save = section.querySelector("#presetSave");
    const note = section.querySelector("#presetNote");
    const say = text => { if (note) note.textContent = text || ""; };
    const commit = () => {
      const result = savePreset(localStorage, input ? input.value : "", liveFilters());
      if (!result.ok && result.reason === "name") { say("Name these filters first."); if (input) input.focus(); return; }
      if (!result.ok && result.reason === "limit") { say("Twelve sets are saved. Delete one to keep another."); return; }
      if (!result.ok) { say("Those filters couldn't be saved in this browser."); return; }
      renderPresets(section);
      const fresh = section.querySelector("#presetNote");
      if (fresh) fresh.textContent = result.updated ? "Updated " + result.preset.name + "." : "Saved " + result.preset.name + ".";
      if (typeof announce === "function") announce(result.updated ? "Updated filter set " + result.preset.name + "." : "Saved filter set " + result.preset.name + ".");
      const again = section.querySelector("#presetName");
      if (again) again.focus();
    };
    if (save) save.onclick = commit;
    if (input) input.onkeydown = event => { if (event.key === "Enter") { event.preventDefault(); commit(); } };
    section.querySelectorAll("[data-apply-preset]").forEach(btn => {
      btn.onclick = () => {
        const preset = readPresets(localStorage).presets.find(item => item.id === btn.dataset.applyPreset);
        if (!preset) return;
        applyPreset(preset);
      };
    });
    section.querySelectorAll("[data-delete-preset]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.deletePreset;
        const preset = readPresets(localStorage).presets.find(item => item.id === id);
        const result = deletePreset(localStorage, id);
        if (!result.ok) return;
        renderPresets(section);
        const fresh = section.querySelector("#presetNote");
        if (fresh && preset) fresh.textContent = "Deleted " + preset.name + ".";
        if (typeof announce === "function" && preset) announce("Deleted filter set " + preset.name + ".");
        const next = section.querySelector("[data-delete-preset], #presetName");
        if (next) next.focus();
      };
    });
  }

  function applyPreset(preset) {
    if (!preset || typeof filters === "undefined") return;
    const snap = sanitizeFilters(preset.filters);
    const lock = typeof themeLock === "function" ? themeLock() : { set: false, type: false, names: false };
    if (!lock.set) {
      filters.set = snap.set;
      if (typeof rememberedSet !== "undefined") rememberedSet = "";
    }
    if (!lock.type) {
      filters.type = snap.type;
      if (typeof rememberedType !== "undefined") rememberedType = "";
    }
    if (!lock.names) filters.names = snap.names.slice();
    filters.artist = snap.artist;
    filters.rarities = snap.rarities.slice();
    filters.era = snap.era;
    filters.min = snap.min;
    filters.max = snap.max;
    filters.pricePreset = snap.pricePreset;
    filters.graded = snap.graded;
    filters.gem = snap.gem;
    if (typeof saveFilters === "function") saveFilters();
    if (typeof restart === "function") restart();
    const sheet = document.getElementById("filterSheet");
    if (sheet && !sheet.hidden) {
      if (typeof syncFilterControls === "function") syncFilterControls();
      mountPresets();
    }
    if (typeof announce === "function") announce("Using " + preset.name + ".");
  }

  function mountPresets() {
    const sheet = document.getElementById("filterSheet");
    const body = document.getElementById("filterBody");
    if (!sheet || sheet.hidden || !body) return;
    let section = document.getElementById("filter-presets");
    if (!section || section.parentNode !== body) {
      section = document.createElement("section");
      section.className = "filter-sec";
      section.id = "filter-presets";
      body.appendChild(section);
    }
    const typing = document.activeElement && document.activeElement.id === "presetName";
    if (typing) return;
    renderPresets(section);
  }

  function ensureCensus() {
    if (censusJob) return censusJob;
    censusJob = (async () => {
      try {
        const [seedText, daily, fx] = await Promise.all([
          fetch("data/scrydex-seed.txt", { cache: "no-cache" }).then(res => res.ok ? res.text() : "").catch(() => ""),
          fetch("data/daily.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null),
          fetch("data/fx.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null)
        ]);
        const rate = fx && Number(fx.eurUsd);
        censusCards = buildCensus(seedText, daily && daily.pool, Number.isFinite(rate) && rate > 0 ? rate : 0);
        if (typeof scrydex !== "undefined" && scrydex && scrydex.ready && scrydex.cards) {
          censusCards = absorbRecords(censusCards, scrydex.cards);
          scrydexStamp = Object.keys(scrydex.cards).length;
        }
        censusReady = true;
        censusFailed = !censusCards.length;
      } catch (e) {
        censusReady = true;
        censusFailed = true;
      }
      refreshCount();
    })();
    return censusJob;
  }

  function absorbLiveRecords() {
    if (!censusReady) return;
    if (typeof scrydex === "undefined" || !scrydex || !scrydex.ready || !scrydex.cards) return;
    const stamp = Object.keys(scrydex.cards).length;
    if (!stamp || stamp === scrydexStamp) return;
    scrydexStamp = stamp;
    censusCards = absorbRecords(censusCards, scrydex.cards);
    refreshCount();
  }

  function hook(original, assign, after) {
    if (typeof original !== "function" || original.__bhFilterUx) return;
    const next = function () {
      const result = original.apply(this, arguments);
      try { after(); } catch (e) {}
      return result;
    };
    next.__bhFilterUx = true;
    assign(next);
  }

  function install() {
    if (installed || typeof document === "undefined") return;
    if (typeof openFilter !== "function" || typeof renderDeck !== "function") return;
    installed = true;
    hook(openFilter, fn => { openFilter = fn; }, () => { mountPresets(); refreshCount(); ensureCensus(); });
    hook(syncFilterControls, fn => { syncFilterControls = fn; }, () => { refreshCount(); });
    hook(renderDeck, fn => { renderDeck = fn; }, () => { afterDeck(); });
    hook(paintChips, fn => { paintChips = fn; }, () => { refreshCount(); });
    ensureMatchNode();
    const start = () => { ensureCensus(); absorbLiveRecords(); };
    if (typeof requestIdleCallback === "function") requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 1200);
    setInterval(absorbLiveRecords, 2000);
  }

  function previewZero(cards, filters, facts) {
    const spec = sanitizeFilters(filters);
    const ctx = contextFor(true, !!spec.gem);
    const tight = mostRestrictive(cards, spec, facts, ctx);
    const copy = emptyCopy(tight);
    const deck = typeof document !== "undefined" ? document.getElementById("deck") : null;
    if (deck) paintZero(deck, copy, facts);
    return { copy: copy, tight: tight, count: countCards(cards, spec, ctx) };
  }

  return {
    PRESET_KEY: PRESET_KEY,
    PRESET_MAX: PRESET_MAX,
    sanitizeFilters: sanitizeFilters,
    cloneFilters: cloneFilters,
    clearKey: clearKey,
    sameFilters: sameFilters,
    parseSeed: parseSeed,
    buildCensus: buildCensus,
    absorbRecords: absorbRecords,
    judgeCard: judgeCard,
    countCards: countCards,
    matchLabel: matchLabel,
    lowerLabel: lowerLabel,
    presentCount: presentCount,
    comboExact: comboExact,
    NONE_YET: NONE_YET,
    mostRestrictive: mostRestrictive,
    emptyCopy: emptyCopy,
    readPresets: readPresets,
    savePreset: savePreset,
    deletePreset: deletePreset,
    eraOf: eraOf,
    install: install,
    refreshCount: refreshCount,
    previewZero: previewZero,
    loosen: loosen,
    ensureCensus: ensureCensus,
    getCensus: function () { return censusCards.slice(); }
  };
});
