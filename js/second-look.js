/* Second Look pile of cards the collector passed on.
   Loaded as a classic script (window.BinderSecondLook) and as CommonJS.
   Persistence is localStorage key bh.passed.v1. Prices are numbers already
   read from the cached Scrydex file. This module does not fetch, and it
   does not touch the DOM. Missing prices stay null: never NaN, $0.00, or
   the word undefined. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderSecondLook = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.passed.v1";
  const CAP = 150;
  const DROP_PCT = 10;
  const MAX_PRICE = 1000000;

  function cents(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01 || n > MAX_PRICE) return null;
    const rounded = Math.round(n * 100) / 100;
    if (!Number.isFinite(rounded) || rounded < 0.01 || rounded > MAX_PRICE) return null;
    return rounded;
  }

  function finiteTime(value) {
    const n = typeof value === "number" ? value : NaN;
    if (!Number.isFinite(n) || n < 86400000 || n > 4102444800000) return 0;
    return n;
  }

  function cleanId(id) {
    const s = typeof id === "string" ? id.trim() : "";
    if (!s || s.length > 80 || !/^[a-z0-9._-]+$/i.test(s)) return "";
    return s;
  }

  function cleanText(value, max) {
    const s = typeof value === "string" ? value.trim() : "";
    if (!s) return "";
    return s.slice(0, max || 80);
  }

  function cleanImage(value) {
    const s = typeof value === "string" ? value.trim() : "";
    if (!s || s.length > 400) return "";
    if (/^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io|images\.scrydex\.com)\//i.test(s)) return s;
    return "";
  }

  function moneyText(amount) {
    const n = cents(amount);
    if (n == null) return "";
    const text = "$" + n.toFixed(2);
    if (text === "$0.00" || /NaN|Infinity|undefined/i.test(text)) return "";
    return text;
  }

  function blank() {
    return { v: 1, cards: [] };
  }

  function cleanCard(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = cleanId(raw.id);
    if (!id) return null;
    const at = finiteTime(raw.at) || finiteTime(raw.timestamp) || 0;
    return {
      id,
      name: cleanText(raw.name, 80) || "Card",
      set: cleanText(raw.set, 80),
      img: cleanImage(raw.img || raw.image || raw.thumb),
      price: cents(raw.price),
      at: at || 0
    };
  }

  function read(storage) {
    let raw = null;
    try { raw = JSON.parse((storage && storage.getItem(KEY)) || "null"); }
    catch (e) { raw = null; }
    const list = raw && raw.v === 1 && Array.isArray(raw.cards) ? raw.cards : (Array.isArray(raw) ? raw : []);
    const seen = new Set();
    const cards = [];
    list.forEach(item => {
      const card = cleanCard(item);
      if (!card || seen.has(card.id)) return;
      seen.add(card.id);
      cards.push(card);
    });
    cards.sort((a, b) => (b.at - a.at) || a.id.localeCompare(b.id));
    const trimmed = cards.length > CAP || cards.length !== list.length;
    if (cards.length > CAP) cards.length = CAP;
    if (trimmed && storage) write(storage, cards);
    return cards;
  }

  function write(storage, cards) {
    const clean = [];
    const seen = new Set();
    (Array.isArray(cards) ? cards : []).forEach(item => {
      const card = cleanCard(item);
      if (!card || seen.has(card.id)) return;
      seen.add(card.id);
      clean.push(card);
    });
    clean.sort((a, b) => (b.at - a.at) || a.id.localeCompare(b.id));
    if (clean.length > CAP) clean.length = CAP;
    try {
      if (storage) storage.setItem(KEY, JSON.stringify({ v: 1, cards: clean }));
    } catch (e) {}
    return clean;
  }

  function remember(storage, entry, now) {
    const at = finiteTime(now) || Date.now();
    const card = cleanCard(Object.assign({}, entry, { at: (entry && finiteTime(entry.at)) || at }));
    if (!card) return read(storage);
    if (!card.at) card.at = at;
    const rest = read(storage).filter(item => item.id !== card.id);
    rest.unshift(card);
    return write(storage, rest);
  }

  function forget(storage, id) {
    const want = cleanId(id);
    if (!want) return read(storage);
    return write(storage, read(storage).filter(card => card.id !== want));
  }

  function clear(storage) {
    return write(storage, []);
  }

  function delta(passPrice, currentPrice) {
    const pass = cents(passPrice);
    const now = cents(currentPrice);
    if (pass == null || now == null) return null;
    const change = Math.round((now - pass) * 100) / 100;
    if (!Number.isFinite(change) || Math.abs(change) < 0.01) return null;
    const dollars = Math.abs(change);
    const money = moneyText(dollars);
    if (!money) return null;
    const dir = change < 0 ? "down" : "up";
    const arrow = dir === "down" ? "▼" : "▲";
    const chip = arrow + " " + money + " since you passed";
    const shortChip = arrow + " " + money;
    const label = (dir === "down" ? "Down " : "Up ") + money + " since you passed";
    if (/NaN|undefined|\$0\.00/i.test(chip) || /NaN|undefined|\$0\.00/i.test(shortChip)) return null;
    const pct = pass > 0 ? Math.abs(change) / pass * 100 : null;
    return {
      dir,
      dollars,
      money,
      chip,
      shortChip,
      label,
      pct: Number.isFinite(pct) ? pct : null,
      pass,
      now
    };
  }

  function priceDisplay(passPrice, currentPrice) {
    const passText = moneyText(passPrice);
    const nowText = moneyText(currentPrice);
    if (nowText) {
      return {
        main: nowText,
        passedAt: passText ? "Passed at " + passText : "",
        showChip: !!(passText && delta(passPrice, currentPrice))
      };
    }
    if (passText) return { main: passText, passedAt: "", showChip: false };
    return { main: "", passedAt: "", showChip: false };
  }

  function gotCheaper(passPrice, currentPrice) {
    const pass = cents(passPrice);
    const now = cents(currentPrice);
    if (pass == null || now == null) return false;
    return now < pass - 0.001;
  }

  function droppedTen(passPrice, currentPrice) {
    const pass = cents(passPrice);
    const now = cents(currentPrice);
    if (pass == null || now == null || pass < 0.01) return false;
    const pct = (pass - now) / pass * 100;
    return Number.isFinite(pct) && pct >= DROP_PCT - 1e-9;
  }

  function priceOf(row, lookup) {
    if (!row) return null;
    if (typeof lookup === "function") return cents(lookup(row.id, row));
    if (lookup && typeof lookup === "object") return cents(lookup[row.id]);
    return cents(row.current);
  }

  function decorate(cards, lookup) {
    return (Array.isArray(cards) ? cards : []).map(card => {
      const current = priceOf(card, lookup);
      const change = delta(card.price, current);
      return {
        id: card.id,
        name: card.name,
        set: card.set,
        img: card.img,
        price: card.price,
        at: card.at,
        current,
        delta: change,
        cheaper: gotCheaper(card.price, current),
        droppedTen: droppedTen(card.price, current)
      };
    });
  }

  function sortRows(rows, mode) {
    const list = (Array.isArray(rows) ? rows : []).slice();
    const newest = (a, b) => (b.at - a.at) || String(a.id).localeCompare(String(b.id));
    if (mode === "drop") {
      list.sort((a, b) => {
        const da = a.delta && a.delta.dir === "down" ? a.delta.dollars : -1;
        const db = b.delta && b.delta.dir === "down" ? b.delta.dollars : -1;
        if (db !== da) return db - da;
        return newest(a, b);
      });
      return list;
    }
    if (mode === "price") {
      list.sort((a, b) => {
        const pa = cents(a.current);
        const pb = cents(b.current);
        if (pa == null && pb == null) return newest(a, b);
        if (pa == null) return 1;
        if (pb == null) return -1;
        if (pb !== pa) return pb - pa;
        return newest(a, b);
      });
      return list;
    }
    list.sort(newest);
    return list;
  }

  function filterCheaper(rows) {
    return (Array.isArray(rows) ? rows : []).filter(row => row && row.cheaper);
  }

  function cheaperCount(cards, lookup) {
    return decorate(cards, lookup).filter(row => row.droppedTen).length;
  }

  function cheaperLabel(count) {
    const n = Math.floor(Number(count) || 0);
    if (n < 1) return "";
    return n === 1 ? "1 got cheaper" : n + " got cheaper";
  }

  function view(storage, lookup, opts) {
    const options = opts || {};
    let rows = decorate(read(storage), lookup);
    if (options.cheaperOnly) rows = filterCheaper(rows);
    rows = sortRows(rows, options.sort || "newest");
    return rows;
  }

  return {
    KEY,
    CAP,
    DROP_PCT,
    cents,
    moneyText,
    read,
    write,
    remember,
    forget,
    clear,
    delta,
    priceDisplay,
    gotCheaper,
    droppedTen,
    decorate,
    sortRows,
    filterCheaper,
    cheaperCount,
    cheaperLabel,
    view
  };
});
