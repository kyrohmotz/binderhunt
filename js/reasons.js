/* Why this card: up to two reason chips for the swipe deck.
   Reads bh.onboard.v1, swipe filters, wishlist, owned, dex-facing
   collection names, and chase pins already in this browser. Pure
   pickReasons() chooses the most specific matches and returns nothing
   when no reason applies. Does not call Scrydex. Loaded as a classic
   script (window.BinderReasons) and as CommonJS. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderReasons = api;
  if (typeof document !== "undefined" && document.getElementById && document.getElementById("deck") && api.install) {
    api.install();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const MAX_CHIPS = 2;
  const ONBOARD_KEY = "bh.onboard.v1";
  const WISH_KEY = "binderhuntWish";
  const OWNED_KEY = "bh.owned.v1";
  const CHASE_KEY = "bh.chase.v1";
  const RECENT_KEY = "bh.recent.v1";
  const FILTER_KEY = "bh.filters.v3";
  const ERA_GROUPS = [
    { id: "vintage", eras: ["WOTC"] },
    { id: "exds", eras: ["EX", "Diamond & Pearl", "HeartGold & SoulSilver"] },
    { id: "bwxy", eras: ["Black & White", "XY"] },
    { id: "sm", eras: ["Sun & Moon"] },
    { id: "swsh", eras: ["Sword & Shield"] },
    { id: "svmega", eras: ["Scarlet & Violet", "Mega Evolution"] }
  ];

  let installed = false;

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    const text = value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
    if (!text || text === "[object Object]") return "";
    return text.slice(0, max || 80);
  }

  function fold(value) {
    return cleanText(value, 80).toLowerCase();
  }

  function positive(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function moneyLabel(value) {
    const n = positive(value);
    if (!n) return "";
    if (Math.abs(n - Math.round(n)) < 0.001) return "$" + String(Math.round(n));
    return "$" + n.toFixed(2);
  }

  function readJson(storage, key) {
    try {
      const raw = storage && storage.getItem ? storage.getItem(key) : null;
      if (raw == null || raw === "") return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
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

  function eraMatches(setId, era) {
    if (!era) return true;
    const group = ERA_GROUPS.find(item => item.id === era);
    const got = eraOf(setId);
    if (group) return group.eras.includes(got);
    return got === era;
  }

  function speciesHit(cardName, species) {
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

  function setIdOf(card) {
    if (!card) return "";
    const direct = cleanText(card.setId, 40);
    if (direct) return direct;
    const id = String(card.id || "");
    const cut = id.lastIndexOf("-");
    return cut > 0 ? id.slice(0, cut) : "";
  }

  function artistOf(card) {
    if (!card || typeof card !== "object") return "";
    return cleanText(typeof card.artist === "string" ? card.artist : card.illustrator, 80);
  }

  function speciesOf(card, hint) {
    if (typeof hint === "function") {
      try {
        const named = cleanText(hint(card && card.name), 40);
        if (named) return named;
      } catch (e) {}
    }
    const name = cleanText(card && card.name, 80);
    return name;
  }

  function ownedIdsFrom(raw) {
    const ids = [];
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.ids) ? raw.ids : (raw && Array.isArray(raw.cards) ? raw.cards : []));
    list.forEach(item => {
      const id = typeof item === "string" ? cleanText(item, 80) : (item && typeof item.id === "string" ? cleanText(item.id, 80) : "");
      if (id && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  }

  function cardList(raw) {
    return Array.isArray(raw) ? raw.filter(card => card && card.id) : [];
  }

  function chasePins(raw) {
    const pins = [];
    const list = raw && Array.isArray(raw.pins) ? raw.pins : [];
    list.forEach(item => {
      if (!item || typeof item !== "object") return;
      const type = item.type === "artist" ? "artist" : (item.type === "pokemon" ? "pokemon" : "");
      const name = cleanText(item.name || item.key, 80);
      const key = fold(item.key || name);
      if (!type || !name || !key) return;
      if (pins.some(pin => pin.type === type && pin.key === key)) return;
      pins.push({ type: type, key: key, name: name });
    });
    return pins;
  }

  function lookupRecord(id, records) {
    if (!id || !records || typeof records !== "object") return null;
    const rec = records[id];
    return rec && typeof rec === "object" && !rec.missing ? rec : null;
  }

  function namesForOwned(ownedIds, bags, records) {
    const names = [];
    const artists = [];
    const owned = ownedIds || [];
    function take(card) {
      if (!card || !card.id || owned.indexOf(card.id) < 0) return;
      const name = cleanText(card.name, 80);
      if (name && names.indexOf(name) < 0) names.push(name);
      const artist = artistOf(card);
      if (artist && !artists.some(have => fold(have) === fold(artist))) artists.push(artist);
    }
    (bags || []).forEach(list => cardList(list).forEach(take));
    owned.forEach(id => {
      const rec = lookupRecord(id, records);
      if (!rec) return;
      take({ id: id, name: rec.name, artist: rec.illustrator || rec.artist });
    });
    return { names: names, artists: artists };
  }

  function collectContext(storage, extra) {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    const more = extra && typeof extra === "object" ? extra : {};
    const onboard = readJson(store, ONBOARD_KEY);
    const filters = more.filters || readJson(store, FILTER_KEY) || {};
    const wish = cardList(more.wishlist || readJson(store, WISH_KEY));
    const recent = cardList(more.recent || readJson(store, RECENT_KEY));
    const ownedIds = ownedIdsFrom(more.owned != null ? more.owned : readJson(store, OWNED_KEY));
    const pins = chasePins(more.chase || readJson(store, CHASE_KEY));
    const records = more.records && typeof more.records === "object" ? more.records : null;
    const ownedInfo = namesForOwned(ownedIds, [wish, recent, more.binders], records);
    const favorites = [];
    if (onboard && onboard.done === true && !onboard.skipped) {
      (Array.isArray(onboard.favorites) ? onboard.favorites : []).forEach(item => {
        const name = cleanText(item, 24);
        if (name && !favorites.some(have => fold(have) === fold(name)) && favorites.length < 3) favorites.push(name);
      });
    }
    const era = cleanText(filters.era, 40);
    const budgetMax = positive(filters.max);
    return {
      favorites: favorites,
      era: era,
      budgetMax: budgetMax,
      wishlist: wish,
      ownedIds: ownedIds,
      ownedNames: ownedInfo.names,
      ownedArtists: ownedInfo.artists,
      chasePins: pins,
      records: records,
      headlinePrice: positive(more.headlinePrice),
      speciesOf: typeof more.speciesOf === "function" ? more.speciesOf : null
    };
  }

  function headlinePrice(card, ctx) {
    if (ctx && positive(ctx.headlinePrice) != null) return positive(ctx.headlinePrice);
    if (!card) return null;
    return positive(card.headlinePrice) || positive(card.price);
  }

  function chip(kind, text) {
    const label = cleanText(text, 48);
    if (!kind || !label) return null;
    if (/NaN|Infinity|undefined|\$0(?:\.00)?\b/i.test(label)) return null;
    return { kind: kind, text: label };
  }

  function pickReasons(card, context) {
    const ctx = context && typeof context === "object" ? context : {};
    if (!card || !card.id) return [];
    const hit = typeof ctx.speciesHit === "function" ? ctx.speciesHit : speciesHit;
    const matchEra = typeof ctx.eraMatches === "function" ? ctx.eraMatches : eraMatches;
    const found = [];
    function add(item) {
      if (!item || found.length >= MAX_CHIPS) return;
      if (found.some(have => have.kind === item.kind || have.text === item.text)) return;
      found.push(item);
    }

    const favorites = Array.isArray(ctx.favorites) ? ctx.favorites : [];
    for (let i = 0; i < favorites.length; i++) {
      const name = cleanText(favorites[i], 24);
      if (name && hit(card.name, name)) {
        add(chip("favorite", "Because you love " + name));
        break;
      }
    }

    const pins = Array.isArray(ctx.chasePins) ? ctx.chasePins : [];
    const cardArtist = artistOf(card) || artistOf(lookupRecord(card.id, ctx.records));
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      if (!pin) continue;
      if (pin.type === "pokemon" && hit(card.name, pin.name)) {
        add(chip("chase", "On your " + pin.name + " chase"));
        break;
      }
      if (pin.type === "artist" && cardArtist && fold(cardArtist) === fold(pin.name)) {
        add(chip("chase", "On your " + pin.name + " chase"));
        break;
      }
    }

    const ownedArtists = Array.isArray(ctx.ownedArtists) ? ctx.ownedArtists : [];
    if (cardArtist && ownedArtists.some(name => fold(name) === fold(cardArtist))) {
      add(chip("artist", "Same artist as a card you own"));
    }

    const ownedIds = Array.isArray(ctx.ownedIds) ? ctx.ownedIds : [];
    const ownedNames = Array.isArray(ctx.ownedNames) ? ctx.ownedNames : [];
    if (ownedIds.length && ownedNames.length && ownedIds.indexOf(card.id) < 0) {
      const species = speciesOf(card, ctx.speciesOf);
      const ownedHit = ownedNames.some(name => hit(name, species) || hit(card.name, name) || speciesHit(name, species));
      if (species && !ownedHit) add(chip("dex", "Missing from your Dex"));
    }

    const wish = cardList(ctx.wishlist);
    const setId = setIdOf(card);
    if (setId && wish.some(item => setIdOf(item) === setId && item.id !== card.id)) {
      add(chip("wishset", "On your wishlist set"));
    }

    const era = cleanText(ctx.era, 40);
    if (era && matchEra(setId, era)) {
      const label = eraOf(setId);
      if (label) add(chip("era", "Your era: " + label));
    }

    const budget = positive(ctx.budgetMax);
    const price = headlinePrice(card, ctx);
    if (budget != null && price != null && price <= budget) {
      const money = moneyLabel(budget);
      if (money) add(chip("budget", "Under your " + money + " budget"));
    }

    return found.slice(0, MAX_CHIPS);
  }

  function esc(value) {
    if (typeof globalThis !== "undefined" && typeof globalThis.esc === "function") return globalThis.esc(value);
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function liveFilters() {
    try {
      if (typeof filters !== "undefined" && filters) return filters;
    } catch (e) {}
    return readJson(typeof localStorage !== "undefined" ? localStorage : null, FILTER_KEY) || {};
  }

  function liveRecords() {
    try {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.cards) return scrydex.cards;
    } catch (e) {}
    return null;
  }

  function liveHeadline(card) {
    try {
      if (typeof printingMoney === "function") {
        const shown = printingMoney(card);
        if (shown && positive(shown.amount) != null && shown.currency === "USD") return positive(shown.amount);
      }
    } catch (e) {}
    try {
      if (typeof usdOf === "function") return positive(usdOf(card));
    } catch (e) {}
    return positive(card && card.price);
  }

  function liveSpecies(name) {
    try {
      if (typeof BinderBrowse !== "undefined" && BinderBrowse && typeof BinderBrowse.pokemonSpecies === "function") {
        return BinderBrowse.pokemonSpecies(name) || "";
      }
    } catch (e) {}
    return "";
  }

  function liveBinders() {
    const cards = [];
    try {
      if (typeof binderState !== "undefined" && binderState && Array.isArray(binderState.binders)) {
        binderState.binders.forEach(binder => {
          (binder && Array.isArray(binder.cards) ? binder.cards : []).forEach(item => {
            if (item && typeof item === "object" && item.id) cards.push(item);
          });
        });
      }
    } catch (e) {}
    return cards;
  }

  function contextFor(card) {
    const ctx = collectContext(typeof localStorage !== "undefined" ? localStorage : null, {
      filters: liveFilters(),
      records: liveRecords(),
      binders: liveBinders(),
      headlinePrice: liveHeadline(card),
      speciesOf: liveSpecies
    });
    const rec = lookupRecord(card && card.id, ctx.records);
    if (card && rec) {
      if (!card.artist && (rec.illustrator || rec.artist)) card = Object.assign({}, card, { artist: rec.illustrator || rec.artist });
      if (!card.name && rec.name) card = Object.assign({}, card, { name: rec.name });
    }
    return { card: card, ctx: ctx };
  }

  function ensureRow() {
    if (typeof document === "undefined") return null;
    let row = document.getElementById("reasonRow");
    if (row) return row;
    const caption = document.getElementById("deckCaption");
    if (!caption || !caption.parentNode) return null;
    row = document.createElement("div");
    row.id = "reasonRow";
    row.className = "reason-row";
    row.hidden = true;
    row.setAttribute("aria-hidden", "true");
    caption.parentNode.insertBefore(row, caption);
    return row;
  }

  function paint() {
    if (typeof document === "undefined") return;
    const row = ensureRow();
    if (!row) return;
    let card = null;
    try {
      if (typeof topCard === "function") {
        const el = topCard();
        card = el && el.card ? el.card : null;
      }
    } catch (e) { card = null; }
    if (!card) {
      row.hidden = true;
      row.innerHTML = "";
      return;
    }
    const packed = contextFor(card);
    const reasons = pickReasons(packed.card, packed.ctx);
    if (!reasons.length) {
      row.hidden = true;
      row.innerHTML = "";
      const deck = document.getElementById("deck");
      if (deck && deck.dataset.reasonLabel) {
        const base = deck.getAttribute("aria-label") || "";
        if (base.indexOf(deck.dataset.reasonLabel) >= 0) {
          deck.setAttribute("aria-label", base.replace(", " + deck.dataset.reasonLabel, "").replace(deck.dataset.reasonLabel, ""));
        }
        delete deck.dataset.reasonLabel;
      }
      return;
    }
    row.hidden = false;
    row.innerHTML = reasons.map(item => `<span class="reason-chip reason-${esc(item.kind)}">${esc(item.text)}</span>`).join("");
    const deck = document.getElementById("deck");
    if (deck) {
      const note = "Why this card: " + reasons.map(item => item.text).join(", ");
      const base = (deck.getAttribute("aria-label") || "").replace(/, Why this card:.*$/, "");
      deck.dataset.reasonLabel = note;
      deck.setAttribute("aria-label", base ? base + ", " + note : note);
    }
    if (typeof protectHuntCard === "function") protectHuntCard();
  }

  function hook(original, assign, after) {
    if (typeof original !== "function" || original.__bhReasons) return;
    const next = function () {
      const result = original.apply(this, arguments);
      try { after(); } catch (e) {}
      return result;
    };
    next.__bhReasons = true;
    assign(next);
  }

  function install() {
    if (installed || typeof document === "undefined") return;
    if (typeof renderDeck !== "function" || typeof paintCaption !== "function") return;
    installed = true;
    ensureRow();
    hook(renderDeck, fn => { renderDeck = fn; }, paint);
    hook(paintCaption, fn => { paintCaption = fn; }, paint);
    paint();
  }

  return {
    MAX_CHIPS: MAX_CHIPS,
    pickReasons: pickReasons,
    collectContext: collectContext,
    eraOf: eraOf,
    eraMatches: eraMatches,
    speciesHit: speciesHit,
    moneyLabel: moneyLabel,
    positive: positive,
    install: install,
    paint: paint
  };
});
