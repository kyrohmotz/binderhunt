/* Set completion from cards already saved in this repo.
   Loaded as a classic script (window.BinderSetProgress) and as CommonJS.
   Counts owned and wishlisted cards against that cached list. It does not
   fetch Scrydex or TCGdex, and it does not read or write any other
   localStorage key. The sort choice, when the page saves one, is
   bh.setprogress.v1. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderSetProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.setprogress.v1";

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function numId(value) {
    const n = parseInt(String(value || "").replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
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

  function indexCards(cards) {
    const bySet = new Map();
    const source = cards && typeof cards === "object" ? cards : {};
    Object.keys(source).forEach(id => {
      const rec = source[id];
      if (!rec || typeof rec !== "object") return;
      const parts = splitId(id);
      if (!parts.setId || !parts.number) return;
      let list = bySet.get(parts.setId);
      if (!list) {
        list = [];
        bySet.set(parts.setId, list);
      }
      if (list.some(card => card.id === id)) return;
      const name = typeof rec.name === "string" ? rec.name.replace(/\s+/g, " ").trim() : "";
      list.push({
        id: String(id),
        name: name || "Card",
        setId: parts.setId,
        number: parts.number
      });
    });
    bySet.forEach(list => {
      list.sort((a, b) => numId(a.number) - numId(b.number) || String(a.number).localeCompare(String(b.number)) || a.id.localeCompare(b.id));
    });
    return { bySet };
  }

  function cardsFor(index, setId) {
    if (!index || !index.bySet || !setId) return [];
    const list = index.bySet.get(setId);
    return list ? list.slice() : [];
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

  function progress(cards, owned, wish) {
    const list = uniqueCards(cards);
    const total = list.length;
    const blank = { total: 0, owned: 0, wishOnly: 0, missing: [], pct: null, complete: false };
    if (!total) return blank;
    const have = asSet(owned);
    const saved = asSet(wish);
    let ownedN = 0;
    let wishOnly = 0;
    const missing = [];
    list.forEach(card => {
      if (have.has(card.id)) {
        ownedN += 1;
        return;
      }
      missing.push(card);
      if (saved.has(card.id)) wishOnly += 1;
    });
    const raw = Math.round((ownedN / total) * 100);
    if (!Number.isFinite(raw)) return { total, owned: ownedN, wishOnly, missing, pct: null, complete: false };
    const pct = Math.max(0, Math.min(100, raw));
    return {
      total,
      owned: ownedN,
      wishOnly,
      missing,
      pct,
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
    return { owned, wish: wished, pct: model.pct };
  }

  function sortClosest(rows) {
    return (Array.isArray(rows) ? rows : []).filter(row => {
      return row && row.owned >= 1 && row.total > 0 && row.pct != null && Number.isFinite(row.pct);
    }).slice().sort((a, b) => {
      return (b.pct - a.pct) || (b.owned - a.owned) || String(a.name || "").localeCompare(String(b.name || "")) || String(a.id || "").localeCompare(String(b.id || ""));
    });
  }

  /* unknown: no cached cards. complete: every cached card is owned.
     end: this pass has no cards left, and some are still not owned.
     deck: there is a card to swipe. */
  function deckState(model, queue) {
    if (!model || !(model.total > 0) || model.pct == null) return "unknown";
    if (model.complete || !model.missing || !model.missing.length) return "complete";
    const left = Array.isArray(queue) ? queue.length : 0;
    if (!left) return "end";
    return "deck";
  }

  function readPref(storage) {
    const blank = { v: 1, sort: "" };
    if (!storage || typeof storage.getItem !== "function") return blank;
    try {
      const raw = JSON.parse(storage.getItem(KEY) || "null");
      if (!raw || raw.v !== 1 || typeof raw !== "object") return blank;
      return { v: 1, sort: raw.sort === "closest" ? "closest" : "" };
    } catch (e) {
      return blank;
    }
  }

  function writePref(storage, sort) {
    const payload = { v: 1, sort: sort === "closest" ? "closest" : "" };
    if (storage && typeof storage.setItem === "function") storage.setItem(KEY, JSON.stringify(payload));
    return payload;
  }

  return {
    KEY,
    splitId,
    indexCards,
    cardsFor,
    progress,
    barSegments,
    sortClosest,
    deckState,
    readPref,
    writePref
  };
});
