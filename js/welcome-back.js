/* Since you were here: a welcome-back digest from this browser's storage
   and the cached Scrydex file already in memory.
   Loaded as a classic script (window.BinderWelcomeBack) and as CommonJS.
   Persistence is localStorage key bh.lastvisit.v1. Headline prices use
   BinderRawPrice (standard printing). Price-watch hits reuse
   BinderPriceWatch. Second Look drops reuse BinderSecondLook. Daily Drop
   waiting uses BinderDaily.nyDateISO and bh.daily.v1. This module does
   not fetch, and it does not touch the DOM. Missing prices stay hidden:
   never NaN, $0, or the word undefined. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderWelcomeBack = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.lastvisit.v1";
  const GAP_MS = 6 * 60 * 60 * 1000;
  const PRICE_CAP = 80;
  const SET_CAP = 36;
  const CHASE_CAP = 12;
  const LOOK_CAP = 80;
  const WATCH_CAP = 80;
  const JSON_CAP = 18000;
  const MOVER_CAP = 3;
  const RULE = "std2";

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function rawPrice() { return lib("raw-price.js", "BinderRawPrice"); }
  function watchLib() { return lib("price-watch.js", "BinderPriceWatch"); }
  function lookLib() { return lib("second-look.js", "BinderSecondLook"); }
  function dailyLib() { return lib("daily-core.js", "BinderDaily"); }

  function cents(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function finiteTime(value) {
    const n = typeof value === "number" ? value : NaN;
    if (!Number.isFinite(n) || n < 86400000 || n > 4102444800000) return 0;
    return n;
  }

  function cleanId(id) {
    const s = typeof id === "string" ? id.trim() : "";
    return s && s.length <= 80 ? s : "";
  }

  function uniqueIds(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach(item => {
      const id = cleanId(typeof item === "string" ? item : (item && item.id));
      if (!id || seen.has(id)) return;
      seen.add(id);
      out.push(id);
    });
    return out;
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function readJson(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try { return JSON.parse(storage.getItem(key) || "null"); }
    catch (e) { return null; }
  }

  function dayTime(value) {
    const m = String(value || "").match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!m) return 0;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return 0;
    const t = Date.UTC(y, mo - 1, d);
    const check = new Date(t);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return 0;
    return t;
  }

  function moneyText(value) {
    const n = cents(typeof value === "number" ? Math.abs(value) : value);
    if (n == null) return "";
    let text = "";
    try {
      text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
    } catch (e) {
      text = "$" + n.toFixed(2);
    }
    if (!text || /NaN|Infinity|undefined/i.test(text) || /^[^0-9]*0(?:\.00)?$/.test(text)) return "";
    return text;
  }

  function signedMoney(delta) {
    const money = moneyText(delta);
    if (!money) return "";
    if (delta > 0) return "+" + money;
    if (delta < 0) return "−" + money;
    return "";
  }

  function pctText(pct) {
    if (typeof pct !== "number" || !Number.isFinite(pct) || Math.abs(pct) < 0.1) return "";
    const rounded = Math.round(Math.abs(pct) * 10) / 10;
    if (!Number.isFinite(rounded) || rounded < 0.1) return "";
    const whole = Math.abs(rounded - Math.round(rounded)) < 0.001;
    return (whole ? String(Math.round(rounded)) : rounded.toFixed(1)) + "%";
  }

  function cleanText(value, fallback) {
    const s = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (!s || s === "undefined" || s === "NaN") return fallback || "";
    return s.slice(0, 80);
  }

  function wishIdsFrom(storage, wishIds) {
    if (Array.isArray(wishIds)) return uniqueIds(wishIds);
    return uniqueIds(readJson(storage, "binderhuntWish"));
  }

  function ownedIdsFrom(storage, ownedIds) {
    if (ownedIds && typeof ownedIds.forEach === "function" && !Array.isArray(ownedIds)) {
      const out = [];
      ownedIds.forEach(id => { const clean = cleanId(id); if (clean) out.push(clean); });
      return uniqueIds(out);
    }
    if (Array.isArray(ownedIds)) return uniqueIds(ownedIds);
    const raw = readJson(storage, "bh.owned.v1");
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.ids) ? raw.ids : []);
    return uniqueIds(list);
  }

  function finishIds(wishIds, ownedIds) {
    const owned = new Set(ownedIds);
    return wishIds.filter(id => !owned.has(id));
  }

  function headlineOf(rec) {
    const R = rawPrice();
    if (!R || typeof R.headline !== "function" || !rec || rec.missing) return null;
    const quote = R.headline(rec);
    return quote ? cents(quote.price) : null;
  }

  function nameOf(id, cards, fallback) {
    const rec = cards && Object.prototype.hasOwnProperty.call(cards, id) ? cards[id] : null;
    return cleanText(rec && rec.name, "") || cleanText(fallback, "") || id;
  }

  function priceMap(ids, cards, cap) {
    const out = {};
    let n = 0;
    (ids || []).forEach(id => {
      if (n >= cap) return;
      const rec = cards && Object.prototype.hasOwnProperty.call(cards, id) ? cards[id] : null;
      const price = headlineOf(rec);
      if (price == null) return;
      out[id] = price;
      n += 1;
    });
    return out;
  }

  function sumPrices(map) {
    let total = 0;
    let n = 0;
    Object.keys(map || {}).forEach(id => {
      const price = cents(map[id]);
      if (price == null) return;
      total += price;
      n += 1;
    });
    if (!n) return null;
    return cents(total);
  }

  function setCounts(ownedIds) {
    const counts = {};
    (ownedIds || []).forEach(id => {
      const setId = splitId(id).setId;
      if (!setId) return;
      counts[setId] = (counts[setId] || 0) + 1;
    });
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
    const out = {};
    keys.slice(0, SET_CAP).forEach(key => { out[key] = counts[key]; });
    return out;
  }

  function chasePins(storage) {
    const raw = readJson(storage, "bh.chase.v1");
    const pins = raw && raw.v === 1 && Array.isArray(raw.pins) ? raw.pins : [];
    const out = [];
    const seen = new Set();
    pins.forEach(pin => {
      if (!pin || typeof pin !== "object") return;
      const type = pin.type === "artist" || pin.type === "illustrator" ? "artist" : "pokemon";
      const name = cleanText(pin.name || pin.key, "");
      const key = cleanText(pin.key || name, "").toLowerCase();
      if (!name || !key) return;
      const id = type + ":" + key;
      if (seen.has(id) || out.length >= CHASE_CAP) return;
      seen.add(id);
      out.push({ id, type, key, name });
    });
    return out;
  }

  function chaseOwned(pin, ownedIds, cards) {
    let n = 0;
    (ownedIds || []).forEach(id => {
      const rec = cards && cards[id];
      if (!rec) return;
      if (pin.type === "artist") {
        const artist = cleanText(rec.illustrator || rec.artist, "").toLowerCase();
        if (artist && artist === pin.key) n += 1;
        return;
      }
      const name = cleanText(rec.name, "").toLowerCase();
      if (name && name.indexOf(pin.key) !== -1) n += 1;
    });
    return n;
  }

  function chaseCounts(storage, ownedIds, cards) {
    const out = {};
    chasePins(storage).forEach(pin => {
      out[pin.id] = { name: pin.name, owned: chaseOwned(pin, ownedIds, cards) };
    });
    return out;
  }

  function seriesPoints(rec) {
    const R = rawPrice();
    if (!R || typeof R.headline !== "function" || !rec || rec.missing || !Array.isArray(rec.history)) return [];
    const quote = R.headline(rec);
    const variant = quote && quote.variant ? quote.variant : "";
    if (!variant) return [];
    const raw = [];
    rec.history.forEach(row => {
      if (!row || row.v !== variant) return;
      const price = cents(row.m);
      const t = dayTime(row.d);
      if (price == null || !t) return;
      raw.push({ t, value: price });
    });
    raw.sort((a, b) => a.t - b.t);
    const points = [];
    raw.forEach(point => {
      const prev = points[points.length - 1];
      if (prev && prev.t === point.t) points[points.length - 1] = point;
      else points.push(point);
    });
    return points;
  }

  function watchWindowMove(points, days) {
    const H = lib("price-history.js", "BinderPriceHistory");
    if (H && typeof H.windowMove === "function") return H.windowMove(points, days);
    const span = days === 30 ? 30 : 7;
    const minLag = span;
    const maxLag = span === 30 ? 45 : 14;
    if (!points || points.length < 2) return null;
    const last = points[points.length - 1];
    if (!last || !(last.value > 0) || !(last.t > 0)) return null;
    const target = last.t - span * 86400000;
    let prev = null;
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      if (point && point.t <= target && point.value > 0) prev = point;
    }
    if (!prev || !(prev.t > 0) || !(prev.value > 0)) return null;
    const lag = (last.t - prev.t) / 86400000;
    if (!(lag >= minLag && lag <= maxLag)) return null;
    const delta = last.value - prev.value;
    if (!Number.isFinite(delta) || Math.abs(delta) < 0.01) return { baseline: prev.value, latest: last.value, dir: "flat" };
    return {
      baseline: prev.value,
      latest: last.value,
      dir: delta > 0 ? "up" : "down"
    };
  }

  function watchHits(storage, cards, wishIds) {
    const W = watchLib();
    if (!W || typeof W.read !== "function" || typeof W.move !== "function") return [];
    let saved = {};
    try { saved = W.read(storage) || {}; } catch (e) { saved = {}; }
    const wish = new Set(wishIds || []);
    const rows = [];
    Object.keys(saved).forEach(id => {
      if (wish.size && !wish.has(id) && !saved[id]) return;
      const rec = cards && cards[id];
      const points = seriesPoints(rec);
      const stamp = saved[id] || {};
      let move = null;
      try {
        move = W.move({
          points,
          savedPrice: stamp.price != null ? stamp.price : null,
          savedAt: stamp.at,
          windowMove: watchWindowMove
        });
      } catch (e) { move = null; }
      if (!move || (move.dir !== "down" && move.dir !== "up")) return;
      if (!move.money || !move.pctText) return;
      if (/NaN|undefined|\$0/.test(move.money + move.pctText)) return;
      rows.push({
        id,
        name: nameOf(id, cards, ""),
        dir: move.dir,
        money: move.money,
        pctText: move.pctText,
        latest: cents(move.latest),
        delta: move.delta
      });
    });
    const packed = rows.map(row => ({ card: { id: row.id, name: row.name }, move: row, row }));
    const hits = typeof W.dropping === "function" ? W.dropping(packed) : packed.filter(item => item.move && item.move.dir === "down");
    return hits.map(item => item.row).filter(Boolean);
  }

  function lookRows(storage, cards) {
    const L = lookLib();
    if (!L || typeof L.read !== "function") return [];
    let pile = [];
    try { pile = L.read(storage) || []; } catch (e) { pile = []; }
    const lookup = id => headlineOf(cards && cards[id]);
    const decorated = typeof L.decorate === "function" ? L.decorate(pile, lookup) : [];
    const cheaper = typeof L.filterCheaper === "function" ? L.filterCheaper(decorated) : decorated.filter(row => row && row.cheaper);
    return cheaper.filter(row => row && row.id && cents(row.current) != null && cents(row.price) != null);
  }

  function dailyWaiting(storage, now) {
    const D = dailyLib();
    if (!D || typeof D.nyDateISO !== "function") return null;
    const iso = D.nyDateISO(now instanceof Date ? now : new Date(now || Date.now()));
    if (!iso) return null;
    const state = readJson(storage, "bh.daily.v1");
    const days = state && state.days && typeof state.days === "object" ? state.days : {};
    const day = days[iso];
    if (day && day.done) return { waiting: false, iso };
    return { waiting: true, iso };
  }

  function blankSnapshot(at) {
    return {
      v: 1,
      rule: RULE,
      at: at,
      wishTotal: null,
      prices: {},
      sets: {},
      chase: {},
      look: {},
      watch: {}
    };
  }

  function cleanPriceMap(raw, cap) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).forEach(key => {
      if (Object.keys(out).length >= cap) return;
      const id = cleanId(key);
      const price = cents(raw[key]);
      if (!id || price == null) return;
      out[id] = price;
    });
    return out;
  }

  function readSnapshot(storage) {
    const raw = readJson(storage, KEY);
    if (!raw || raw.v !== 1 || typeof raw !== "object") return null;
    const at = finiteTime(raw.at);
    if (!at) return null;
    const wishTotal = raw.wishTotal == null ? null : cents(raw.wishTotal);
    if (raw.wishTotal != null && wishTotal == null) return null;
    const sets = {};
    if (raw.sets && typeof raw.sets === "object" && !Array.isArray(raw.sets)) {
      Object.keys(raw.sets).slice(0, SET_CAP).forEach(key => {
        const n = Math.floor(Number(raw.sets[key]));
        if (key && Number.isFinite(n) && n >= 0) sets[key] = n;
      });
    }
    const chase = {};
    if (raw.chase && typeof raw.chase === "object" && !Array.isArray(raw.chase)) {
      Object.keys(raw.chase).slice(0, CHASE_CAP).forEach(key => {
        const row = raw.chase[key];
        const n = row && typeof row === "object" ? Math.floor(Number(row.owned)) : Math.floor(Number(row));
        if (!key || !Number.isFinite(n) || n < 0) return;
        chase[key] = { name: cleanText(row && row.name, key), owned: n };
      });
    }
    return {
      v: 1,
      rule: raw.rule === RULE ? RULE : "",
      at,
      wishTotal,
      prices: cleanPriceMap(raw.prices, PRICE_CAP),
      sets,
      chase,
      look: cleanPriceMap(raw.look, LOOK_CAP),
      watch: cleanPriceMap(raw.watch, WATCH_CAP),
      dailyIso: typeof raw.dailyIso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.dailyIso) ? raw.dailyIso : ""
    };
  }

  function trimSnapshot(snap) {
    const next = {
      v: 1,
      rule: RULE,
      at: snap.at,
      wishTotal: snap.wishTotal,
      prices: cleanPriceMap(snap.prices, PRICE_CAP),
      sets: snap.sets || {},
      chase: snap.chase || {},
      look: cleanPriceMap(snap.look, LOOK_CAP),
      watch: cleanPriceMap(snap.watch, WATCH_CAP),
      dailyIso: typeof snap.dailyIso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(snap.dailyIso) ? snap.dailyIso : ""
    };
    let text = "";
    try { text = JSON.stringify(next); } catch (e) { return blankSnapshot(snap.at); }
    if (text.length <= JSON_CAP) return next;
    const priceKeys = Object.keys(next.prices);
    while (priceKeys.length && JSON.stringify(next).length > JSON_CAP) {
      const drop = priceKeys.pop();
      delete next.prices[drop];
    }
    return next;
  }

  function writeSnapshot(storage, snap) {
    if (!storage || typeof storage.setItem !== "function" || !snap) return false;
    const at = finiteTime(snap.at);
    if (!at) return false;
    try {
      storage.setItem(KEY, JSON.stringify(trimSnapshot(Object.assign({}, snap, { at }))));
      return true;
    } catch (e) {
      return false;
    }
  }

  function currentState(input) {
    const storage = input && input.storage;
    const cards = input && input.cards && typeof input.cards === "object" ? input.cards : {};
    const wishIds = wishIdsFrom(storage, input && input.wishIds);
    const ownedIds = ownedIdsFrom(storage, input && input.ownedIds);
    const openWish = finishIds(wishIds, ownedIds);
    const prices = priceMap(openWish, cards, PRICE_CAP);
    const look = {};
    lookRows(storage, cards).forEach(row => {
      if (Object.keys(look).length >= LOOK_CAP) return;
      const price = cents(row.current);
      if (price != null) look[row.id] = price;
    });
    const watch = {};
    watchHits(storage, cards, wishIds).forEach(row => {
      if (Object.keys(watch).length >= WATCH_CAP) return;
      if (row.latest != null) watch[row.id] = row.latest;
    });
    return {
      wishIds: openWish,
      ownedIds,
      prices,
      wishTotal: sumPrices(prices),
      sets: setCounts(ownedIds),
      chase: chaseCounts(storage, ownedIds, cards),
      look,
      lookRows: lookRows(storage, cards),
      watchRows: watchHits(storage, cards, wishIds),
      watch,
      daily: dailyWaiting(storage, input && input.now)
    };
  }

  function snapshotFrom(state, at) {
    return trimSnapshot({
      v: 1,
      rule: RULE,
      at,
      wishTotal: state.wishTotal,
      prices: state.prices,
      sets: state.sets,
      chase: state.chase,
      look: state.look,
      watch: state.watch,
      dailyIso: state.daily && state.daily.iso ? state.daily.iso : ""
    });
  }

  function moversSince(prevPrices, nextPrices, cards) {
    const pool = [];
    Object.keys(nextPrices || {}).forEach(id => {
      const before = cents(prevPrices && prevPrices[id]);
      const now = cents(nextPrices[id]);
      if (before == null || now == null) return;
      const delta = Math.round((now - before) * 100) / 100;
      if (!Number.isFinite(delta) || Math.abs(delta) < 0.01) return;
      const pct = before > 0 ? delta / before * 100 : null;
      if (pct == null || !Number.isFinite(pct)) return;
      pool.push({
        id,
        name: nameOf(id, cards, ""),
        before,
        latest: now,
        delta,
        pct: Math.round(Math.abs(pct) * 10) / 10,
        dir: delta > 0 ? "up" : "down"
      });
    });
    pool.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return pool.slice(0, MOVER_CAP);
  }

  function lineOk(text) {
    return !!(text && !/NaN|undefined|Infinity/i.test(text) && !/\$0(?:\.00)?\b/.test(text));
  }

  function digestLines(prev, state, cards) {
    const lines = [];
    if (prev && prev.rule === RULE && prev.wishTotal != null && state.wishTotal != null) {
      const delta = Math.round((state.wishTotal - prev.wishTotal) * 100) / 100;
      if (Number.isFinite(delta) && Math.abs(delta) >= 0.01) {
        const money = moneyText(delta);
        const total = moneyText(state.wishTotal);
        const pct = prev.wishTotal > 0 ? Math.abs(delta) / prev.wishTotal * 100 : null;
        const pctBit = pctText(pct);
        const word = delta > 0 ? "up" : "down";
        const signed = signedMoney(delta);
        if (money && total && signed) {
          let text = "Wishlist " + word + " " + money;
          if (pctBit) text += " (" + pctBit + ")";
          text += ". Now " + total + ".";
          if (lineOk(text)) {
            lines.push({
              kind: "wish",
              href: "value",
              text,
              short: "Wishlist " + word + " " + money,
              detail: signed + (pctBit ? " · " + pctBit : "")
            });
          }
        }
      }
    }

    moversSince(prev && prev.prices, state.prices, cards).forEach(mover => {
      const money = moneyText(mover.delta);
      const pct = pctText(mover.pct);
      const signed = signedMoney(mover.delta);
      if (!money || !signed) return;
      let text = mover.name + " " + (mover.dir === "down" ? "down" : "up") + " " + money;
      if (pct) text += " (" + pct + ")";
      if (!lineOk(text)) return;
      lines.push({
        kind: "mover",
        id: mover.id,
        name: mover.name,
        href: "card",
        text,
        short: mover.name + " " + (mover.dir === "down" ? "down" : "up") + " " + money,
        detail: signed + (pct ? " · " + pct : "")
      });
    });

    const freshWatch = (state.watchRows || []).filter(row => {
      if (!row || !row.id) return false;
      const before = prev && prev.watch ? cents(prev.watch[row.id]) : null;
      if (before == null) return true;
      return row.latest != null && Math.abs(row.latest - before) >= 0.01;
    });
    if (freshWatch.length) {
      const top = freshWatch[0];
      const n = freshWatch.length;
      const label = n === 1 ? "1 price-watch hit" : n + " price-watch hits";
      let text = label;
      if (top && top.name && top.money && top.pctText) {
        text += ": " + top.name + " " + (top.dir === "down" ? "down" : "up") + " " + top.money + " (" + top.pctText + ")";
      }
      if (lineOk(text)) {
        lines.push({ kind: "watch", href: "watch", id: top && top.id, name: top && top.name, text, short: label });
      }
    }

    const freshLook = (state.lookRows || []).filter(row => {
      if (!row || !row.id) return false;
      const before = prev && prev.look ? cents(prev.look[row.id]) : null;
      const now = cents(row.current);
      if (now == null) return false;
      if (before == null) return true;
      return now < before - 0.001;
    });
    if (freshLook.length) {
      const top = freshLook[0];
      const L = lookLib();
      const label = L && typeof L.cheaperLabel === "function"
        ? L.cheaperLabel(freshLook.length)
        : (freshLook.length === 1 ? "1 got cheaper" : freshLook.length + " got cheaper");
      let text = "Second Look: " + (label || (freshLook.length + " got cheaper"));
      if (top && top.name && top.delta && top.delta.money) {
        text += ". " + top.name + " down " + top.delta.money;
      }
      if (lineOk(text)) {
        lines.push({ kind: "look", href: "look", id: top && top.id, name: top && top.name, text, short: "Second Look: " + (label || (freshLook.length + " got cheaper")) });
      }
    }

    const setBits = [];
    Object.keys(state.sets || {}).forEach(setId => {
      const now = state.sets[setId];
      const before = prev && prev.sets && typeof prev.sets[setId] === "number" ? prev.sets[setId] : null;
      if (before == null || !(now > before)) return;
      setBits.push({ setId, gained: now - before, owned: now });
    });
    setBits.sort((a, b) => b.gained - a.gained || a.setId.localeCompare(b.setId));
    if (setBits.length) {
      const top = setBits[0];
      const text = setBits.length === 1
        ? "Set progress: " + top.setId + " gained " + top.gained + (top.gained === 1 ? " card" : " cards")
        : "Set progress: " + setBits.length + " sets grew";
      if (lineOk(text) && top.gained > 0) lines.push({ kind: "set", href: "sets", setId: top.setId, text, short: text });
    }

    const chaseBits = [];
    Object.keys(state.chase || {}).forEach(key => {
      const now = state.chase[key];
      const before = prev && prev.chase ? prev.chase[key] : null;
      if (!now || !before || !(now.owned > before.owned)) return;
      chaseBits.push({ key, name: now.name || key, gained: now.owned - before.owned });
    });
    if (chaseBits.length) {
      const top = chaseBits[0];
      const text = "Chase progress: " + top.name + " gained " + top.gained + (top.gained === 1 ? " card" : " cards");
      if (lineOk(text) && top.gained > 0) lines.push({ kind: "chase", href: "binders", text, short: text });
    }

    if (state.daily && state.daily.waiting) {
      const lastIso = prev && prev.dailyIso;
      const today = state.daily.iso;
      if (!lastIso || lastIso !== today) {
        lines.push({ kind: "daily", href: "daily", text: "A new Daily Drop is waiting.", short: "Daily Drop is waiting." });
      }
    }

    return lines.filter(line => line && lineOk(line.text));
  }

  function quietLine() {
    return "";
  }

  function shortText(line) {
    const text = line && (line.short || line.text) || "";
    return lineOk(text) ? text : "";
  }

  function compact(lines) {
    const list = (Array.isArray(lines) ? lines : []).filter(line => line && lineOk(line.text));
    if (!list.length) return { headline: null, extras: [], rest: [], total: 0 };
    const wishAt = list.findIndex(line => line.kind === "wish");
    const ordered = wishAt > 0 ? [list[wishAt]].concat(list.filter((_, i) => i !== wishAt)) : list.slice();
    const headline = ordered[0];
    const extras = ordered.slice(1, 3);
    const rest = ordered.slice(3);
    return { headline, extras, rest, total: ordered.length, ordered };
  }

  function plan(input) {
    const opts = input || {};
    const storage = opts.storage;
    const now = finiteTime(opts.now) || Date.now();
    const firstVisit = !!opts.firstVisit;
    const onboardBusy = !!opts.onboardBusy;
    const prev = readSnapshot(storage);
    const state = currentState(opts);
    const snap = snapshotFrom(state, now);
    if (state.daily && state.daily.iso) snap.dailyIso = state.daily.iso;

    if (firstVisit || !prev) {
      writeSnapshot(storage, snap);
      const Goals = lib("goals.js", "BinderGoals");
      if (Goals && typeof Goals.rememberDigest === "function") {
        try {
          Goals.rememberDigest(storage, {
            cards: opts.cards || {},
            ownedIds: state.ownedIds,
            wishIds: state.wishIds,
            now: now
          });
        } catch (e) {}
      }
      return { show: false, reason: "first", lines: [], quiet: "", snapshot: snap };
    }
    if (onboardBusy) {
      return { show: false, reason: "onboard", lines: [], quiet: "", snapshot: prev };
    }
    if (now - prev.at < GAP_MS) {
      writeSnapshot(storage, snap);
      return { show: false, reason: "soon", lines: [], quiet: "", snapshot: snap };
    }
    if (prev.rule !== RULE) {
      writeSnapshot(storage, snap);
      return { show: false, reason: "reset", lines: [], quiet: "", snapshot: snap };
    }

    const lines = digestLines(prev, state, opts.cards || {});
    const Goals = lib("goals.js", "BinderGoals");
    if (Goals && typeof Goals.digestLine === "function") {
      try {
        const goalLine = Goals.digestLine(storage, {
          cards: opts.cards || {},
          ownedIds: state.ownedIds,
          wishIds: state.wishIds,
          now: now
        });
        if (goalLine && lineOk(goalLine.text)) lines.push(goalLine);
      } catch (e) {}
    }
    writeSnapshot(storage, snap);
    if (Goals && typeof Goals.rememberDigest === "function") {
      try {
        Goals.rememberDigest(storage, {
          cards: opts.cards || {},
          ownedIds: state.ownedIds,
          wishIds: state.wishIds,
          now: now
        });
      } catch (e) {}
    }
    if (lines.length) {
      return { show: true, reason: "changed", lines, compact: compact(lines), quiet: "", snapshot: snap, wishTotal: state.wishTotal };
    }
    return { show: false, reason: "empty", lines: [], compact: compact([]), quiet: "", snapshot: snap };
  }

  return {
    KEY,
    GAP_MS,
    PRICE_CAP,
    RULE,
    cents,
    moneyText,
    signedMoney,
    pctText,
    readSnapshot,
    writeSnapshot,
    currentState,
    snapshotFrom,
    digestLines,
    quietLine,
    shortText,
    compact,
    dailyWaiting,
    plan
  };
});
