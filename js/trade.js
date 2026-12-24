/* Trade Check math and draft state.
   Loaded as a classic script (window.BinderTrade) and as CommonJS.
   Prices come from the cached Scrydex file already in memory: the
   standard-printing headline from BinderRawPrice, plus cached graded
   rows. This module does not fetch Scrydex or TCGdex, and it does not
   touch other storage keys. Corrupt JSON and unknown card IDs are
   ignored. Unpriced cards stay out of every total. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderTrade = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.trade.v1";
  const MAX_UNIT = 50000000;
  const MAX_QTY = 99;
  const MAX_LINES = 40;
  const MAX_RESULTS = 40;
  const PRESETS = [100, 80, 75, 70];
  const FAIR_PCT = 5;

  function rawNumber(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    return Number.isFinite(n) ? n : NaN;
  }

  function cents(value) {
    const n = rawNumber(value);
    if (!Number.isFinite(n) || n < 0.01 || n > MAX_UNIT) return null;
    const rounded = Math.round(n * 100) / 100;
    if (!Number.isFinite(rounded) || rounded < 0.01 || rounded > MAX_UNIT) return null;
    return rounded;
  }

  /* Computed totals are not unit prices. Quantity, vendor credit, and
     cash can push a side past the unit ceiling, so this only rounds to
     cents and rejects non-finite, negative, and sub-cent amounts. */
  function roundMoney(value) {
    const n = rawNumber(value);
    if (!Number.isFinite(n) || n < 0) return null;
    if (n === 0) return 0;
    const rounded = Math.round(n * 100) / 100;
    if (!Number.isFinite(rounded) || rounded < 0.01) return null;
    return rounded;
  }

  function moneyOrZero(value) {
    const n = rawNumber(value);
    if (!Number.isFinite(n) || n < 0) return null;
    if (n === 0) return 0;
    return roundMoney(n);
  }

  function cleanId(id) {
    const s = typeof id === "string" ? id.trim() : "";
    if (!s || s.length > 80 || !/^[a-z0-9._-]+$/i.test(s)) return "";
    return s;
  }

  function cleanName(name) {
    const s = typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "";
    if (!s || s === "undefined" || s === "NaN") return "";
    return s.slice(0, 80);
  }

  function cleanKey(value) {
    const s = typeof value === "string" ? value.trim() : "";
    if (!s || s.length > 80) return "raw";
    if (s === "raw") return "raw";
    if (/^print:[A-Za-z0-9._-]+$/.test(s)) return s;
    if (/^grade:[A-Za-z0-9]+:[A-Za-z0-9.]+:[A-Za-z0-9._-]*$/.test(s)) return s;
    return "raw";
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function rawPrice() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g.BinderRawPrice && g.BinderRawPrice.headline) return g.BinderRawPrice;
    if (typeof require === "function") {
      try { return require("./raw-price.js"); } catch (e) { return null; }
    }
    return null;
  }

  function artLib() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g.BinderArt && g.BinderArt.parts) return g.BinderArt;
    if (typeof require === "function") {
      try { return require("./art.js"); } catch (e) { return null; }
    }
    return null;
  }

  function artFor(id) {
    const lib = artLib();
    const parts = splitId(id);
    if (lib) return lib.parts(parts.setId, parts.number);
    return { image: "", thumb: "", img: "", backup: "", setId: parts.setId, number: parts.number };
  }

  function displayLabel(name) {
    const lib = rawPrice();
    if (lib && lib.displayLabel) return lib.displayLabel(name);
    return String(name || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  }

  function moneyText(n) {
    const amount = roundMoney(typeof n === "number" ? Math.abs(n) : NaN);
    if (amount == null) return "";
    let text = "";
    try {
      text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
    } catch (e) {
      text = "$" + amount.toFixed(2);
    }
    if (!text || /NaN|Infinity/.test(text) || /^[^0-9]*0(?:\.00)?$/.test(text)) return "";
    return text;
  }

  function totalText(n) {
    if (n === 0) return "$0.00";
    return moneyText(n) || "";
  }

  function parseCash(value) {
    if (value == null || value === "") return null;
    const amount = typeof value === "number" ? roundMoney(value) : (() => {
      const text = String(value).replace(/[$,\s]/g, "").trim();
      if (!text || /nan|inf|undefined/i.test(text)) return null;
      return roundMoney(Number(text));
    })();
    return amount != null && amount >= 0.01 ? amount : null;
  }

  function clampQty(value) {
    const n = Math.round(rawNumber(value));
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(MAX_QTY, n);
  }

  function clampTradeIn(value) {
    const n = Math.round(rawNumber(value));
    return PRESETS.indexOf(n) !== -1 ? n : 100;
  }

  function emptyState() {
    return { v: 1, give: [], get: [], giveCash: null, getCash: null, tradeIn: 100 };
  }

  function cleanLine(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = cleanId(raw.id);
    if (!id) return null;
    const line = { id, qty: clampQty(raw.qty), price: cleanKey(raw.price) };
    const name = cleanName(raw.name);
    if (name) line.name = name;
    return line;
  }

  function cleanLines(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach(item => {
      if (out.length >= MAX_LINES) return;
      const line = cleanLine(item);
      if (!line) return;
      const stamp = line.id + "|" + line.price;
      if (seen.has(stamp)) {
        const prev = out.find(row => row.id === line.id && row.price === line.price);
        if (prev) prev.qty = clampQty(prev.qty + line.qty);
        return;
      }
      seen.add(stamp);
      out.push(line);
    });
    return out;
  }

  function cloneState(state) {
    const src = state && typeof state === "object" ? state : emptyState();
    return {
      v: 1,
      give: (src.give || []).map(line => {
        const next = { id: line.id, qty: line.qty, price: line.price };
        if (line.name) next.name = line.name;
        return next;
      }),
      get: (src.get || []).map(line => {
        const next = { id: line.id, qty: line.qty, price: line.price };
        if (line.name) next.name = line.name;
        return next;
      }),
      giveCash: src.giveCash == null ? null : parseCash(src.giveCash),
      getCash: src.getCash == null ? null : parseCash(src.getCash),
      tradeIn: clampTradeIn(src.tradeIn)
    };
  }

  function sanitize(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.v !== 1) return emptyState();
    return {
      v: 1,
      give: cleanLines(raw.give),
      get: cleanLines(raw.get),
      giveCash: parseCash(raw.giveCash),
      getCash: parseCash(raw.getCash),
      tradeIn: clampTradeIn(raw.tradeIn)
    };
  }

  function read(storage) {
    if (!storage || typeof storage.getItem !== "function") return emptyState();
    let raw = null;
    try { raw = JSON.parse(storage.getItem(KEY) || "null"); }
    catch (e) { return emptyState(); }
    return sanitize(raw);
  }

  function write(storage, state) {
    if (!storage || typeof storage.setItem !== "function") return false;
    try {
      storage.setItem(KEY, JSON.stringify(sanitize(state)));
      return true;
    } catch (e) {
      return false;
    }
  }

  function sideOf(state, side) {
    return side === "get" ? "get" : "give";
  }

  function addCard(state, side, id, price, name) {
    const next = cloneState(state);
    const bag = next[sideOf(next, side)];
    const clean = cleanId(id);
    if (!clean) return next;
    const key = cleanKey(price);
    const label = cleanName(name);
    const hit = bag.find(line => line.id === clean && line.price === key);
    if (hit) {
      hit.qty = clampQty(hit.qty + 1);
      if (label && !hit.name) hit.name = label;
      return next;
    }
    if (bag.length >= MAX_LINES) return next;
    const line = { id: clean, qty: 1, price: key };
    if (label) line.name = label;
    bag.push(line);
    return next;
  }

  function removeCard(state, side, index) {
    const next = cloneState(state);
    const bag = next[sideOf(next, side)];
    const i = Math.round(rawNumber(index));
    if (!Number.isFinite(i) || i < 0 || i >= bag.length) return next;
    bag.splice(i, 1);
    return next;
  }

  function setQty(state, side, index, qty) {
    const next = cloneState(state);
    const bag = next[sideOf(next, side)];
    const i = Math.round(rawNumber(index));
    if (!Number.isFinite(i) || i < 0 || i >= bag.length) return next;
    bag[i].qty = clampQty(qty);
    return next;
  }

  function setPrice(state, side, index, price) {
    const next = cloneState(state);
    const bag = next[sideOf(next, side)];
    const i = Math.round(rawNumber(index));
    if (!Number.isFinite(i) || i < 0 || i >= bag.length) return next;
    bag[i].price = cleanKey(price);
    return next;
  }

  function setCash(state, side, amount) {
    const next = cloneState(state);
    const cash = parseCash(amount);
    if (sideOf(next, side) === "get") next.getCash = cash;
    else next.giveCash = cash;
    return next;
  }

  function setTradeIn(state, pct) {
    const next = cloneState(state);
    next.tradeIn = clampTradeIn(pct);
    return next;
  }

  function swap(state) {
    const next = cloneState(state);
    const give = next.give;
    next.give = next.get;
    next.get = give;
    const cash = next.giveCash;
    next.giveCash = next.getCash;
    next.getCash = cash;
    return next;
  }

  function gradeRank(grade) {
    const n = Number(grade);
    return Number.isFinite(n) ? n : -1;
  }

  function companyRank(company) {
    const i = ["PSA", "BGS", "CGC"].indexOf(company);
    return i === -1 ? 50 : i;
  }

  function priceOptions(rec) {
    const options = [];
    const lib = rawPrice();
    const head = lib && rec ? lib.headline(rec) : null;
    options.push({
      key: "raw",
      kind: "raw",
      label: head ? "Raw · " + (head.label || displayLabel(head.variant) || "standard") : "Raw",
      price: head ? cents(head.price) : null
    });
    const prints = lib && rec ? lib.variantLatest(rec) : [];
    prints.forEach(row => {
      if (!row || !row.variant) return;
      if (head && row.variant === head.variant) return;
      const price = cents(row.price);
      if (!price) return;
      options.push({
        key: "print:" + row.variant,
        kind: "print",
        label: displayLabel(row.variant),
        price
      });
    });
    const graded = rec && Array.isArray(rec.graded) ? rec.graded : [];
    const headlineVariant = head && head.variant ? head.variant : "";
    const bags = [];
    graded.forEach(row => {
      if (!row || typeof row !== "object") return;
      const price = cents(row.market);
      const company = typeof row.company === "string" ? row.company.trim() : "";
      const grade = row.grade == null ? "" : String(row.grade).trim();
      const variant = typeof row.variant === "string" ? row.variant.trim() : "";
      if (!price || !company || !grade) return;
      bags.push({ company, grade, variant, price });
    });
    const printings = [...new Set(bags.map(row => row.variant).filter(Boolean))];
    const multiPrint = printings.length > 1;
    bags.sort((a, b) => {
      const aHead = headlineVariant && a.variant === headlineVariant ? 0 : 1;
      const bHead = headlineVariant && b.variant === headlineVariant ? 0 : 1;
      return aHead - bHead
        || displayLabel(a.variant).localeCompare(displayLabel(b.variant))
        || companyRank(a.company) - companyRank(b.company)
        || gradeRank(b.grade) - gradeRank(a.grade)
        || a.variant.localeCompare(b.variant);
    });
    const seen = new Set();
    bags.forEach(row => {
      const stamp = row.company + "|" + row.grade + "|" + row.variant;
      if (seen.has(stamp)) return;
      seen.add(stamp);
      const printingLabel = displayLabel(row.variant);
      const variantBit = row.variant && (multiPrint || row.variant !== headlineVariant) ? " · " + printingLabel : "";
      options.push({
        key: "grade:" + row.company + ":" + row.grade + ":" + row.variant,
        kind: "grade",
        label: row.company + " " + row.grade + variantBit,
        price: row.price,
        printing: row.variant,
        printingLabel
      });
    });
    return options;
  }

  function findOption(options, key) {
    const want = cleanKey(key);
    return (options || []).find(opt => opt.key === want) || (options || []).find(opt => opt.key === "raw") || null;
  }

  function quoteLine(line, rec, meta) {
    const id = cleanId(line && line.id);
    const qty = clampQty(line && line.qty);
    const priceKey = cleanKey(line && line.price);
    const name = cleanName(rec && rec.name) || cleanName(line && line.name) || cleanName(meta && meta.name) || id;
    const parts = splitId(id);
    const options = priceOptions(rec);
    const picked = findOption(options, priceKey);
    const unit = picked && picked.price != null ? cents(picked.price) : null;
    const lineTotal = unit != null ? roundMoney(unit * qty) : null;
    return {
      id,
      name,
      qty,
      price: picked ? picked.key : "raw",
      priceLabel: picked ? picked.label : "Raw",
      options,
      setId: parts.setId,
      number: parts.number,
      setName: cleanName(meta && meta.setName) || parts.setId,
      unit,
      lineTotal,
      priced: unit != null && lineTotal != null,
      art: artFor(id)
    };
  }

  function applyTradeIn(amount, pct) {
    const money = roundMoney(amount);
    const rate = clampTradeIn(pct);
    if (money == null) return null;
    if (rate === 100) return money;
    return roundMoney(money * rate / 100);
  }

  function sideSummary(lines, cash, tradeIn, cards, names) {
    const rows = (lines || []).map(line => {
      const rec = cards && Object.prototype.hasOwnProperty.call(cards, line.id) ? cards[line.id] : null;
      const extra = names && names[line.id] ? names[line.id] : null;
      return quoteLine(line, rec, extra);
    });
    let market = 0;
    let priced = 0;
    let unpriced = 0;
    rows.forEach(row => {
      if (!row.priced || !(row.lineTotal > 0) || !Number.isFinite(row.lineTotal)) {
        unpriced += 1;
        return;
      }
      market += row.lineTotal;
      priced += 1;
    });
    const cardsMarket = priced ? roundMoney(market) : null;
    const credit = cardsMarket != null ? applyTradeIn(cardsMarket, tradeIn) : null;
    const cashAmt = cash == null ? null : parseCash(cash);
    let total = null;
    if (credit != null || cashAmt != null) {
      const sum = (credit || 0) + (cashAmt || 0);
      total = sum === 0 ? 0 : roundMoney(sum);
      if (total == null && sum > 0 && sum < 0.01) total = null;
    } else if (!rows.length && cashAmt == null) {
      total = 0;
    }
    if (total != null && !Number.isFinite(total)) total = null;
    return {
      rows,
      cardsMarket,
      credit,
      cash: cashAmt,
      total,
      priced,
      unpriced,
      tiny: cardsMarket != null && credit == null
    };
  }

  function fairness(giveTotal, getTotal) {
    const give = giveTotal == null ? null : moneyOrZero(giveTotal);
    const get = getTotal == null ? null : moneyOrZero(getTotal);
    if (give == null && get == null) {
      return { kind: "empty", badge: "Add cards to check", delta: null, pct: null, dir: "" };
    }
    if (give == null || get == null) {
      return { kind: "partial", badge: "Need a price to compare", delta: null, pct: null, dir: "" };
    }
    const delta = Math.round((get - give) * 100) / 100;
    if (!Number.isFinite(delta)) {
      return { kind: "partial", badge: "Need a price to compare", delta: null, pct: null, dir: "" };
    }
    const scale = Math.max(give, get);
    const pct = scale >= 0.01 ? Math.round(Math.abs(delta) / scale * 1000) / 10 : 0;
    if (!Number.isFinite(pct)) {
      return { kind: "partial", badge: "Need a price to compare", delta: null, pct: null, dir: "" };
    }
    if (Math.abs(delta) < 0.01 || pct < FAIR_PCT) {
      return { kind: "fair", badge: "Fair trade", delta: 0, pct: 0, dir: "flat" };
    }
    if (delta > 0) {
      return { kind: "favor", badge: "In your favor", delta, pct, dir: "up" };
    }
    return { kind: "over", badge: "You're overpaying", delta, pct, dir: "down" };
  }

  function summarize(state, cards, names) {
    const clean = sanitize(state);
    const give = sideSummary(clean.give, clean.giveCash, clean.tradeIn, cards || {}, names);
    const get = sideSummary(clean.get, clean.getCash, 100, cards || {}, names);
    const blank = !clean.give.length && !clean.get.length && clean.giveCash == null && clean.getCash == null;
    const meter = blank
      ? { kind: "empty", badge: "Add cards to check", delta: null, pct: null, dir: "" }
      : fairness(give.total, get.total);
    return {
      state: clean,
      tradeIn: clean.tradeIn,
      vendor: clean.tradeIn < 100,
      give,
      get,
      meter
    };
  }

  function lineText(row) {
    const qty = row.qty > 1 ? " ×" + row.qty : "";
    const price = row.priced ? moneyText(row.lineTotal) : "Unpriced";
    const grade = row.price && row.price !== "raw" ? " · " + row.priceLabel : "";
    return (row.name || row.id) + qty + grade + " · " + price;
  }

  function summaryText(report) {
    if (!report) return "Trade Check";
    const bits = ["BinderHunt Trade Check"];
    const giveLabel = report.vendor
      ? "You Give (" + report.tradeIn + "% vendor credit)"
      : "You Give (100% even trade)";
    bits.push(giveLabel + ": " + (report.give.total == null ? (report.give.unpriced ? "Unpriced" : "$0.00") : totalText(report.give.total)));
    report.give.rows.forEach(row => bits.push("  " + lineText(row)));
    if (report.give.cash) bits.push("  Cash +" + moneyText(report.give.cash));
    if (report.vendor && report.give.cardsMarket) {
      bits.push("  Market " + moneyText(report.give.cardsMarket) + " → credit " + (moneyText(report.give.credit) || "under one cent"));
    }
    bits.push("You Get: " + (report.get.total == null ? (report.get.unpriced ? "Unpriced" : "$0.00") : totalText(report.get.total)));
    report.get.rows.forEach(row => bits.push("  " + lineText(row)));
    if (report.get.cash) bits.push("  Cash +" + moneyText(report.get.cash));
    if (report.meter.delta != null && report.meter.dir && report.meter.dir !== "flat") {
      const money = moneyText(Math.abs(report.meter.delta));
      const pct = report.meter.pct >= 0.1 ? " (" + report.meter.pct.toFixed(1) + "%)" : "";
      bits.push("Difference: " + money + pct + (report.meter.dir === "up" ? " in your favor" : " overpay"));
    }
    bits.push(report.meter.badge);
    if (report.give.unpriced || report.get.unpriced) {
      bits.push("Unpriced cards stay out of the totals.");
    }
    return bits.join("\n");
  }

  function norm(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().toLowerCase();
  }

  function searchCatalog(cards, query, opts) {
    const bag = cards && typeof cards === "object" ? cards : {};
    const options = opts && typeof opts === "object" ? opts : {};
    const filter = options.filter === "owned" || options.filter === "wish" ? options.filter : "all";
    const owned = options.ownedIds instanceof Set ? options.ownedIds : new Set(options.ownedIds || []);
    const wish = options.wishIds instanceof Set ? options.wishIds : new Set(options.wishIds || []);
    const setNameOf = typeof options.setName === "function" ? options.setName : (id => id);
    const q = norm(query);
    const out = [];
    const ids = Object.keys(bag);
    for (let i = 0; i < ids.length; i++) {
      const id = cleanId(ids[i]);
      if (!id) continue;
      const rec = bag[ids[i]];
      if (!rec || typeof rec !== "object" || rec.missing) continue;
      if (filter === "owned" && !owned.has(id)) continue;
      if (filter === "wish" && !wish.has(id)) continue;
      const name = cleanName(rec.name) || id;
      const parts = splitId(id);
      const setLabel = cleanName(setNameOf(parts.setId)) || parts.setId;
      if (q) {
        const hay = [name, setLabel, parts.setId, parts.number, id].map(norm).join(" ");
        if (hay.indexOf(q) === -1) continue;
      } else if (filter === "all" && !owned.has(id) && !wish.has(id)) {
        continue;
      }
      const head = rawPrice() && rawPrice().headline(rec);
      out.push({
        id,
        name,
        setId: parts.setId,
        setName: setLabel,
        number: parts.number,
        owned: owned.has(id),
        wish: wish.has(id),
        priced: !!(head && cents(head.price)),
        price: head ? cents(head.price) : null,
        art: artFor(id)
      });
    }
    out.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return out.slice(0, MAX_RESULTS);
  }

  function tradeInLabel(pct) {
    const n = clampTradeIn(pct);
    if (n === 100) return "Even trade · 100% of market";
    return "Vendor credit · " + n + "% of what you give";
  }

  return {
    KEY,
    PRESETS,
    FAIR_PCT,
    cents,
    moneyText,
    totalText,
    parseCash,
    emptyState,
    sanitize,
    read,
    write,
    addCard,
    removeCard,
    setQty,
    setPrice,
    setCash,
    setTradeIn,
    swap,
    priceOptions,
    quoteLine,
    applyTradeIn,
    summarize,
    summaryText,
    searchCatalog,
    tradeInLabel,
    splitId,
    artFor,
    clampTradeIn
  };
});
