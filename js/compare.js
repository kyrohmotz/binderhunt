/* Side-by-side compare list and best-pick math.
   Loaded as a classic script (window.BinderCompare) and as CommonJS.
   Persistence is localStorage key bh.compare.v1. Prices and history come
   from the caller, which reads files already in the repo. This module
   does not fetch, and it does not touch the DOM. Missing prices stay
   blank: never NaN, $0.00, undefined, or the word null. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderCompare = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.compare.v1";
  const CAP = 3;
  const MAX_PRICE = 1000000;
  const DASH = "—";
  const NO_DATA = "No data yet";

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
    const s = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (!s || /^(undefined|null|nan)$/i.test(s)) return "";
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
    if (text === "$0.00" || /NaN|Infinity|undefined|null/i.test(text)) return "";
    return text;
  }

  function shownMoney(amount) {
    return moneyText(amount) || DASH;
  }

  function pctText(pct, dir) {
    if (typeof pct !== "number" || !Number.isFinite(pct)) return "";
    if (dir === "flat" || Math.abs(pct) < 0.05) return "0%";
    const shown = Math.round(Math.abs(pct) * 10) / 10;
    if (!Number.isFinite(shown) || shown <= 0) return "";
    const whole = Math.abs(shown - Math.round(shown)) < 0.001;
    const body = (whole ? String(Math.round(shown)) : shown.toFixed(1)) + "%";
    if (dir === "down") return "↓" + body;
    if (dir === "up") return "↑" + body;
    return body;
  }

  function blank() {
    return { v: 1, cards: [] };
  }

  function cleanCard(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = cleanId(raw.id);
    if (!id) return null;
    return {
      id,
      name: cleanText(raw.name, 80) || "Card",
      set: cleanText(raw.set, 80),
      setId: cleanText(raw.setId, 40),
      number: cleanText(raw.number, 20),
      rarity: cleanText(raw.rarity, 60),
      artist: cleanText(raw.artist, 80),
      img: cleanImage(raw.img || raw.image),
      thumb: cleanImage(raw.thumb || raw.img || raw.image),
      at: finiteTime(raw.at) || 0
    };
  }

  function snapshot(card, now) {
    const clean = cleanCard(card);
    if (!clean) return null;
    if (!clean.at) clean.at = finiteTime(now) || Date.now();
    return clean;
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
    if (cards.length > CAP) cards.length = CAP;
    return { v: 1, cards };
  }

  function write(storage, state) {
    const cards = [];
    const seen = new Set();
    ((state && state.cards) || []).forEach(item => {
      const card = cleanCard(item);
      if (!card || seen.has(card.id)) return;
      seen.add(card.id);
      cards.push(card);
    });
    if (cards.length > CAP) cards.length = CAP;
    const next = { v: 1, cards };
    try {
      if (storage) storage.setItem(KEY, JSON.stringify(next));
    } catch (e) {}
    return next;
  }

  function count(storage) {
    return read(storage).cards.length;
  }

  function has(storage, id) {
    const want = cleanId(id);
    if (!want) return false;
    return read(storage).cards.some(card => card.id === want);
  }

  function add(storage, card, now) {
    const nextCard = snapshot(card, now);
    if (!nextCard) return { ok: false, reason: "bad", state: read(storage) };
    const state = read(storage);
    if (state.cards.some(item => item.id === nextCard.id)) {
      return { ok: true, already: true, state };
    }
    if (state.cards.length >= CAP) {
      return { ok: false, needReplace: true, pending: nextCard, state };
    }
    state.cards.push(nextCard);
    return { ok: true, already: false, state: write(storage, state) };
  }

  function replace(storage, oldId, card, now) {
    const want = cleanId(oldId);
    const nextCard = snapshot(card, now);
    const state = read(storage);
    if (!want || !nextCard) return { ok: false, state };
    const index = state.cards.findIndex(item => item.id === want);
    if (index < 0) return { ok: false, state };
    if (state.cards.some(item => item.id === nextCard.id && item.id !== want)) {
      state.cards.splice(index, 1);
      return { ok: true, state: write(storage, state) };
    }
    state.cards[index] = nextCard;
    return { ok: true, state: write(storage, state) };
  }

  function remove(storage, id) {
    const want = cleanId(id);
    const state = read(storage);
    if (!want) return state;
    return write(storage, { v: 1, cards: state.cards.filter(card => card.id !== want) });
  }

  function clear(storage) {
    const previous = read(storage);
    write(storage, blank());
    return previous;
  }

  function restore(storage, previous) {
    return write(storage, previous && previous.cards ? previous : blank());
  }

  function dropOf(moves) {
    const order = ["7d", "30d", "90d"];
    for (let i = 0; i < order.length; i++) {
      const move = moves && moves[order[i]];
      if (!move || typeof move.pct !== "number" || !Number.isFinite(move.pct)) continue;
      return { window: order[i], pct: move.pct, dir: move.dir, shown: move.shown };
    }
    return null;
  }

  function gradeSpread(raw, psa10) {
    const price = cents(raw);
    const grade = cents(psa10);
    if (price == null || grade == null) return null;
    const spread = grade / price;
    if (!Number.isFinite(spread) || spread <= 0) return null;
    return spread;
  }

  function targetGap(price, target) {
    const market = cents(price);
    const goal = cents(target);
    if (market == null || goal == null) return null;
    const gap = Math.round((market - goal) * 100) / 100;
    if (!Number.isFinite(gap)) return null;
    return gap;
  }

  function pickWinner(rows, scoreOf, better) {
    const scored = [];
    (rows || []).forEach(row => {
      if (!row || !row.id) return;
      const score = scoreOf(row);
      if (typeof score !== "number" || !Number.isFinite(score)) return;
      scored.push({ id: row.id, score });
    });
    if (scored.length < 2) return "";
    scored.sort((a, b) => better(a.score, b.score) || a.id.localeCompare(b.id));
    const best = scored[0];
    const tied = scored.filter(item => item.score === best.score);
    if (tied.length !== 1) return "";
    return best.id;
  }

  function bestPicks(rows) {
    const list = Array.isArray(rows) ? rows : [];
    return {
      cheapest: pickWinner(list, row => cents(row.price), (a, b) => a - b),
      drop: pickWinner(list, row => {
        const drop = row.drop;
        if (!drop || drop.dir !== "down" || !(drop.pct < 0) || !Number.isFinite(drop.pct)) return null;
        return drop.pct;
      }, (a, b) => a - b),
      target: pickWinner(list, row => {
        const gap = targetGap(row.price, row.target);
        if (gap == null) return null;
        return Math.abs(gap);
      }, (a, b) => a - b),
      grade: pickWinner(list, row => gradeSpread(row.price, row.psa10), (a, b) => b - a)
    };
  }

  function moveLine(move) {
    if (!move || typeof move.pct !== "number" || !Number.isFinite(move.pct)) return DASH;
    const text = pctText(move.pct, move.dir);
    return text || DASH;
  }

  function gapLine(price, target) {
    const gap = targetGap(price, target);
    if (gap == null) return DASH;
    if (Math.abs(gap) < 0.005) return "At target";
    const money = moneyText(Math.abs(gap));
    if (!money) return DASH;
    return gap > 0 ? money + " above" : money + " under";
  }

  function statusLine(owned, wish) {
    if (owned && wish) return "Owned · wishlist";
    if (owned) return "Owned";
    if (wish) return "Wishlist";
    return "Not saved";
  }

  function missingValue(value) {
    if (value == null) return true;
    if (typeof value === "number") return !Number.isFinite(value);
    if (typeof value !== "string") return true;
    const s = value.trim();
    if (!s) return true;
    return /^(nan|undefined)$/i.test(s);
  }

  function updatedLine(label) {
    if (missingValue(label)) return NO_DATA;
    const text = cleanText(label, 40);
    if (!text) return NO_DATA;
    return text;
  }

  function safeCell(text) {
    if (missingValue(text)) return DASH;
    return String(text).trim();
  }

  return {
    KEY,
    CAP,
    DASH,
    NO_DATA,
    cents,
    moneyText,
    shownMoney,
    pctText,
    snapshot,
    read,
    write,
    count,
    has,
    add,
    replace,
    remove,
    clear,
    restore,
    dropOf,
    gradeSpread,
    targetGap,
    bestPicks,
    moveLine,
    gapLine,
    statusLine,
    updatedLine,
    safeCell
  };
});
