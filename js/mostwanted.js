/* Most Wanted wishlist priority and gift-list share links.
   Loaded as a classic script (window.BinderMostWanted) and as CommonJS.
   Persistence is localStorage key bh.mostwanted.v1: ids and order only.
   Missing or removed wishlist cards are ignored. Prices come from the
   caller, which uses the same headline raw price as the rest of the app.
   This module does not fetch, and it does not touch the DOM.

   Share query (readable, client-only), same pocket packing as binder share:
     share=wanted
     n (most wanted count)
     pocket, repeated, up to 9:
       id~name~set~number~price~art
     price is a decimal or empty. art is d: or p: plus a path on
     assets.tcgdex.net or images.pokemontcg.io. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderMostWanted = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.mostwanted.v1";
  const MAX_SHARE = 9;
  const MAX_COUNT = 999;
  const MAX_PRICE = 1000000;
  const NO_PRICE = "No price yet";
  const CANONICAL = "https://kyrohmotz.github.io/binderhunt/";
  const ART_HOSTS = {
    d: "https://assets.tcgdex.net/",
    p: "https://images.pokemontcg.io/"
  };

  function cents(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01 || n > MAX_PRICE) return null;
    const rounded = Math.round(n * 100) / 100;
    if (!Number.isFinite(rounded) || rounded < 0.01 || rounded > MAX_PRICE) return null;
    return rounded;
  }

  function moneyText(amount) {
    const n = cents(amount);
    if (n == null) return "";
    const text = "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (text === "$0.00" || /NaN|Infinity|undefined|null/i.test(text)) return "";
    return text;
  }

  function priceLabel(amount) {
    return moneyText(amount) || NO_PRICE;
  }

  function cleanId(id) {
    const s = typeof id === "string" ? id.trim() : "";
    if (!s || s.length > 80 || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(s)) return "";
    return s;
  }

  function clipText(value, max) {
    return String(value == null ? "" : value)
      .replace(/~/g, " ")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function safeArtPath(path) {
    if (!path || path.length > 180) return "";
    if (path.includes("..") || path.includes("\\") || path.includes("?") || path.includes("#") || path.startsWith("/")) return "";
    return /^[A-Za-z0-9._/-]+$/.test(path) ? path : "";
  }

  function shareLib() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    return g.BinderShare || null;
  }

  function packArt(url) {
    const lib = shareLib();
    if (lib && typeof lib.packArt === "function") return lib.packArt(url);
    if (typeof url !== "string") return "";
    const keys = Object.keys(ART_HOSTS);
    for (let i = 0; i < keys.length; i++) {
      const prefix = ART_HOSTS[keys[i]];
      if (url.startsWith(prefix)) {
        const path = safeArtPath(url.slice(prefix.length));
        return path ? keys[i] + ":" + path : "";
      }
    }
    return "";
  }

  function unpackArt(packed) {
    const lib = shareLib();
    if (lib && typeof lib.unpackArt === "function") return lib.unpackArt(packed);
    const text = String(packed || "");
    const split = text.indexOf(":");
    if (split < 1) return "";
    const code = text.slice(0, split);
    const prefix = ART_HOSTS[code];
    if (!prefix) return "";
    const path = safeArtPath(text.slice(split + 1));
    return path ? prefix + path : "";
  }

  function preferArt(card) {
    if (!card) return "";
    if (packArt(card.thumb)) return card.thumb;
    if (packArt(card.img)) return card.img;
    if (typeof card.image === "string" && packArt(card.image + "/low.webp")) return card.image + "/low.webp";
    return "";
  }

  function blank() {
    return { v: 1, ids: [] };
  }

  function cleanIds(raw) {
    const seen = new Set();
    const ids = [];
    (Array.isArray(raw) ? raw : []).forEach(id => {
      const clean = cleanId(id);
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      ids.push(clean);
    });
    return ids;
  }

  function read(store) {
    try {
      const raw = JSON.parse((store && store.getItem(KEY)) || "null");
      if (!raw || typeof raw !== "object") return blank();
      const ids = Array.isArray(raw) ? raw : raw.ids;
      return { v: 1, ids: cleanIds(ids) };
    } catch (e) {
      return blank();
    }
  }

  function write(store, ids) {
    const next = { v: 1, ids: cleanIds(ids) };
    try { if (store) store.setItem(KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }

  function wishSet(wishIds) {
    const set = new Set();
    (Array.isArray(wishIds) ? wishIds : []).forEach(id => {
      const clean = cleanId(typeof id === "string" ? id : (id && id.id));
      if (clean) set.add(clean);
    });
    return set;
  }

  function liveIds(store, wishIds) {
    const allowed = wishIds == null ? null : wishSet(wishIds);
    return read(store).ids.filter(id => !allowed || allowed.has(id));
  }

  function prune(store, wishIds) {
    const next = liveIds(store, wishIds);
    const prev = read(store).ids;
    if (next.length === prev.length && next.every((id, i) => id === prev[i])) return { v: 1, ids: next };
    return write(store, next);
  }

  function has(store, id, wishIds) {
    const clean = cleanId(id);
    if (!clean) return false;
    return liveIds(store, wishIds).indexOf(clean) !== -1;
  }

  function add(store, id, wishIds) {
    const clean = cleanId(id);
    if (!clean) return read(store);
    if (wishIds != null && !wishSet(wishIds).has(clean)) return prune(store, wishIds);
    const ids = liveIds(store, wishIds);
    if (ids.indexOf(clean) === -1) ids.push(clean);
    return write(store, ids);
  }

  function remove(store, id) {
    const clean = cleanId(id);
    return write(store, read(store).ids.filter(item => item !== clean));
  }

  function toggle(store, id, wishIds) {
    if (has(store, id, wishIds)) return { on: false, state: remove(store, id) };
    return { on: true, state: add(store, id, wishIds) };
  }

  function move(store, id, dir, wishIds) {
    const clean = cleanId(id);
    const ids = liveIds(store, wishIds);
    const at = ids.indexOf(clean);
    if (at < 0) return write(store, ids);
    const step = dir < 0 ? -1 : 1;
    const next = at + step;
    if (next < 0 || next >= ids.length) return write(store, ids);
    const swap = ids[at];
    ids[at] = ids[next];
    ids[next] = swap;
    return write(store, ids);
  }

  function cardsInOrder(store, wish, wishIds) {
    const list = Array.isArray(wish) ? wish : [];
    const byId = new Map();
    list.forEach(card => {
      if (card && cleanId(card.id) && !byId.has(card.id)) byId.set(card.id, card);
    });
    return liveIds(store, wishIds || list).map(id => byId.get(id)).filter(Boolean);
  }

  function summary(cards, priceOf) {
    const list = Array.isArray(cards) ? cards : [];
    let total = 0;
    let priced = 0;
    let missing = 0;
    list.forEach(card => {
      const amount = typeof priceOf === "function" ? cents(priceOf(card)) : cents(card && card.price);
      if (amount == null) missing += 1;
      else {
        priced += 1;
        total += amount;
      }
    });
    const rounded = priced ? Math.round(total * 100) / 100 : null;
    const totalText = rounded != null ? moneyText(rounded) : "";
    return {
      count: list.length,
      priced,
      missing,
      total: totalText ? rounded : null,
      totalText: totalText || NO_PRICE,
      countText: list.length === 1 ? "1 card" : list.length + " cards"
    };
  }

  function sortCards(cards, mode, priceOf) {
    const list = Array.isArray(cards) ? cards.slice() : [];
    if (mode !== "price" && mode !== "price-asc") return list;
    const dir = mode === "price-asc" ? 1 : -1;
    return list.sort((a, b) => {
      const pa = typeof priceOf === "function" ? cents(priceOf(a)) : cents(a && a.price);
      const pb = typeof priceOf === "function" ? cents(priceOf(b)) : cents(b && b.price);
      if (pa == null && pb == null) return 0;
      if (pa == null) return 1;
      if (pb == null) return -1;
      if (pa === pb) return 0;
      return pa < pb ? -dir : dir;
    });
  }

  function encodePrice(amount) {
    const n = cents(amount);
    return n == null ? "" : n.toFixed(2);
  }

  function decodePrice(value) {
    const text = String(value == null ? "" : value).trim();
    if (!text || /nan|undefined|null/i.test(text)) return null;
    return cents(Number(text));
  }

  function buildShare(cards, priceOf) {
    const all = (Array.isArray(cards) ? cards : []).filter(card => card && cleanId(card.id));
    const shown = all.slice(0, MAX_SHARE).map(card => {
      const amount = typeof priceOf === "function" ? priceOf(card) : card.price;
      return {
        id: cleanId(card.id),
        name: clipText(card.name, 48),
        set: clipText(card.set, 48),
        number: clipText(card.number, 12),
        price: cents(amount),
        art: unpackArt(packArt(preferArt(card)))
      };
    });
    /* The gift-list total covers only the cards on the poster and in the link. */
    const sum = summary(shown, card => card.price);
    return {
      kind: "wanted",
      name: "Most Wanted",
      count: all.length,
      cards: shown,
      total: sum.total,
      totalText: sum.totalText,
      missing: sum.missing
    };
  }

  function encodePocket(card) {
    return [
      card.id,
      card.name,
      card.set,
      card.number,
      encodePrice(card.price),
      packArt(card.art)
    ].join("~");
  }

  function decodePocket(value) {
    const parts = String(value || "").split("~");
    if (parts.length < 5) return null;
    const id = cleanId(parts[0]);
    if (!id) return null;
    return {
      id,
      name: clipText(parts[1], 48),
      set: clipText(parts[2], 48),
      number: clipText(parts[3], 12),
      price: decodePrice(parts[4]),
      art: unpackArt(parts.slice(5).join("~"))
    };
  }

  function encodeParams(payload) {
    const params = new URLSearchParams();
    params.set("share", "wanted");
    params.set("n", String(payload.count || 0));
    (payload.cards || []).forEach(card => params.append("pocket", encodePocket(card)));
    return params;
  }

  function binderhuntBase(href) {
    let url;
    try { url = new URL(href || CANONICAL, CANONICAL); }
    catch (e) { url = new URL(CANONICAL); }
    let path = url.pathname || "/";
    if (/\/index\.html$/i.test(path)) path = path.replace(/index\.html$/i, "");
    if (!path.endsWith("/")) path += "/";
    url.pathname = path;
    url.search = "";
    url.hash = "";
    return url;
  }

  function queryString(params) {
    const parts = [];
    params.forEach((value, key) => {
      const encoded = encodeURIComponent(value).replace(/%7E/gi, "~").replace(/%3A/gi, ":");
      parts.push(encodeURIComponent(key) + "=" + encoded);
    });
    return parts.join("&");
  }

  function shareUrl(payload, base) {
    const url = binderhuntBase(base || CANONICAL);
    const query = queryString(encodeParams(payload || { count: 0, cards: [] }));
    return url.toString().replace(/\/$/, "/") + (query ? "?" + query : "");
  }

  function whole(value, fallback, max) {
    if (value == null || String(value).trim() === "") return fallback;
    const n = typeof value === "number" ? value : Number(String(value).trim());
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.min(max, Math.floor(n));
  }

  function readQuery(input) {
    try {
      let search = String(input == null ? "" : input);
      if (!search) return null;
      if (search.indexOf("://") !== -1) search = new URL(search).search;
      if (search.charAt(0) === "?") search = search.slice(1);
      const params = new URLSearchParams(search);
      if (params.get("share") !== "wanted") return null;
      const cards = [];
      params.getAll("pocket").forEach(value => {
        if (cards.length >= MAX_SHARE) return;
        const card = decodePocket(value);
        if (card) cards.push(card);
      });
      const count = Math.max(cards.length, whole(params.get("n"), cards.length, MAX_COUNT));
      const sum = summary(cards, card => card.price);
      return {
        kind: "wanted",
        name: "Most Wanted",
        count,
        cards,
        total: sum.total,
        totalText: sum.totalText,
        missing: sum.missing
      };
    } catch (e) {
      return null;
    }
  }

  function isWantedShare(input) {
    return !!readQuery(input);
  }

  function countLine(payload) {
    const n = payload && Number.isFinite(payload.count) ? payload.count : 0;
    const shown = payload && payload.cards ? payload.cards.length : 0;
    if (!n) return "No cards yet";
    if (shown > 0 && shown < n) return n + " starred · top " + shown + " shown";
    return n === 1 ? "1 card" : n + " cards";
  }

  function shareLabel(payload) {
    const line = countLine(payload);
    if (!payload || !payload.count) return line;
    const total = payload.totalText || NO_PRICE;
    const shown = payload.cards ? payload.cards.length : 0;
    if (shown > 0 && shown < payload.count && total !== NO_PRICE) {
      return line + " · " + total + " for these " + shown;
    }
    return line + " · " + total;
  }

  function fileSlug(name) {
    const slug = String(name || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    return slug || "most-wanted";
  }

  return {
    KEY,
    MAX_SHARE,
    NO_PRICE,
    CANONICAL,
    cents,
    moneyText,
    priceLabel,
    cleanId,
    packArt,
    unpackArt,
    read,
    write,
    liveIds,
    prune,
    has,
    add,
    remove,
    toggle,
    move,
    cardsInOrder,
    summary,
    sortCards,
    buildShare,
    shareUrl,
    readQuery,
    isWantedShare,
    countLine,
    shareLabel,
    fileSlug
  };
});
