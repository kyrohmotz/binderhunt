/* Collector milestones from data already saved in this browser.
   Loaded as a classic script (window.BinderMilestones) and as CommonJS.
   Progress is counted from the wishlist, owned cards, themed binders,
   set completion, the Pokédex, the Daily streak, collection value,
   an import, and a price watch. It does not fetch anything.

   Seen trophies live in bh.milestones.v1. The first time a group can
   be measured, trophies already earned are marked seen and stay quiet.
   A toast is only for a trophy earned after that. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderMilestones = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.milestones.v1";
  const WISH_TIERS = [10, 50, 100, 250];
  const OWNED_TIERS = [10, 50, 100, 250];
  const DEX_TIERS = [10, 25, 50, 100];
  const DEX_PCTS = [25, 50, 75, 100];
  const STREAK_TIERS = [3, 7, 14, 30];
  const VALUE_TIERS = [25, 100, 500, 1000];
  const SET_PCTS = [25, 50, 75];
  const GROUPS = ["wish", "owned", "binder", "set", "dex", "dexpct", "streak", "value", "import", "watch"];
  const MEDAL = '<svg class="milestone-medal" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="9" r="5.5" fill="#F3EDC8" stroke="#1F1F1E" stroke-width="1.6"/><path d="M8.2 14.2 6.4 22l5.6-2.8L17.6 22l-1.8-7.8" fill="#F6C9C9" stroke="#1F1F1E" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  function finitePrice(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function sumPrices(list) {
    let total = 0;
    let any = false;
    (Array.isArray(list) ? list : []).forEach(item => {
      if (item && typeof item === "object" && item.priced === false) return;
      const raw = item && typeof item === "object"
        ? (item.latest != null ? item.latest : item.price != null ? item.price : item.m)
        : item;
      const price = finitePrice(raw);
      if (price == null) return;
      total += price;
      any = true;
    });
    if (!any) return 0;
    const rounded = Math.round(total * 100) / 100;
    return rounded >= 0.01 ? rounded : 0;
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

  function countOf(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  }

  function hasOwn(obj, key) {
    return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
  }

  function readJson(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try {
      return JSON.parse(storage.getItem(key) || "null");
    } catch (e) {
      return null;
    }
  }

  function blankBoot() {
    const boot = {};
    GROUPS.forEach(key => { boot[key] = false; });
    return boot;
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function ariaNum(value, max) {
    const n = Number(value);
    const cap = Number(max);
    if (!Number.isFinite(n) || n <= 0) return 0;
    const rounded = Math.round(n);
    if (!Number.isFinite(rounded) || rounded < 0) return 0;
    if (Number.isFinite(cap) && cap > 0) return Math.min(cap, rounded);
    return rounded;
  }

  function barPct(current, goal) {
    const c = Number(current);
    const g = Number(goal);
    if (!Number.isFinite(c) || !Number.isFinite(g) || g <= 0 || c <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((c / g) * 1000) / 10));
  }

  function moneyLabel(current, goal) {
    const price = finitePrice(current);
    if (price == null) return "0 of " + goal + " dollars";
    return "$" + price.toFixed(2) + " of $" + goal;
  }

  function needCount(total, mark) {
    const all = countOf(total);
    const pct = countOf(mark);
    let need = 0;
    while (need < all && need * 100 < pct * all) need += 1;
    return need;
  }

  function setStats(cards, ownedIds, wishIds) {
    const SP = lib("set-progress.js", "BinderSetProgress");
    if (!SP || !cards || typeof cards !== "object") return null;
    return safe(() => {
      const index = SP.indexCards(cards);
      let best = 0;
      let complete = false;
      if (index && index.bySet && typeof index.bySet.forEach === "function") {
        index.bySet.forEach(list => {
          const model = SP.progress(list, ownedIds, wishIds);
          if (!model || model.pct == null || !Number.isFinite(model.pct)) return;
          if (model.owned >= 1 && model.pct > best) best = model.pct;
          if (model.complete && model.total > 0) complete = true;
        });
      }
      return { bestPct: best, complete: complete };
    }, null);
  }

  function dexStats(entries, ownedIds, wishIds) {
    const Dex = lib("dex.js", "BinderDex");
    if (!Dex || !Array.isArray(entries)) return null;
    return safe(() => {
      const model = Dex.collection(entries, ownedIds, wishIds || []);
      const owned = model && model.overall ? countOf(model.overall.owned) : 0;
      const total = model && model.overall ? countOf(model.overall.total) : 0;
      const marks = total > 0 ? Dex.marksReached(owned, total).slice() : [];
      return { owned: owned, total: total, marks: marks };
    }, null);
  }

  function nameCount(names) {
    const bag = new Set();
    (Array.isArray(names) ? names : []).forEach(name => {
      const clean = String(name == null ? "" : name).replace(/\s+/g, " ").trim().toLowerCase();
      if (clean) bag.add(clean);
    });
    return bag.size;
  }

  function streakStats(daily, today) {
    const state = daily && typeof daily === "object" ? daily : {};
    const Daily = lib("daily-core.js", "BinderDaily");
    const best = Number.isFinite(Number(state.best)) ? Number(state.best) : 0;
    const current = Number.isFinite(Number(state.current)) ? Number(state.current) : 0;
    if (Daily && today) {
      const vis = safe(() => Daily.visibleStreak(state, today), null);
      if (vis) return Math.max(0, countOf(vis.best), countOf(vis.current));
    }
    return Math.max(0, countOf(best), countOf(current));
  }

  function valueFromCards(cards, ownedIds) {
    const Value = lib("value.js", "BinderValue");
    if (!Value || !cards) return null;
    return safe(() => {
      const portfolio = Value.build({ cards: cards, ownedIds: ownedIds, wishIds: [] });
      return finitePrice(portfolio && portfolio.owned && portfolio.owned.total) || 0;
    }, null);
  }

  function themedCount(binders) {
    const Themes = lib("themed-binders.js", "BinderThemes");
    let n = 0;
    (Array.isArray(binders) ? binders : []).forEach(binder => {
      let theme = binder && binder.theme;
      if (Themes && Themes.themeOf) theme = safe(() => Themes.themeOf(binder), theme);
      if (!theme || typeof theme !== "object") return;
      if (theme.kind === "set" || theme.kind === "type" || theme.kind === "pokemon") n += 1;
    });
    return n;
  }

  function importDone(raw) {
    const Import = lib("import-csv.js", "BinderImport");
    if (Import && Import.readUndo && raw && raw.getItem) {
      const record = safe(() => Import.readUndo(raw), null);
      return !!(record && record.ids && record.ids.length);
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    if (raw.v !== 1) return false;
    if (raw.dest !== "owned" && raw.dest !== "wish") return false;
    return Array.isArray(raw.ids) && raw.ids.some(id => typeof id === "string" && id && id.length <= 80);
  }

  function watchCount(cards) {
    if (!cards || typeof cards !== "object" || Array.isArray(cards)) return 0;
    let n = 0;
    Object.keys(cards).forEach(key => {
      const id = cleanId(key);
      const rec = cards[key];
      if (!id || !rec || typeof rec !== "object" || Array.isArray(rec)) return;
      const at = typeof rec.at === "number" ? rec.at : NaN;
      if (!Number.isFinite(at) || at < 86400000) return;
      n += 1;
    });
    return n;
  }

  function watchFromStorage(storage) {
    const Watch = lib("price-watch.js", "BinderPriceWatch");
    if (Watch && Watch.read && storage) {
      const rows = safe(() => Watch.read(storage), null);
      if (rows && typeof rows === "object") return rows;
    }
    const raw = readJson(storage, "bh.pricewatch.v1");
    return raw && raw.cards && typeof raw.cards === "object" && !Array.isArray(raw.cards) ? raw.cards : {};
  }

  function bindersFromStorage(storage) {
    const raw = readJson(storage, "bh.binders.v1");
    const Themes = lib("themed-binders.js", "BinderThemes");
    if (Themes && Themes.normalizeState) {
      const state = safe(() => Themes.normalizeState(raw), null);
      if (state && Array.isArray(state.binders)) return state.binders;
    }
    return raw && Array.isArray(raw.binders) ? raw.binders : [];
  }

  function idsFromWish(raw) {
    return uniqueIds(Array.isArray(raw) ? raw : []);
  }

  function idsFromOwned(raw) {
    if (Array.isArray(raw)) return uniqueIds(raw);
    if (raw && typeof raw === "object" && Array.isArray(raw.ids)) return uniqueIds(raw.ids);
    return [];
  }

  function pushTier(items, spec) {
    const known = spec.known !== false;
    const current = countOf(spec.current);
    const goal = countOf(spec.goal);
    items.push({
      id: spec.id,
      group: spec.group,
      tier: spec.tier,
      order: spec.order,
      emoji: spec.emoji,
      title: spec.title,
      cheer: spec.cheer,
      done: spec.done || spec.cheer || spec.label,
      known: known,
      earned: known && spec.earned === true,
      current: known ? current : 0,
      goal: goal > 0 ? goal : 1,
      label: spec.label
    });
  }

  function evaluate(input) {
    const src = input && typeof input === "object" ? input : {};
    const ownedIds = uniqueIds(src.ownedIds || []);
    const wishIds = uniqueIds(src.wishIds || []);
    const measures = {
      wish: null,
      owned: null,
      themed: null,
      setPct: null,
      setComplete: null,
      dexOwned: null,
      dexTotal: null,
      dexMarks: null,
      streak: null,
      value: null,
      imported: null,
      watches: null
    };

    if (src.wishCount != null) measures.wish = countOf(src.wishCount);
    else if (Array.isArray(src.wishIds)) measures.wish = wishIds.length;

    if (src.ownedCount != null) measures.owned = countOf(src.ownedCount);
    else if (Array.isArray(src.ownedIds)) measures.owned = ownedIds.length;

    if (src.themedCount != null) measures.themed = countOf(src.themedCount);
    else if (Array.isArray(src.binders)) measures.themed = themedCount(src.binders);

    if (src.cards && typeof src.cards === "object") {
      const sets = setStats(src.cards, ownedIds.length ? ownedIds : (src.ownedIds || []), wishIds.length ? wishIds : (src.wishIds || []));
      if (sets) {
        measures.setPct = sets.bestPct;
        measures.setComplete = sets.complete;
      }
      if (!hasOwn(src, "valueTotal") && !Array.isArray(src.valuePrices)) {
        const total = valueFromCards(src.cards, ownedIds.length ? ownedIds : (src.ownedIds || []));
        if (total != null) measures.value = total;
      }
    }
    if (measures.setPct == null && (src.setPct != null || src.setComplete != null)) {
      const pct = Number(src.setPct);
      measures.setPct = Number.isFinite(pct) ? Math.max(0, Math.min(100, Math.round(pct))) : 0;
      measures.setComplete = src.setComplete === true || measures.setPct >= 100;
    }

    if (Array.isArray(src.dexEntries)) {
      const dex = dexStats(src.dexEntries, ownedIds, wishIds);
      if (dex) {
        measures.dexOwned = dex.owned;
        measures.dexTotal = dex.total;
        measures.dexMarks = dex.marks;
      }
    } else if (Array.isArray(src.speciesNames) || src.dexOwned != null) {
      const owned = Array.isArray(src.speciesNames) ? nameCount(src.speciesNames) : countOf(src.dexOwned);
      const total = src.dexTotal != null ? countOf(src.dexTotal) : 0;
      const Dex = total > 0 ? lib("dex.js", "BinderDex") : null;
      const marks = Dex ? safe(() => Dex.marksReached(owned, total).slice(), []) : [];
      measures.dexOwned = owned;
      measures.dexTotal = total;
      measures.dexMarks = total > 0 ? marks : null;
    }

    if (src.daily && typeof src.daily === "object") measures.streak = streakStats(src.daily, src.today || "");
    else if (src.streak != null) measures.streak = countOf(src.streak);

    if (hasOwn(src, "valueTotal") && src.valueTotal != null) measures.value = finitePrice(src.valueTotal) || 0;
    else if (Array.isArray(src.valuePrices)) measures.value = sumPrices(src.valuePrices);

    if (typeof src.imported === "boolean") measures.imported = src.imported;
    else if (hasOwn(src, "importUndo")) measures.imported = importDone(src.importUndo);

    if (src.watchCount != null) measures.watches = countOf(src.watchCount);
    else if (src.watchCards && typeof src.watchCards === "object") measures.watches = watchCount(src.watchCards);

    const items = [];
    let order = 0;
    const nextOrder = () => order++;

    WISH_TIERS.forEach(tier => {
      const current = measures.wish == null ? 0 : measures.wish;
      pushTier(items, {
        id: "wish-" + tier,
        group: "wish",
        tier: tier,
        order: nextOrder(),
        emoji: "💗",
        title: tier + " wished",
        cheer: tier + " on your wishlist",
        done: "Saved " + tier + " cards on your wishlist",
        known: measures.wish != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: current + " of " + tier + " on your wishlist"
      });
    });

    OWNED_TIERS.forEach(tier => {
      const current = measures.owned == null ? 0 : measures.owned;
      pushTier(items, {
        id: "owned-" + tier,
        group: "owned",
        tier: tier,
        order: nextOrder(),
        emoji: "🃏",
        title: tier + " owned",
        cheer: tier + " cards in your hands",
        done: "Marked " + tier + " cards as owned",
        known: measures.owned != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: current + " of " + tier + " cards owned"
      });
    });

    pushTier(items, {
      id: "binder-theme",
      group: "binder",
      tier: 1,
      order: nextOrder(),
      emoji: "📒",
      title: "Themed binder",
      cheer: "A themed binder",
      done: "Created your first themed binder",
      known: measures.themed != null,
      earned: (measures.themed || 0) >= 1,
      current: measures.themed ? 1 : 0,
      goal: 1,
      label: "Create your first themed binder"
    });

    SET_PCTS.forEach(tier => {
      const current = measures.setPct == null ? 0 : measures.setPct;
      const word = tier === 25 ? "A set is a quarter full" : tier === 50 ? "A set is halfway" : "A set is three quarters full";
      pushTier(items, {
        id: "set-" + tier,
        group: "set",
        tier: tier,
        order: nextOrder(),
        emoji: "📘",
        title: "Set " + tier + "%",
        cheer: word,
        done: "A set reached " + tier + "%",
        known: measures.setPct != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: current + " of " + tier + "% on your closest set"
      });
    });

    pushTier(items, {
      id: "set-complete",
      group: "set",
      tier: 100,
      order: nextOrder(),
      emoji: "🏆",
      title: "Set complete",
      cheer: "A whole set is filled in",
      done: "Finished your first set",
      known: measures.setComplete != null,
      earned: measures.setComplete === true,
      current: measures.setComplete ? 1 : 0,
      goal: 1,
      label: "Finish your first set"
    });

    DEX_TIERS.forEach(tier => {
      const current = measures.dexOwned == null ? 0 : measures.dexOwned;
      pushTier(items, {
        id: "dex-" + tier,
        group: "dex",
        tier: tier,
        order: nextOrder(),
        emoji: "🐾",
        title: tier + " species",
        cheer: tier + " species on the shelf",
        done: "Caught " + tier + " species",
        known: measures.dexOwned != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: current + " of " + tier + " species"
      });
    });

    if (measures.dexTotal > 0 && Array.isArray(measures.dexMarks)) {
      DEX_PCTS.forEach(mark => {
        const need = Math.max(1, needCount(measures.dexTotal, mark));
        const current = measures.dexOwned || 0;
        pushTier(items, {
          id: "dex-pct-" + mark,
          group: "dexpct",
          tier: mark,
          order: nextOrder(),
          emoji: "🟡",
          title: "Dex " + mark + "%",
          cheer: mark + "% of the Pokédex",
          done: "Reached " + mark + "% of the Pokédex",
          known: true,
          earned: measures.dexMarks.indexOf(mark) >= 0,
          current: current,
          goal: need,
          label: current + " of " + need + " species for " + mark + "% of the Pokédex"
        });
      });
    }

    STREAK_TIERS.forEach(tier => {
      const current = measures.streak == null ? 0 : measures.streak;
      pushTier(items, {
        id: "streak-" + tier,
        group: "streak",
        tier: tier,
        order: nextOrder(),
        emoji: "🔥",
        title: tier + "-day streak",
        cheer: "A " + tier + "-day streak",
        done: "Reached a " + tier + "-day streak",
        known: measures.streak != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: current + " of " + tier + " day streak"
      });
    });

    VALUE_TIERS.forEach(tier => {
      const current = measures.value == null ? 0 : measures.value;
      pushTier(items, {
        id: "value-" + tier,
        group: "value",
        tier: tier,
        order: nextOrder(),
        emoji: "💰",
        title: "Worth $" + tier,
        cheer: "The collection crossed $" + tier,
        done: "Collection value crossed $" + tier,
        known: measures.value != null,
        earned: current >= tier,
        current: current,
        goal: tier,
        label: moneyLabel(current, tier)
      });
    });

    pushTier(items, {
      id: "import-first",
      group: "import",
      tier: 1,
      order: nextOrder(),
      emoji: "📥",
      title: "First import",
      cheer: "First import",
      done: "Imported a collection",
      known: measures.imported != null,
      earned: measures.imported === true,
      current: measures.imported ? 1 : 0,
      goal: 1,
      label: "Import a collection"
    });

    pushTier(items, {
      id: "watch-first",
      group: "watch",
      tier: 1,
      order: nextOrder(),
      emoji: "👀",
      title: "Price watch",
      cheer: "A price watch",
      done: "Started a price watch",
      known: measures.watches != null,
      earned: (measures.watches || 0) >= 1,
      current: measures.watches ? 1 : 0,
      goal: 1,
      label: "Watch your first price"
    });

    const earned = items.filter(item => item.known && item.earned);
    const next = pickNext(items);
    const pending = measures.setPct == null || measures.dexOwned == null || measures.value == null;
    return { items: items, earned: earned, next: next, measures: measures, pending: pending };
  }

  function pickNext(items) {
    const open = (Array.isArray(items) ? items : []).filter(item => item && item.known && !item.earned);
    if (!open.length) return null;
    const partial = open.filter(item => item.current > 0);
    const pool = partial.length ? partial : open;
    pool.sort((a, b) => {
      const ar = a.goal > 0 ? a.current / a.goal : 0;
      const br = b.goal > 0 ? b.current / b.goal : 0;
      if (br !== ar) return br - ar;
      return a.order - b.order;
    });
    return pool[0];
  }

  /* A later pass that has not seen the price cache yet must not wipe
     trophies the shelf already counted from that cache. Wish, owned,
     binders, streak, import, and watches still come from the new pass. */
  function keepShelf(previous, next) {
    if (!next) return previous || null;
    if (!previous || !previous.measures || !next.measures) return next;
    const prev = previous.measures;
    const now = next.measures;
    const keep = new Set();
    if (prev.value != null && now.value == null) keep.add("value");
    if (prev.setPct != null && now.setPct == null) keep.add("set");
    if (prev.dexOwned != null && now.dexOwned == null) {
      keep.add("dex");
      keep.add("dexpct");
    }
    if (!keep.size) return next;
    const items = [];
    next.items.forEach(item => {
      if (!keep.has(item.group)) items.push(item);
    });
    previous.items.forEach(item => {
      if (keep.has(item.group)) items.push(item);
    });
    items.sort((a, b) => a.order - b.order);
    const measures = {
      wish: now.wish,
      owned: now.owned,
      themed: now.themed,
      setPct: keep.has("set") ? prev.setPct : now.setPct,
      setComplete: keep.has("set") ? prev.setComplete : now.setComplete,
      dexOwned: keep.has("dex") ? prev.dexOwned : now.dexOwned,
      dexTotal: keep.has("dex") ? prev.dexTotal : now.dexTotal,
      dexMarks: keep.has("dex") ? prev.dexMarks : now.dexMarks,
      streak: now.streak,
      value: keep.has("value") ? prev.value : now.value,
      imported: now.imported,
      watches: now.watches
    };
    const earned = items.filter(item => item.known && item.earned);
    const pending = measures.setPct == null || measures.dexOwned == null || measures.value == null;
    return { items: items, earned: earned, next: pickNext(items), measures: measures, pending: pending };
  }

  function readState(storage) {
    const invalid = { ok: false, state: { v: 1, boot: blankBoot(), seen: [] } };
    if (!storage || typeof storage.getItem !== "function") return invalid;
    let raw = null;
    try { raw = JSON.parse(storage.getItem(KEY) || "null"); }
    catch (e) { return invalid; }
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.v !== 1) return invalid;
    if (!raw.boot || typeof raw.boot !== "object" || Array.isArray(raw.boot)) return invalid;
    if (!Array.isArray(raw.seen)) return invalid;
    const boot = blankBoot();
    GROUPS.forEach(key => { boot[key] = raw.boot[key] === true; });
    const seen = [];
    raw.seen.forEach(id => {
      if (typeof id !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(id)) return;
      if (seen.indexOf(id) >= 0) return;
      seen.push(id);
    });
    return { ok: true, state: { v: 1, boot: boot, seen: seen.slice(0, 80) } };
  }

  function writeState(storage, state) {
    const boot = blankBoot();
    GROUPS.forEach(key => { boot[key] = !!(state && state.boot && state.boot[key]); });
    const seen = [];
    ((state && state.seen) || []).forEach(id => {
      if (typeof id !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(id)) return;
      if (seen.indexOf(id) >= 0) return;
      seen.push(id);
    });
    seen.sort();
    const payload = { v: 1, boot: boot, seen: seen.slice(0, 80) };
    if (storage && typeof storage.setItem === "function") {
      try { storage.setItem(KEY, JSON.stringify(payload)); } catch (e) {}
    }
    return payload;
  }

  function reconcile(storage, model) {
    const report = model && Array.isArray(model.items) ? model : evaluate(model);
    const loaded = readState(storage);
    const boot = loaded.ok ? Object.assign(blankBoot(), loaded.state.boot) : blankBoot();
    const seen = new Set(loaded.ok ? loaded.state.seen : []);
    const byGroup = new Map();
    report.items.forEach(item => {
      if (!item || !item.known) return;
      if (!byGroup.has(item.group)) byGroup.set(item.group, []);
      byGroup.get(item.group).push(item);
    });
    const celebrate = [];
    byGroup.forEach((groupItems, group) => {
      const earned = groupItems.filter(item => item.earned);
      if (!boot[group]) {
        earned.forEach(item => seen.add(item.id));
        boot[group] = true;
        return;
      }
      const fresh = earned.filter(item => !seen.has(item.id));
      fresh.forEach(item => seen.add(item.id));
      if (!fresh.length) return;
      fresh.sort((a, b) => b.tier - a.tier || a.order - b.order);
      celebrate.push(fresh[0]);
    });
    celebrate.sort((a, b) => a.order - b.order);
    const state = writeState(storage, { v: 1, boot: boot, seen: [...seen] });
    return { bootstrapped: !loaded.ok, celebrate: celebrate, state: state, model: report };
  }

  function readSnapshot(storage, extras) {
    const extra = extras && typeof extras === "object" ? extras : {};
    const wishIds = Array.isArray(extra.wishIds) ? uniqueIds(extra.wishIds) : idsFromWish(readJson(storage, "binderhuntWish"));
    const ownedIds = Array.isArray(extra.ownedIds) ? uniqueIds(extra.ownedIds) : idsFromOwned(readJson(storage, "bh.owned.v1"));
    const binders = Array.isArray(extra.binders) ? extra.binders : bindersFromStorage(storage);
    const dailyRaw = extra.daily && typeof extra.daily === "object" ? extra.daily : readJson(storage, "bh.daily.v1");
    const daily = dailyRaw && typeof dailyRaw === "object" && !Array.isArray(dailyRaw)
      ? dailyRaw
      : { current: 0, best: 0, lastPlayed: "" };
    let today = typeof extra.today === "string" ? extra.today : "";
    if (!today) {
      const Daily = lib("daily-core.js", "BinderDaily");
      if (Daily && Daily.nyDateISO) today = safe(() => Daily.nyDateISO(new Date()), "");
    }
    const watchCards = extra.watchCards && typeof extra.watchCards === "object"
      ? extra.watchCards
      : watchFromStorage(storage);
    const importUndo = hasOwn(extra, "importUndo") ? extra.importUndo : readJson(storage, "bh.import.undo.v1");
    const snapshot = {
      wishCount: wishIds.length,
      ownedCount: ownedIds.length,
      wishIds: wishIds,
      ownedIds: ownedIds,
      binders: binders,
      daily: daily,
      today: today,
      watchCards: watchCards,
      importUndo: importUndo
    };
    if (extra.cards && typeof extra.cards === "object") snapshot.cards = extra.cards;
    if (Array.isArray(extra.dexEntries)) snapshot.dexEntries = extra.dexEntries;
    if (Array.isArray(extra.speciesNames)) snapshot.speciesNames = extra.speciesNames;
    if (extra.dexTotal != null) snapshot.dexTotal = extra.dexTotal;
    if (Array.isArray(extra.valuePrices)) snapshot.valuePrices = extra.valuePrices;
    if (hasOwn(extra, "valueTotal")) snapshot.valueTotal = extra.valueTotal;
    return evaluate(snapshot);
  }

  function badgeHtml(item) {
    return `<li><span class="milestone-badge"><span class="milestone-emoji" aria-hidden="true">${esc(item.emoji)}</span>${MEDAL}<span class="milestone-name">${esc(item.title)}</span></span></li>`;
  }

  function nextHtml(item) {
    const max = item.goal > 0 ? item.goal : 1;
    const now = ariaNum(Math.min(item.current, max), max);
    const width = barPct(Math.min(item.current, max), max);
    const label = item.label;
    return `<div class="milestone-next"><p class="milestone-kicker" id="milestoneNextKicker">Next up</p><p class="milestone-next-title" id="milestoneNextText"><span class="milestone-emoji" aria-hidden="true">${esc(item.emoji)}</span> ${esc(label)}</p><div class="milestone-track" role="progressbar" tabindex="0" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${esc(String(max))}" aria-valuenow="${esc(String(now))}" aria-valuetext="${esc(label)}"><span class="milestone-fill" style="width:${width}%"></span></div></div>`;
  }

  function markup(model) {
    const earned = model && Array.isArray(model.earned) ? model.earned : [];
    const next = model && model.next;
    const badges = earned.length
      ? `<ul class="milestone-badges" aria-label="Earned milestones">${earned.map(badgeHtml).join("")}</ul>`
      : `<p class="milestone-empty">Your shelf is clear. The first trophy is close.</p>`;
    let goal = `<p class="milestone-done">Every trophy on the shelf is yours.</p>`;
    if (next) goal = nextHtml(next);
    else if (model && model.pending) goal = `<p class="milestone-done">More trophies show up as the rest of your hunt loads.</p>`;
    return `<section class="milestone-shelf" aria-labelledby="milestoneTitle"><div class="milestone-head"><p class="milestone-kicker">Trophy shelf</p><h2 id="milestoneTitle" class="milestone-title">Milestones</h2></div>${badges}${goal}<button type="button" class="milestone-wrapped" data-open-wrapped>Your 2026 Wrapped</button></section>`;
  }

  return {
    KEY: KEY,
    GROUPS: GROUPS,
    WISH_TIERS: WISH_TIERS.slice(),
    OWNED_TIERS: OWNED_TIERS.slice(),
    DEX_TIERS: DEX_TIERS.slice(),
    STREAK_TIERS: STREAK_TIERS.slice(),
    VALUE_TIERS: VALUE_TIERS.slice(),
    finitePrice: finitePrice,
    sumPrices: sumPrices,
    evaluate: evaluate,
    keepShelf: keepShelf,
    reconcile: reconcile,
    readState: readState,
    readSnapshot: readSnapshot,
    markup: markup
  };
});
