/* 2027 collector goals from data already saved in this browser.
   Loaded as a classic script (window.BinderGoals) and as CommonJS.
   Persistence is localStorage key bh.goals.v1. Progress uses the owned
   collection, set completion, chase pins, collection value, and the
   monthly budget. This module does not fetch, and it does not touch
   the DOM. Missing prices stay hidden: never NaN, $0, or undefined. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderGoals = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.goals.v1";
  const YEAR = 2027;
  const MAX = 3;
  const TYPES = ["set", "chase", "owned", "value", "budget"];
  const OWNED_PRESETS = [25, 50, 100];
  const VALUE_PRESETS = [50, 100, 250, 500, 1000];
  const MAX_OWNED = 9999;
  const MAX_VALUE = 10000000;
  const NO_PRICE = "No price yet";

  let undoBag = null;
  let undoNote = "";
  let undoKind = "";

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function setProgressLib() { return lib("set-progress.js", "BinderSetProgress"); }
  function chaseLib() { return lib("chase.js", "BinderChase"); }
  function valueLib() { return lib("value.js", "BinderValue"); }
  function budgetLib() { return lib("budget.js", "BinderBudget"); }
  function rawPrice() { return lib("raw-price.js", "BinderRawPrice"); }
  function browseLib() { return lib("browse.js", "BinderBrowse"); }

  function cents(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01 || n > MAX_VALUE) return null;
    const rounded = Math.round(n * 100) / 100;
    if (!Number.isFinite(rounded) || rounded < 0.01) return null;
    return rounded;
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

  function compactUnit(amount, unit, suffix) {
    const scaled = amount / unit;
    const rounded = Math.round(scaled * 10) / 10;
    if (!Number.isFinite(rounded) || rounded <= 0) return "";
    const text = Math.abs(rounded - Math.round(rounded)) < 0.001 ? String(Math.round(rounded)) : String(rounded);
    return "$" + text + suffix;
  }

  function compactMoney(value) {
    const n = cents(value);
    if (n == null) return "";
    if (n >= 1000000) return compactUnit(n, 1000000, "M");
    if (n >= 10000) return compactUnit(n, 1000, "k");
    if (n >= 100) return "$" + Math.round(n).toLocaleString("en-US");
    if (Math.abs(n - Math.round(n)) < 0.001) return "$" + String(Math.round(n));
    return "$" + n.toFixed(2);
  }

  function cleanId(id) {
    const s = typeof id === "string" ? id.trim() : "";
    if (!s || s.length > 80) return "";
    return s;
  }

  function cleanText(value, max) {
    const s = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (!s || s === "undefined" || s === "NaN") return "";
    return s.slice(0, max || 80);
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

  function asDate(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value === "number" && Number.isFinite(value)) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date;
    }
    return new Date();
  }

  function monthKey(value) {
    const date = asDate(value);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    if (!Number.isFinite(year) || year < 1970 || month < 1 || month > 12) return "";
    return year + "-" + String(month).padStart(2, "0");
  }

  function pctOf(current, target) {
    if (!(target > 0) || !Number.isFinite(current) || !Number.isFinite(target)) return 0;
    const raw = Math.round((Math.max(0, current) / target) * 100);
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(100, raw));
  }

  function headlineOf(rec) {
    const R = rawPrice();
    if (R && typeof R.headline === "function" && rec && !rec.missing) {
      const quote = R.headline(rec);
      return quote ? cents(quote.price) : null;
    }
    return null;
  }

  function ownedIdsFrom(storage, ownedIds) {
    if (ownedIds && typeof ownedIds.forEach === "function" && !Array.isArray(ownedIds)) {
      const out = [];
      ownedIds.forEach(id => { const clean = cleanId(id); if (clean) out.push(clean); });
      return uniqueIds(out);
    }
    if (Array.isArray(ownedIds)) return uniqueIds(ownedIds);
    let raw = null;
    try { raw = JSON.parse((storage && storage.getItem && storage.getItem("bh.owned.v1")) || "null"); }
    catch (e) { raw = null; }
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.ids) ? raw.ids : []);
    return uniqueIds(list);
  }

  function wishIdsFrom(storage, wishIds) {
    if (Array.isArray(wishIds)) return uniqueIds(wishIds);
    let raw = null;
    try { raw = JSON.parse((storage && storage.getItem && storage.getItem("binderhuntWish")) || "[]"); }
    catch (e) { raw = []; }
    return uniqueIds(raw);
  }

  function blank() {
    return {
      v: 1,
      year: YEAR,
      promptDismissed: false,
      goals: [],
      celebrated: [],
      budgetMonths: {},
      digestProgress: {}
    };
  }

  function cleanGoal(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const type = TYPES.indexOf(raw.type) >= 0 ? raw.type : "";
    if (!type) return null;
    const id = cleanId(raw.id) || "";
    if (!id) return null;
    const createdAt = typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : 0;
    if (type === "set") {
      const setId = cleanId(raw.setId);
      if (!setId) return null;
      return { id, type, setId, setName: cleanText(raw.setName, 80) || setId, createdAt };
    }
    if (type === "chase") {
      const chaseType = raw.chaseType === "artist" || raw.chaseType === "illustrator" ? "artist" : "pokemon";
      const name = cleanText(raw.name || raw.key, 80);
      const key = cleanText(raw.key || name, 80).toLowerCase();
      if (!name || !key) return null;
      return { id, type, chaseType, key, name, createdAt };
    }
    if (type === "owned") {
      const target = Math.floor(Number(raw.target));
      if (!Number.isFinite(target) || target < 1 || target > MAX_OWNED) return null;
      return { id, type, target, createdAt };
    }
    if (type === "value") {
      const target = cents(raw.target);
      if (target == null) return null;
      return { id, type, target, createdAt };
    }
    return { id, type: "budget", createdAt };
  }

  function cleanMonths(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).forEach(key => {
      if (!/^2027-(0[1-9]|1[0-2])$/.test(key)) return;
      out[key] = raw[key] === true;
    });
    return out;
  }

  function cleanDigest(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).slice(0, MAX).forEach(key => {
      const id = cleanId(key);
      const row = raw[key];
      if (!id || !row || typeof row !== "object") return;
      const current = Number(row.current);
      const pct = Number(row.pct);
      out[id] = {
        current: Number.isFinite(current) ? current : 0,
        pct: Number.isFinite(pct) ? Math.max(0, Math.min(100, Math.round(pct))) : 0,
        complete: row.complete === true
      };
    });
    return out;
  }

  function parse(raw) {
    const next = blank();
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.v !== 1) return next;
    next.promptDismissed = raw.promptDismissed === true;
    const seen = new Set();
    (Array.isArray(raw.goals) ? raw.goals : []).forEach(item => {
      if (next.goals.length >= MAX) return;
      const goal = cleanGoal(item);
      if (!goal || seen.has(goal.id)) return;
      seen.add(goal.id);
      next.goals.push(goal);
    });
    const celebrated = [];
    (Array.isArray(raw.celebrated) ? raw.celebrated : []).forEach(id => {
      const clean = cleanId(id);
      if (clean && next.goals.some(goal => goal.id === clean) && celebrated.indexOf(clean) < 0) celebrated.push(clean);
    });
    next.celebrated = celebrated;
    next.budgetMonths = cleanMonths(raw.budgetMonths);
    next.digestProgress = cleanDigest(raw.digestProgress);
    return next;
  }

  function read(storage) {
    if (!storage || typeof storage.getItem !== "function") return blank();
    try {
      const text = storage.getItem(KEY);
      if (text == null || text === "") return blank();
      return parse(JSON.parse(text));
    } catch (e) {
      return blank();
    }
  }

  function payload(state) {
    const clean = parse(state);
    return {
      v: 1,
      year: YEAR,
      promptDismissed: clean.promptDismissed === true,
      goals: clean.goals,
      celebrated: clean.celebrated,
      budgetMonths: clean.budgetMonths,
      digestProgress: clean.digestProgress
    };
  }

  function write(storage, state) {
    if (!storage || typeof storage.setItem !== "function") return blank();
    const next = payload(state);
    try { storage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }

  function rememberUndo(storage, kind, note) {
    undoBag = read(storage);
    undoKind = kind || "";
    undoNote = note || "";
  }

  function takeUndo() {
    const bag = undoBag;
    undoBag = null;
    undoNote = "";
    undoKind = "";
    return bag;
  }

  function peekUndo() {
    return undoBag;
  }

  function peekUndoNote() {
    return undoBag ? undoNote : "";
  }

  function peekUndoKind() {
    return undoBag ? undoKind : "";
  }

  function newId() {
    return "g" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  }

  function addGoal(storage, draft, now) {
    const state = read(storage);
    if (state.goals.length >= MAX) return { ok: false, reason: "full", state };
    const stamp = typeof now === "number" && Number.isFinite(now) ? now : Date.now();
    const goal = cleanGoal(Object.assign({}, draft, { id: cleanId(draft && draft.id) || newId(), createdAt: stamp }));
    if (!goal) return { ok: false, reason: "invalid", state };
    rememberUndo(storage, "add", "Goal added.");
    state.goals.push(goal);
    return { ok: true, goal, state: write(storage, state) };
  }

  function updateGoal(storage, id, draft) {
    const state = read(storage);
    const index = state.goals.findIndex(goal => goal.id === id);
    if (index < 0) return { ok: false, reason: "missing", state };
    const current = state.goals[index];
    const goal = cleanGoal(Object.assign({}, current, draft, { id: current.id, createdAt: current.createdAt }));
    if (!goal) return { ok: false, reason: "invalid", state };
    rememberUndo(storage, "edit", "Goal updated.");
    state.goals[index] = goal;
    state.celebrated = state.celebrated.filter(item => item !== id);
    return { ok: true, goal, state: write(storage, state) };
  }

  function removeGoal(storage, id) {
    const state = read(storage);
    const next = state.goals.filter(goal => goal.id !== id);
    if (next.length === state.goals.length) return { ok: false, reason: "missing", state };
    rememberUndo(storage, "remove", "Goal removed.");
    state.goals = next;
    state.celebrated = state.celebrated.filter(item => item !== id);
    delete state.digestProgress[id];
    return { ok: true, state: write(storage, state) };
  }

  function undo(storage) {
    const kind = undoKind;
    const bag = takeUndo();
    if (!bag) return { ok: false, state: read(storage), kind: "" };
    const note = kind === "add" ? "Goal removed." : "Goal restored.";
    return { ok: true, state: write(storage, bag), kind, note };
  }

  function dismissPrompt(storage) {
    const state = read(storage);
    state.promptDismissed = true;
    return write(storage, state);
  }

  function markCelebrated(storage, id) {
    const state = read(storage);
    const clean = cleanId(id);
    if (!clean || state.celebrated.indexOf(clean) >= 0) return state;
    if (!state.goals.some(goal => goal.id === clean)) return state;
    state.celebrated.push(clean);
    return write(storage, state);
  }

  function isJanuary(now) {
    const date = asDate(now);
    return date.getFullYear() === YEAR && date.getMonth() === 0;
  }

  function shouldShowPrompt(input) {
    const opts = input || {};
    if (!isJanuary(opts.now)) return false;
    if (opts.onboardThisVisit || opts.firstVisit || opts.onboardBusy) return false;
    const state = read(opts.storage);
    if (state.promptDismissed) return false;
    if (state.goals.length) return false;
    return true;
  }

  function setNameOf(setId, names) {
    if (names && names[setId]) return cleanText(names[setId], 80) || setId;
    return setId;
  }

  function cardsForSet(cards, setId) {
    const SP = setProgressLib();
    if (SP && typeof SP.indexCards === "function" && typeof SP.cardsFor === "function") {
      return SP.cardsFor(SP.indexCards(cards), setId);
    }
    const out = [];
    const source = cards && typeof cards === "object" ? cards : {};
    Object.keys(source).forEach(id => {
      if (splitId(id).setId !== setId) return;
      const rec = source[id];
      out.push({ id, name: (rec && rec.name) || "Card", setId, number: splitId(id).number });
    });
    return out;
  }

  function remainingFromMissing(missing, cards) {
    let total = 0;
    let priced = 0;
    (Array.isArray(missing) ? missing : []).forEach(card => {
      const id = card && card.id ? card.id : card;
      const rec = cards && cards[id];
      const price = headlineOf(rec) || cents(card && card.price);
      if (price == null) return;
      total += price;
      priced += 1;
    });
    if (!priced) return { remaining: null, priced: 0, unpriced: (missing || []).length };
    const rounded = Math.round(total * 100) / 100;
    return {
      remaining: rounded >= 0.01 ? rounded : null,
      priced,
      unpriced: Math.max(0, (missing || []).length - priced)
    };
  }

  function cheapestNext(missing, cards) {
    let best = null;
    let fallback = null;
    (Array.isArray(missing) ? missing : []).forEach(card => {
      if (!card || !card.id) return;
      const rec = cards && cards[card.id];
      const price = headlineOf(rec) || cents(card.price);
      const row = {
        id: card.id,
        name: cleanText(card.name, 80) || (rec && rec.name) || "Card",
        setId: card.setId || splitId(card.id).setId,
        number: card.number || splitId(card.id).number,
        price
      };
      if (!fallback) fallback = row;
      if (price == null) return;
      if (!best || price < best.price || (price === best.price && row.name.localeCompare(best.name) < 0)) best = row;
    });
    return best || fallback;
  }

  function chaseCards(goal, cards) {
    const C = chaseLib();
    if (C && typeof C.indexCatalog === "function" && typeof C.cardsFor === "function") {
      const index = C.indexCatalog(cards);
      return C.cardsFor(index, goal.chaseType, goal.name || goal.key);
    }
    const want = cleanText(goal && (goal.name || goal.key), 80).toLowerCase();
    if (!want) return [];
    const B = browseLib();
    const out = [];
    const source = cards && typeof cards === "object" ? cards : {};
    Object.keys(source).forEach(id => {
      const rec = source[id];
      if (!rec || typeof rec !== "object" || rec.missing) return;
      if (goal.chaseType === "artist") {
        const artist = cleanText(rec.illustrator || rec.artist, 80).toLowerCase();
        if (artist && artist === want) out.push({ id, name: rec.name || "Card", price: headlineOf(rec), setId: splitId(id).setId, number: splitId(id).number });
        return;
      }
      const species = B && typeof B.pokemonSpecies === "function" ? String(B.pokemonSpecies(rec.name) || "").toLowerCase() : "";
      const name = cleanText(rec.name, 80).toLowerCase();
      if ((species && species === want) || (name && name.indexOf(want) !== -1)) {
        out.push({ id, name: rec.name || "Card", price: headlineOf(rec), setId: splitId(id).setId, number: splitId(id).number });
      }
    });
    return out;
  }

  function ownedValue(cards, owned) {
    const V = valueLib();
    if (V && typeof V.build === "function") {
      try {
        const built = V.build({ cards, ownedIds: owned, wishIds: [] });
        return built && built.owned ? cents(built.owned.total) : null;
      } catch (e) {}
    }
    let total = 0;
    let any = false;
    (owned || []).forEach(id => {
      const price = headlineOf(cards && cards[id]);
      if (price == null) return;
      total += price;
      any = true;
    });
    if (!any) return null;
    return cents(total);
  }

  function readBudget(storage, now) {
    const B = budgetLib();
    if (B && typeof B.read === "function") {
      try { return B.read(storage, asDate(now)); } catch (e) { return null; }
    }
    if (!storage || typeof storage.getItem !== "function") return null;
    let raw = null;
    try { raw = JSON.parse(storage.getItem("bh.budget.v1") || "null"); }
    catch (e) { return null; }
    if (!raw || typeof raw !== "object") return null;
    const amount = cents(raw.amount);
    const month = typeof raw.month === "string" && /^\d{4}-\d{2}$/.test(raw.month) ? raw.month : "";
    if (amount == null || !month) return null;
    const current = monthKey(now);
    const purchases = [];
    if (month === current) {
      (Array.isArray(raw.purchases) ? raw.purchases : []).forEach(row => {
        const price = cents(row && row.price);
        if (price != null) purchases.push({ id: cleanId(row.id) || "buy", price, date: row.date || "" });
      });
    }
    return { amount, month: current || month, purchases };
  }

  function observeBudget(storage, state, now) {
    const B = budgetLib();
    const budget = readBudget(storage, now);
    if (!budget) return { state, budget: null, on: false, monthsOn: 0, monthsSoFar: 0 };
    const key = monthKey(now);
    let spent = 0;
    if (B && typeof B.spent === "function") spent = B.spent(budget);
    else {
      (budget.purchases || []).forEach(row => {
        const price = cents(row && row.price);
        if (price != null) spent += price;
      });
      spent = Math.round(spent * 100) / 100;
    }
    const amount = cents(budget.amount);
    const on = amount != null && spent != null && spent <= amount + 0.001;
    const left = B && typeof B.remaining === "function" ? B.remaining(budget) : (amount != null && spent != null ? Math.round((amount - spent) * 100) / 100 : null);
    if (key && key.indexOf(String(YEAR) + "-") === 0) {
      if (state.budgetMonths[key] !== on) {
        state.budgetMonths[key] = on;
        write(storage, state);
      }
    }
    const date = asDate(now);
    const monthsSoFar = date.getFullYear() === YEAR ? date.getMonth() + 1 : (date.getFullYear() > YEAR ? 12 : 0);
    let monthsOn = 0;
    Object.keys(state.budgetMonths).forEach(month => {
      if (month.indexOf(String(YEAR) + "-") === 0 && state.budgetMonths[month] === true) monthsOn += 1;
    });
    return { state, budget, on, monthsOn, monthsSoFar, spent, amount, left };
  }

  function titleOf(goal, names) {
    if (!goal) return "Goal";
    if (goal.type === "set") return "Complete " + (goal.setName || setNameOf(goal.setId, names));
    if (goal.type === "chase") return "Finish the " + goal.name + " chase";
    if (goal.type === "owned") return "Own " + goal.target + " cards";
    if (goal.type === "value") {
      const money = compactMoney(goal.target) || moneyText(goal.target);
      return money ? "Reach " + money + " in collection value" : "Collection value target";
    }
    if (goal.type === "budget") return "Stay on budget";
    return "Goal";
  }

  function evaluate(goal, ctx) {
    const input = ctx || {};
    const cards = input.cards && typeof input.cards === "object" ? input.cards : {};
    const owned = ownedIdsFrom(input.storage, input.ownedIds);
    const wish = wishIdsFrom(input.storage, input.wishIds);
    const names = input.setNames && typeof input.setNames === "object" ? input.setNames : {};
    const now = input.now;
    const blankModel = {
      id: goal && goal.id,
      type: goal && goal.type,
      title: titleOf(goal, names),
      current: 0,
      target: 0,
      pct: 0,
      complete: false,
      remainingLine: "",
      progressLabel: "",
      next: null,
      needsBudget: false,
      unit: ""
    };
    if (!goal || TYPES.indexOf(goal.type) < 0) return blankModel;

    if (goal.type === "set") {
      const list = cardsForSet(cards, goal.setId);
      const SP = setProgressLib();
      const prog = SP && typeof SP.progress === "function"
        ? SP.progress(list, owned, wish)
        : { total: list.length, owned: list.filter(card => owned.indexOf(card.id) >= 0).length, missing: list.filter(card => owned.indexOf(card.id) < 0), pct: 0, complete: false };
      const missing = Array.isArray(prog.missing) ? prog.missing : [];
      const remain = remainingFromMissing(missing, cards);
      const setLabel = goal.setName || setNameOf(goal.setId, names);
      const money = moneyText(remain.remaining);
      let remainingLine = "";
      if (prog.complete) remainingLine = setLabel + " is complete.";
      else if (money) remainingLine = money + " to finish " + setLabel;
      else if (missing.length === 1) remainingLine = "1 card left in " + setLabel;
      else if (missing.length) remainingLine = missing.length + " cards left in " + setLabel;
      else remainingLine = "Set list is still loading.";
      const next = prog.complete ? null : cheapestNext(missing, cards);
      return {
        id: goal.id,
        type: "set",
        title: titleOf(goal, names),
        current: prog.owned || 0,
        target: prog.total || 0,
        pct: prog.pct == null ? 0 : prog.pct,
        complete: !!prog.complete && prog.total > 0,
        remainingLine,
        progressLabel: (prog.owned || 0) + " of " + (prog.total || 0) + " owned",
        next,
        needsBudget: false,
        unit: "cards",
        setId: goal.setId,
        setName: setLabel
      };
    }

    if (goal.type === "chase") {
      const list = chaseCards(goal, cards);
      const C = chaseLib();
      const prog = C && typeof C.progress === "function"
        ? C.progress(list, owned, wish)
        : { total: list.length, owned: 0, missingCards: list, pct: 0, complete: false };
      const missing = Array.isArray(prog.missingCards) ? prog.missingCards : [];
      const val = C && typeof C.valuation === "function" ? C.valuation(list, owned, wish) : remainingFromMissing(missing, cards);
      const remainMoney = val && (val.remainingLabel || moneyText(val.remaining));
      let remainingLine = "";
      if (prog.complete && prog.total > 0) remainingLine = goal.name + " chase is complete.";
      else if (remainMoney) remainingLine = remainMoney + " to finish the " + goal.name + " chase";
      else if (prog.missing === 1) remainingLine = "1 card left in the " + goal.name + " chase";
      else if (prog.missing) remainingLine = prog.missing + " cards left in the " + goal.name + " chase";
      else remainingLine = "Chase cards are still loading.";
      const next = prog.complete ? null : cheapestNext(missing, cards);
      return {
        id: goal.id,
        type: "chase",
        title: titleOf(goal, names),
        current: prog.owned || 0,
        target: prog.total || 0,
        pct: prog.pct == null ? 0 : prog.pct,
        complete: !!prog.complete && prog.total > 0,
        remainingLine,
        progressLabel: (prog.owned || 0) + " of " + (prog.total || 0) + " owned",
        next,
        needsBudget: false,
        unit: "cards",
        chaseName: goal.name
      };
    }

    if (goal.type === "owned") {
      const current = owned.length;
      const target = goal.target;
      const left = Math.max(0, target - current);
      const complete = current >= target;
      return {
        id: goal.id,
        type: "owned",
        title: titleOf(goal, names),
        current,
        target,
        pct: pctOf(current, target),
        complete,
        remainingLine: complete ? "You own " + current + " cards." : (left === 1 ? "1 card to go" : left + " cards to go"),
        progressLabel: current + " of " + target + " owned",
        next: null,
        needsBudget: false,
        unit: "cards"
      };
    }

    if (goal.type === "value") {
      let total = null;
      if (typeof input.valueTotal === "number" && Number.isFinite(input.valueTotal) && input.valueTotal >= 0.01) {
        total = cents(input.valueTotal);
      } else {
        total = ownedValue(cards, owned);
      }
      const target = goal.target;
      const current = total == null ? 0 : total;
      const complete = total != null && total + 0.001 >= target;
      const gap = total == null ? target : Math.max(0, Math.round((target - total) * 100) / 100);
      const gapMoney = moneyText(gap);
      const haveMoney = moneyText(total);
      let remainingLine = "";
      if (complete) remainingLine = (haveMoney || compactMoney(target)) + " collection value reached.";
      else if (total == null) remainingLine = "No price yet for this collection.";
      else if (gapMoney) remainingLine = gapMoney + " to reach " + (moneyText(target) || compactMoney(target));
      else remainingLine = "Keep adding priced cards.";
      return {
        id: goal.id,
        type: "value",
        title: titleOf(goal, names),
        current,
        target,
        pct: pctOf(current, target),
        complete,
        remainingLine,
        progressLabel: haveMoney ? haveMoney + " of " + (moneyText(target) || compactMoney(target)) : "No price yet",
        next: null,
        needsBudget: false,
        unit: "value"
      };
    }

    const stored = input.state || read(input.storage);
    const observed = observeBudget(input.storage, stored, now);
    if (!observed.budget) {
      return {
        id: goal.id,
        type: "budget",
        title: titleOf(goal, names),
        current: 0,
        target: 12,
        pct: 0,
        complete: false,
        remainingLine: "Set a monthly budget to track this goal.",
        progressLabel: "No budget yet",
        next: null,
        needsBudget: true,
        unit: "months"
      };
    }
    const monthsOn = observed.monthsOn;
    const monthsSoFar = observed.monthsSoFar || 1;
    const complete = monthsOn >= 12;
    const leftMoney = moneyText(observed.left);
    let remainingLine = "";
    if (complete) remainingLine = "On budget every month this year.";
    else if (observed.on && leftMoney) remainingLine = leftMoney + " left this month";
    else if (observed.on) remainingLine = "On budget this month.";
    else remainingLine = "Over budget this month.";
    const soFar = monthsSoFar === 1 ? "1 month" : monthsSoFar + " months";
    return {
      id: goal.id,
      type: "budget",
      title: titleOf(goal, names),
      current: monthsOn,
      target: 12,
      pct: pctOf(monthsOn, 12),
      complete,
      remainingLine,
      progressLabel: monthsOn + " of " + soFar + " on budget so far this year",
      next: null,
      needsBudget: false,
      unit: "months",
      monthsOn,
      monthsSoFar
    };
  }

  function evaluateAll(ctx) {
    const input = ctx || {};
    const state = read(input.storage);
    return state.goals.map(goal => evaluate(goal, Object.assign({}, input, { state })));
  }

  function digestLine(storage, ctx) {
    const state = read(storage);
    if (!state.goals.length) return null;
    const models = evaluateAll(Object.assign({}, ctx || {}, { storage }));
    const bits = [];
    models.forEach(model => {
      const prev = state.digestProgress[model.id];
      if (!prev) return;
      if (prev.current === model.current && prev.pct === model.pct && prev.complete === model.complete) return;
      bits.push(model);
    });
    if (!bits.length) return null;
    const top = bits[0];
    let text = "";
    if (top.complete && !((state.digestProgress[top.id] || {}).complete)) {
      text = "2027 goal complete: " + top.title + ".";
    } else if (top.progressLabel) {
      text = "2027 goal: " + top.title + " is now " + top.progressLabel + ".";
    }
    if (!text || /NaN|undefined|\$0(?:\.00)?\b/i.test(text)) return null;
    return {
      kind: "goal",
      href: "value",
      text,
      short: text,
      detail: top.remainingLine && !/NaN|undefined|\$0(?:\.00)?\b/i.test(top.remainingLine) ? top.remainingLine : ""
    };
  }

  function rememberDigest(storage, ctx) {
    const state = read(storage);
    const models = evaluateAll(Object.assign({}, ctx || {}, { storage }));
    const next = {};
    models.forEach(model => {
      next[model.id] = { current: model.current, pct: model.pct, complete: !!model.complete };
    });
    state.digestProgress = next;
    return write(storage, state);
  }

  function listSets(cards, setNames) {
    const names = setNames && typeof setNames === "object" ? setNames : {};
    const seen = new Map();
    Object.keys(names).forEach(id => {
      const setId = cleanId(id);
      if (setId) seen.set(setId, cleanText(names[id], 80) || setId);
    });
    const source = cards && typeof cards === "object" ? cards : {};
    Object.keys(source).forEach(id => {
      const setId = splitId(id).setId;
      if (!setId || seen.has(setId)) return;
      seen.set(setId, setId);
    });
    return [...seen.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  }

  function listSpecies(cards) {
    const C = chaseLib();
    if (C && typeof C.indexCatalog === "function") {
      const index = C.indexCatalog(cards);
      return [...index.bySpecies.values()].map(group => group.name).filter(Boolean).sort((a, b) => a.localeCompare(b));
    }
    const B = browseLib();
    const names = [];
    const seen = new Set();
    const source = cards && typeof cards === "object" ? cards : {};
    Object.keys(source).forEach(id => {
      const rec = source[id];
      const species = B && typeof B.pokemonSpecies === "function" ? B.pokemonSpecies(rec && rec.name) : "";
      const key = String(species || "").toLowerCase();
      if (!species || seen.has(key)) return;
      seen.add(key);
      names.push(species);
    });
    return names.sort((a, b) => a.localeCompare(b));
  }

  function listPins(storage) {
    const C = chaseLib();
    if (C && typeof C.readPins === "function") {
      try { return C.readPins(storage).pins || []; } catch (e) { return []; }
    }
    return [];
  }

  function safeText(value) {
    const text = typeof value === "string" ? value : "";
    if (!text || /NaN|undefined|Infinity/i.test(text) || /\$0(?:\.00)?\b/.test(text)) return "";
    return text;
  }

  return {
    KEY,
    YEAR,
    MAX,
    TYPES,
    OWNED_PRESETS,
    VALUE_PRESETS,
    NO_PRICE,
    cents,
    moneyText,
    compactMoney,
    pctOf,
    blank,
    parse,
    read,
    write,
    addGoal,
    updateGoal,
    removeGoal,
    undo,
    peekUndo,
    peekUndoNote,
    peekUndoKind,
    dismissPrompt,
    markCelebrated,
    isJanuary,
    shouldShowPrompt,
    evaluate,
    evaluateAll,
    digestLine,
    rememberDigest,
    listSets,
    listSpecies,
    listPins,
    titleOf,
    cheapestNext,
    remainingFromMissing,
    safeText,
    ownedIdsFrom
  };
});
