/* Your 2026 BinderHunt Wrapped.
   A collector year-in-review built only from this browser's storage and
   cached site data (data/scrydex.json, data/price-history.json).
   Loaded as a classic script (window.BinderWrapped) and as CommonJS.
   It does not fetch Scrydex, post anywhere, or invent swipe counts.
   bh.wrapped.v1 starts counting swipes and saves from the moment this
   ships. Empty slides are skipped. Prices under one cent stay unpriced
   and are never shown as NaN or $0. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderWrapped = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.wrapped.v1";
  const YEAR = 2026;
  const NEXT_YEAR = 2027;
  const MAX_SLIDES = 8;
  const INK = "#1F1F1E";
  const INK2 = "#404241";
  const PAPER = "#F8F7EF";
  const BUTTER = "#F3EDC8";
  const ROSE = "#F6C9C9";
  const SAGE = "#E4E7DA";
  const SKY = "#86DEFF";
  const TAN = "#E9D5C0";

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function readJson(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try { return JSON.parse(storage.getItem(key) || "null"); }
    catch (e) { return null; }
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

  function positive(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function moneyText(value) {
    const V = lib("value.js", "BinderValue");
    if (V && typeof V.moneyText === "function") {
      const text = V.moneyText(value);
      if (text && !/NaN|undefined|Infinity/i.test(text) && !/^\$0(?:\.00)?$/.test(text)) return text;
    }
    const n = positive(value);
    if (!n) return "";
    let text = "";
    try {
      text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
    } catch (e) {
      text = "$" + n.toFixed(2);
    }
    if (!text || /NaN|Infinity|undefined/i.test(text) || /^[^0-9]*0(?:\.00)?$/.test(text)) return "";
    return text;
  }

  function whole(value) {
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.floor(n);
  }

  function countWord(n, one, many) {
    const count = whole(n);
    if (!count) return "";
    return count + " " + (count === 1 ? one : many);
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function headlinePrice(rec) {
    const R = lib("raw-price.js", "BinderRawPrice");
    if (R && typeof R.headline === "function") {
      const quote = R.headline(rec);
      return quote ? positive(quote.price) : null;
    }
    const B = lib("browse.js", "BinderBrowse");
    if (B && typeof B.latestPrice === "function") return positive(B.latestPrice(rec));
    const V = lib("value.js", "BinderValue");
    if (V && rec && Array.isArray(rec.history)) {
      let best = null;
      rec.history.forEach(row => {
        const price = row && positive(row.m);
        if (price && (best == null || price < best)) best = price;
      });
      return best;
    }
    return null;
  }

  function cardName(id, rec, stored) {
    const fromRec = rec && typeof rec.name === "string" ? rec.name.replace(/\s+/g, " ").trim() : "";
    if (fromRec && fromRec !== "undefined" && fromRec !== "NaN") return fromRec;
    const fromStored = stored && typeof stored.name === "string" ? stored.name.replace(/\s+/g, " ").trim() : "";
    if (fromStored && fromStored !== "undefined") return fromStored;
    return id || "Card";
  }

  function illustratorOf(rec, stored) {
    const B = lib("browse.js", "BinderBrowse");
    if (B && typeof B.illustratorOf === "function") {
      const name = B.illustratorOf(rec) || B.illustratorOf(stored);
      if (name) return name;
    }
    const raw = (rec && (rec.illustrator || rec.artist)) || (stored && stored.artist) || "";
    return String(raw || "").replace(/\s+/g, " ").trim();
  }

  function speciesOf(name) {
    const B = lib("browse.js", "BinderBrowse");
    if (B && typeof B.pokemonSpecies === "function") return B.pokemonSpecies(name) || "";
    return "";
  }

  function artUrls(card) {
    const A = lib("art.js", "BinderArt");
    if (A && typeof A.chain === "function") {
      try { return A.chain(card) || []; } catch (e) { return []; }
    }
    const urls = [];
    const push = value => {
      if (typeof value === "string" && /^https:\/\//.test(value) && urls.indexOf(value) < 0) urls.push(value);
    };
    if (card) {
      push(card.thumb);
      push(card.img);
    }
    if (A && typeof A.artFor === "function" && card && card.id) {
      const parts = A.artFor(card.id);
      push(parts && parts.thumb);
      push(parts && parts.img);
      push(parts && parts.backup);
    }
    return urls;
  }

  function stubCard(id, rec, stored) {
    const parts = splitId(id);
    const name = cardName(id, rec, stored);
    const card = {
      id: id,
      name: name,
      setId: (stored && stored.setId) || parts.setId,
      number: (stored && stored.number) || parts.number,
      set: (stored && stored.set) || "",
      thumb: (stored && stored.thumb) || "",
      img: (stored && stored.img) || "",
      artist: illustratorOf(rec, stored)
    };
    const urls = artUrls(card);
    if (urls.length) {
      card.thumb = card.thumb || urls[0];
      card.img = card.img || urls[0];
      card.art = urls;
    } else {
      card.art = [];
    }
    const price = headlinePrice(rec);
    if (price) card.price = price;
    return card;
  }

  function wishFrom(storage, extra) {
    if (Array.isArray(extra && extra.wish)) return extra.wish.filter(card => card && cleanId(card.id));
    const raw = readJson(storage, "binderhuntWish");
    return Array.isArray(raw) ? raw.filter(card => card && cleanId(card.id)) : [];
  }

  function ownedFrom(storage, extra) {
    if (Array.isArray(extra && extra.ownedIds)) return uniqueIds(extra.ownedIds);
    const raw = readJson(storage, "bh.owned.v1");
    if (Array.isArray(raw)) return uniqueIds(raw);
    if (raw && Array.isArray(raw.ids)) return uniqueIds(raw.ids);
    if (raw && Array.isArray(raw.cards)) return uniqueIds(raw.cards);
    return [];
  }

  function blankCounter() {
    return { v: 1, year: YEAR, swipes: 0, saves: 0, owns: 0, since: 0 };
  }

  function readCounter(storage) {
    const blank = blankCounter();
    const raw = readJson(storage, KEY);
    if (!raw || raw.v !== 1 || typeof raw !== "object") return blank;
    return {
      v: 1,
      year: YEAR,
      swipes: whole(raw.swipes),
      saves: whole(raw.saves),
      owns: whole(raw.owns),
      since: typeof raw.since === "number" && Number.isFinite(raw.since) && raw.since > 0 ? raw.since : 0
    };
  }

  function writeCounter(storage, state) {
    const payload = {
      v: 1,
      year: YEAR,
      swipes: whole(state && state.swipes),
      saves: whole(state && state.saves),
      owns: whole(state && state.owns),
      since: typeof (state && state.since) === "number" && state.since > 0 ? state.since : Date.now()
    };
    if (storage && typeof storage.setItem === "function") {
      try { storage.setItem(KEY, JSON.stringify(payload)); } catch (e) {}
    }
    return payload;
  }

  function note(storage, kind) {
    if (kind !== "swipe" && kind !== "save" && kind !== "own") return readCounter(storage);
    const current = readCounter(storage);
    if (!current.since) current.since = Date.now();
    if (kind === "swipe") current.swipes += 1;
    if (kind === "save") current.saves += 1;
    if (kind === "own") current.owns += 1;
    return writeCounter(storage, current);
  }

  function yearEvents(storage, year) {
    const raw = readJson(storage, "bh.log.v1");
    const events = raw && Array.isArray(raw.events) ? raw.events : [];
    const prefix = String(year) + "-";
    let saves = 0;
    let owns = 0;
    events.forEach(row => {
      if (!row || typeof row.t !== "string" || row.t.indexOf(prefix) !== 0) return;
      if (row.k === "save") saves += 1;
      if (row.k === "own") owns += 1;
    });
    return { saves: saves, owns: owns };
  }

  function topCount(map) {
    let best = null;
    map.forEach((count, name) => {
      if (!name || !(count > 0)) return;
      if (!best || count > best.count || (count === best.count && name < best.name)) {
        best = { name: name, count: count };
      }
    });
    return best;
  }

  function seriesMove(points) {
    if (!points || points.length < 2) return null;
    const first = points[0];
    const last = points[points.length - 1];
    if (!first || !last || !(first.value >= 0.01) || !(last.value >= 0.01)) return null;
    const delta = Math.round((last.value - first.value) * 100) / 100;
    if (!(delta >= 0.01)) return null;
    const pct = first.value > 0 ? Math.round((delta / first.value) * 1000) / 10 : 0;
    return { baseline: first.value, latest: last.value, delta: delta, pct: pct, from: first.t, to: last.t };
  }

  /* Same headline pick as BinderRawPrice: unlimited / normal / holofoil
     first, then 1st Edition, Shadowless, reverse, cosmos, or cracked-ice
     only when no common printing exists. Oddball rows stay last. */
  function localPrintingTier(name) {
    const key = String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!key || /jumbo|oversize|metal|stamp|signed|autograph|misprint|miscut|error/.test(key)) return 2;
    if (!/normal|holo|foil|reverse|edition|unlimited|shadowless|cosmos|cracked|ereader/.test(key)) return 2;
    if (/firstedition|1stedition|shadowless|reverse|cracked|cosmos|nonereader/.test(key)) return 1;
    if (/unlimited|normal|holo|foil/.test(key)) return 0;
    return 1;
  }

  function localEditionPremium(name) {
    const key = String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!key || localPrintingTier(name) === 2) return false;
    return /firstedition|1stedition|shadowless/.test(key);
  }

  function localHeadlineBeats(next, prev) {
    if (!next || !(next.latest > 0) || !next.variant) return false;
    if (!prev) return true;
    const nextTier = localPrintingTier(next.variant);
    const prevTier = localPrintingTier(prev.variant);
    if (localEditionPremium(next.variant) && prevTier === 0 && next.latest <= prev.latest) return false;
    if (localEditionPremium(prev.variant) && nextTier === 0 && prev.latest <= next.latest) return true;
    if (nextTier !== prevTier) return nextTier < prevTier;
    if (next.latest !== prev.latest) return next.latest < prev.latest;
    const nextPoints = next.points > 0 ? next.points : 0;
    const prevPoints = prev.points > 0 ? prev.points : 0;
    if (nextPoints !== prevPoints) return nextPoints > prevPoints;
    return String(next.variant) < String(prev.variant);
  }

  function headlineBeats(next, prev) {
    const R = lib("raw-price.js", "BinderRawPrice");
    if (R && typeof R.headlineBeats === "function") return R.headlineBeats(next, prev);
    return localHeadlineBeats(next, prev);
  }

  function pickHeadline(rows) {
    let best = null;
    (Array.isArray(rows) ? rows : []).forEach(row => {
      if (!row || !row.variant || !(row.latest >= 0.01)) return;
      const candidate = { variant: row.variant, latest: row.latest, points: row.points > 0 ? row.points : 0 };
      if (headlineBeats(candidate, best)) best = candidate;
    });
    return best;
  }

  function moveForPoints(points, H) {
    const move90 = H && typeof H.windowMove === "function" ? H.windowMove(points, 90) : null;
    if (move90 && move90.dir === "up" && move90.delta >= 0.01) {
      return { baseline: move90.baseline, latest: move90.latest, delta: move90.delta, pct: move90.pct };
    }
    return seriesMove(points);
  }

  function historyMove(id, historyFile, rec) {
    const H = lib("price-history.js", "BinderPriceHistory");
    const packedCards = historyFile && historyFile.cards && typeof historyFile.cards === "object" ? historyFile.cards : null;
    if (H && packedCards && packedCards[id] && typeof packedCards[id] === "object") {
      const variants = packedCards[id];
      const rows = [];
      const pointsByVariant = {};
      Object.keys(variants).forEach(variant => {
        const points = typeof H.unpack === "function" ? H.unpack(variants[variant]) : [];
        if (!points.length) return;
        const last = points[points.length - 1];
        if (!last || !(last.value >= 0.01)) return;
        pointsByVariant[variant] = points;
        rows.push({ variant: variant, latest: last.value, points: points.length });
      });
      const headline = pickHeadline(rows);
      if (headline && pointsByVariant[headline.variant]) {
        const move = moveForPoints(pointsByVariant[headline.variant], H);
        return move ? Object.assign({ variant: headline.variant }, move) : null;
      }
    }
    if (rec && Array.isArray(rec.history) && rec.history.length >= 2) {
      const byVariant = new Map();
      rec.history.forEach(row => {
        if (!row || typeof row.v !== "string") return;
        const price = positive(row.m);
        if (!price) return;
        let list = byVariant.get(row.v);
        if (!list) {
          list = [];
          byVariant.set(row.v, list);
        }
        list.push({ t: 0, value: price });
      });
      const rows = [];
      byVariant.forEach((list, variant) => {
        const last = list[list.length - 1];
        if (last && last.value >= 0.01) rows.push({ variant: variant, latest: last.value, points: list.length });
      });
      const R = lib("raw-price.js", "BinderRawPrice");
      const quoted = R && typeof R.headline === "function" ? R.headline(rec) : null;
      const headline = quoted && quoted.variant ? { variant: quoted.variant } : pickHeadline(rows);
      if (!headline || !byVariant.has(headline.variant)) return null;
      const move = seriesMove(byVariant.get(headline.variant));
      return move ? Object.assign({ variant: headline.variant }, move) : null;
    }
    return null;
  }

  function rarityScore(card) {
    const price = card && positive(card.price);
    return price || 0;
  }

  function collect(input) {
    const extra = input && typeof input === "object" ? input : {};
    const storage = extra.storage || (typeof localStorage !== "undefined" ? localStorage : null);
    const cards = extra.cards && typeof extra.cards === "object" ? extra.cards : {};
    const wish = wishFrom(storage, extra);
    const wishIds = uniqueIds(wish);
    const ownedIds = ownedFrom(storage, extra);
    const ownedSet = new Set(ownedIds);
    const wishById = new Map();
    wish.forEach(card => { if (card && card.id && !wishById.has(card.id)) wishById.set(card.id, card); });
    const historyFile = extra.priceHistory && typeof extra.priceHistory === "object" ? extra.priceHistory : null;
    const counter = extra.counter && extra.counter.v === 1 ? extra.counter : readCounter(storage);
    const logged = yearEvents(storage, YEAR);
    const pwa = readJson(storage, "bh.pwa.v1");
    const lifetimeSwipes = pwa && typeof pwa === "object" ? whole(pwa.swipes) : 0;

    const ownedCards = ownedIds.map(id => stubCard(id, cards[id], wishById.get(id)));
    const wishCards = wishIds.map(id => stubCard(id, cards[id], wishById.get(id)));
    const pool = [];
    const seenPool = new Set();
    ownedCards.concat(wishCards).forEach(card => {
      if (!card || seenPool.has(card.id)) return;
      seenPool.add(card.id);
      pool.push(card);
    });

    const speciesMap = new Map();
    const artistMap = new Map();
    pool.forEach(card => {
      const species = speciesOf(card.name);
      if (species) speciesMap.set(species, (speciesMap.get(species) || 0) + 1);
      if (card.artist) artistMap.set(card.artist, (artistMap.get(card.artist) || 0) + 1);
    });

    let ownedTotal = 0;
    let ownedPriced = 0;
    ownedCards.forEach(card => {
      if (card.price) {
        ownedTotal += card.price;
        ownedPriced += 1;
      }
    });
    ownedTotal = ownedPriced ? Math.round(ownedTotal * 100) / 100 : 0;

    let wishTotal = 0;
    let wishPriced = 0;
    const chase = [];
    wishCards.forEach(card => {
      if (ownedSet.has(card.id)) return;
      if (card.price) {
        wishTotal += card.price;
        wishPriced += 1;
        chase.push(card);
      }
    });
    wishTotal = wishPriced ? Math.round(wishTotal * 100) / 100 : 0;
    chase.sort((a, b) => (b.price - a.price) || a.name.localeCompare(b.name));

    let gainer = null;
    pool.forEach(card => {
      const move = historyMove(card.id, historyFile, cards[card.id]);
      if (!move || !(move.delta >= 0.01)) return;
      if (!gainer || move.delta > gainer.delta) {
        gainer = {
          id: card.id,
          name: card.name,
          card: card,
          delta: move.delta,
          pct: move.pct,
          latest: move.latest,
          baseline: move.baseline
        };
      }
    });

    let jewel = null;
    pool.forEach(card => {
      if (!card.price) return;
      if (!jewel || rarityScore(card) > rarityScore(jewel) || (rarityScore(card) === rarityScore(jewel) && card.name < jewel.name)) {
        jewel = card;
      }
    });

    const ripsRaw = extra.rips || readJson(storage, "bh.rips.v1");
    const rips = ripsRaw && Array.isArray(ripsRaw.rips) ? ripsRaw.rips.filter(row => row && row.setId) : [];
    let bestRip = ripsRaw && ripsRaw.best && ripsRaw.best.id ? ripsRaw.best : null;
    rips.forEach(row => {
      const hit = row.best;
      if (!hit || !hit.id) return;
      const price = positive(hit.price);
      const prev = bestRip ? positive(bestRip.price) : null;
      if (price && (prev == null || price > prev)) bestRip = hit;
      else if (!bestRip) bestRip = hit;
    });
    if (bestRip && bestRip.id) {
      bestRip = stubCard(bestRip.id, cards[bestRip.id], bestRip);
      if (!bestRip.price && ripsRaw && ripsRaw.best) {
        const stored = positive(ripsRaw.best.price);
        if (stored) bestRip.price = stored;
      }
    } else bestRip = null;

    const mileRaw = extra.milestones || readJson(storage, "bh.milestones.v1");
    const seen = mileRaw && Array.isArray(mileRaw.seen) ? mileRaw.seen.filter(id => typeof id === "string" && id) : [];

    const Progress = lib("set-progress.js", "BinderSetProgress");
    const sets = [];
    if (Progress && typeof Progress.indexCards === "function" && Object.keys(cards).length) {
      const index = Progress.indexCards(cards);
      const setIds = new Set();
      ownedIds.concat(wishIds).forEach(id => {
        const setId = splitId(id).setId;
        if (setId) setIds.add(setId);
      });
      setIds.forEach(setId => {
        const list = Progress.cardsFor(index, setId);
        const model = Progress.progress(list, ownedIds, wishIds);
        if (!model || !(model.owned >= 1) || model.pct == null || !Number.isFinite(model.pct)) return;
        const named = extra.setNames && extra.setNames[setId];
        sets.push({
          id: setId,
          name: named || setId,
          owned: model.owned,
          total: model.total,
          pct: model.pct,
          complete: model.complete === true
        });
      });
      sets.sort((a, b) => (b.pct - a.pct) || (b.owned - a.owned) || a.name.localeCompare(b.name));
    }

    const bindersRaw = extra.binders || readJson(storage, "bh.binders.v1");
    const binderCount = bindersRaw && Array.isArray(bindersRaw.binders) ? bindersRaw.binders.filter(b => b && b.id).length : 0;
    const chasePins = extra.chase || readJson(storage, "bh.chase.v1");
    const pinCount = chasePins && Array.isArray(chasePins.pins) ? chasePins.pins.length : 0;
    const targets = extra.targets || readJson(storage, "bh.targets.v1");
    const targetCount = targets && targets.cards && typeof targets.cards === "object" ? Object.keys(targets.cards).length : 0;
    const watch = extra.pricewatch || readJson(storage, "bh.pricewatch.v1");
    const watchCount = watch && watch.cards && typeof watch.cards === "object" ? Object.keys(watch.cards).length : 0;
    const dex = extra.dex || readJson(storage, "bh.dex.v1");
    const dexSeen = dex && Array.isArray(dex.seen) ? dex.seen.length : 0;

    const empty = !ownedIds.length && !wishIds.length && !rips.length && !seen.length && !binderCount && !whole(counter.swipes) && !whole(counter.saves);

    return {
      year: YEAR,
      nextYear: NEXT_YEAR,
      empty: empty,
      wishCount: wishIds.length,
      ownedCount: ownedIds.length,
      wishCards: wishCards,
      ownedCards: ownedCards,
      ownedTotal: ownedPriced ? ownedTotal : null,
      ownedPriced: ownedPriced,
      wishTotal: wishPriced ? wishTotal : null,
      wishPriced: wishPriced,
      gainer: gainer,
      jewel: jewel,
      species: topCount(speciesMap),
      illustrator: topCount(artistMap),
      rips: rips.length,
      bestRip: bestRip,
      milestones: seen,
      sets: sets.slice(0, 3),
      chase: chase.slice(0, 3),
      chaseTotal: wishPriced ? wishTotal : null,
      chaseCount: chase.length,
      counter: counter,
      logged: logged,
      lifetimeSwipes: lifetimeSwipes,
      binderCount: binderCount,
      pinCount: pinCount,
      targetCount: targetCount,
      watchCount: watchCount,
      dexSeen: dexSeen
    };
  }

  function safeText(value) {
    const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (!text) return "";
    if (/NaN|undefined|Infinity/i.test(text)) return "";
    if (/\$0(?:\.00)?\b/.test(text)) return "";
    return text;
  }

  function slide(id, tone, kicker, title, body, extra) {
    const lines = (Array.isArray(body) ? body : []).map(safeText).filter(Boolean);
    return Object.assign({
      id: id,
      tone: tone,
      kicker: safeText(kicker) || "Wrapped",
      title: safeText(title) || "Your year",
      body: lines
    }, extra || {});
  }

  function slidesFrom(model) {
    const data = model && typeof model === "object" ? model : collect({});
    if (data.empty) {
      return [
        slide("hello", "butter", "Two Toads presents", "Your " + YEAR + " BinderHunt Wrapped", [
          "A year of cards, prices, and the binder you are building.",
          "This recap stays in this browser. Nothing is posted."
        ]),
        slide("start", "rose", "A fresh binder", "Your story starts with a swipe", [
          "Swipe right to save a card, then tap Got it! when it is in your hands.",
          "Come back when a few cards have prices. The recap will fill itself in."
        ], { hunt: true })
      ];
    }

    const slides = [
      slide("hello", "butter", "Two Toads presents", "Your " + YEAR + " BinderHunt Wrapped", [
        "Prices first. Then the Pokémon, the packs, and the chase waiting in " + NEXT_YEAR + ".",
        "Everything here was already saved in this browser."
      ])
    ];

    const savedBits = [];
    if (data.ownedCount) savedBits.push(countWord(data.ownedCount, "card in your hands", "cards in your hands"));
    if (data.wishCount) savedBits.push(countWord(data.wishCount, "card on the wishlist", "cards on the wishlist"));
    if (data.logged && data.logged.saves) savedBits.push(countWord(data.logged.saves, "save logged in " + YEAR, "saves logged in " + YEAR));
    if (data.counter && data.counter.swipes) savedBits.push(countWord(data.counter.swipes, "swipe since Wrapped started counting", "swipes since Wrapped started counting"));
    else if (data.lifetimeSwipes) savedBits.push(countWord(data.lifetimeSwipes, "swipe saved in this browser", "swipes saved in this browser"));
    if (data.counter && data.counter.saves) savedBits.push(countWord(data.counter.saves, "save counted for Wrapped", "saves counted for Wrapped"));
    if (savedBits.length) {
      slides.push(slide("saved", "sage", "The hunt", "Cards you kept close", savedBits, {
        stat: data.ownedCount || data.wishCount,
        statLabel: data.ownedCount ? "owned" : "wishlisted"
      }));
    }

    const valueBits = [];
    const ownedMoney = moneyText(data.ownedTotal);
    const wishMoney = moneyText(data.wishTotal);
    if (ownedMoney) valueBits.push("Owned collection " + ownedMoney);
    if (wishMoney) valueBits.push("Wishlist still to find " + wishMoney);
    if (data.gainer && moneyText(data.gainer.delta)) {
      const pct = data.gainer.pct >= 0.1 ? " (" + data.gainer.pct.toFixed(1) + "%)" : "";
      valueBits.push(data.gainer.name + " led the climb, up " + moneyText(data.gainer.delta) + pct);
    }
    if (valueBits.length) {
      slides.push(slide("value", "sky", "Price first", ownedMoney ? ownedMoney : (wishMoney || "Your prices"), valueBits, {
        card: data.gainer && data.gainer.card,
        money: ownedMoney || wishMoney
      }));
    }

    if (data.jewel && moneyText(data.jewel.price)) {
      const where = data.ownedCards.some(card => card.id === data.jewel.id) ? "in your hands" : "on your wishlist";
      slides.push(slide("jewel", "tan", "Crown jewel", data.jewel.name, [
        moneyText(data.jewel.price) + " raw near mint, " + where + ".",
        data.jewel.artist ? "Illustrated by " + data.jewel.artist + "." : "The highest priced card in this recap."
      ], { card: data.jewel, money: moneyText(data.jewel.price) }));
    }

    if (data.chase && data.chase.length && moneyText(data.chaseTotal)) {
      const lines = data.chase.map(card => card.name + " · " + moneyText(card.price));
      lines.push("The priced wishlist adds up to " + moneyText(data.chaseTotal) + ".");
      slides.push(slide("chase", "rose", NEXT_YEAR + " chase", moneyText(data.chaseTotal), lines, {
        card: data.chase[0],
        money: moneyText(data.chaseTotal)
      }));
    }

    if (data.species || data.illustrator) {
      const loveBits = [];
      if (data.species) loveBits.push(data.species.name + " showed up " + countWord(data.species.count, "time", "times") + ".");
      if (data.illustrator) loveBits.push(data.illustrator.name + " painted " + countWord(data.illustrator.count, "card", "cards") + " you kept.");
      slides.push(slide("love", "rose", "Most loved", data.species ? data.species.name : data.illustrator.name, loveBits));
    }

    if (data.sets && data.sets.length) {
      const lines = data.sets.map(row => row.name + " · " + row.owned + " of " + row.total + " · " + row.pct + "%");
      slides.push(slide("sets", "sky", "Closest sets", data.sets[0].name, lines));
    }

    if (data.rips) {
      const ripBits = [countWord(data.rips, "pack ripped, just for fun", "packs ripped, just for fun") + "."];
      if (data.bestRip && data.bestRip.name) {
        const price = moneyText(data.bestRip.price);
        ripBits.push("Best hit: " + data.bestRip.name + (price ? " · " + price : "") + ".");
      }
      slides.push(slide("rips", "butter", "Rip a pack", countWord(data.rips, "pack", "packs"), ripBits, {
        card: data.bestRip && data.bestRip.art && data.bestRip.art.length ? data.bestRip : null
      }));
    }

    if (data.milestones && data.milestones.length) {
      slides.push(slide("milestones", "sage", "Trophy shelf", countWord(data.milestones.length, "milestone", "milestones"), [
        "Unlocked and sitting on your shelf.",
        data.binderCount ? countWord(data.binderCount, "binder saved", "binders saved") + "." : "Keep hunting. The next trophy is close."
      ], { stat: data.milestones.length, statLabel: "unlocked" }));
    }

    const finaleBits = [];
    if (ownedMoney) finaleBits.push("Owned " + ownedMoney);
    if (data.ownedCount) finaleBits.push(countWord(data.ownedCount, "card owned", "cards owned"));
    if (data.wishCount) finaleBits.push(countWord(data.wishCount, "card wished", "cards wished"));
    if (data.species) finaleBits.push("Most loved: " + data.species.name);
    finaleBits.push("Save a picture of this year. BinderHunt never posts it for you.");
    slides.push(slide("finale", "butter", YEAR + " in one card", "Keep this year", finaleBits, {
      save: true,
      card: data.jewel || (data.chase && data.chase[0]) || null,
      money: ownedMoney || wishMoney || ""
    }));

    if (slides.length <= MAX_SLIDES) return slides;
    const keep = [slides[0]];
    const middle = slides.slice(1, -1);
    const last = slides[slides.length - 1];
    const budget = MAX_SLIDES - 2;
    middle.slice(0, budget).forEach(item => keep.push(item));
    keep.push(last);
    return keep;
  }

  function summaryLines(model) {
    const data = model && typeof model === "object" ? model : {};
    const lines = [];
    const ownedMoney = moneyText(data.ownedTotal);
    if (ownedMoney) lines.push({ label: "Owned", value: ownedMoney });
    if (data.ownedCount) lines.push({ label: "Cards owned", value: String(data.ownedCount) });
    if (data.wishCount) lines.push({ label: "Wishlist", value: String(data.wishCount) });
    if (data.species) lines.push({ label: "Most loved", value: data.species.name });
    if (data.jewel && moneyText(data.jewel.price)) lines.push({ label: "Crown jewel", value: data.jewel.name + " · " + moneyText(data.jewel.price) });
    const chaseMoney = moneyText(data.chaseTotal);
    if (chaseMoney) lines.push({ label: NEXT_YEAR + " chase", value: chaseMoney });
    return lines;
  }

  /* ---------- browser UI ---------- */
  let sheet = null;
  let model = null;
  let slides = [];
  let index = 0;
  let returnFocus = null;
  let touchX = 0;
  let touchY = 0;
  let tracking = false;
  let swiped = false;

  function reduceMotion() {
    try {
      const rootEl = document.documentElement;
      if (rootEl.classList.contains("motion-on")) return false;
      if (rootEl.classList.contains("reduce")) return true;
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function toadSvg() {
    return `<svg class="toad" viewBox="0 0 64 40" aria-hidden="true"><ellipse cx="32" cy="28" rx="22" ry="10" fill="#E9D5C0" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="20" cy="16" r="8" fill="#ABB28D" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="44" cy="16" r="8" fill="#ABB28D" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="20" cy="16" r="1.6" fill="#1F1F1E"/><circle cx="44" cy="16" r="1.6" fill="#1F1F1E"/></svg>`;
  }

  function artHtml(card) {
    if (!card) return "";
    const urls = Array.isArray(card.art) && card.art.length ? card.art : artUrls(card);
    if (!urls.length) {
      return `<div class="wrapped-art wrapped-art-fallback">${toadSvg()}<b>${esc(card.name || "Card")}</b></div>`;
    }
    return `<img class="wrapped-art" alt="${esc(card.name || "Card")}" width="180" height="252" src="${esc(urls[0])}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async">`;
  }

  function bindArt(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll("img.wrapped-art").forEach(img => {
      img.addEventListener("error", () => {
        const A = lib("art.js", "BinderArt");
        if (A && typeof A.step === "function" && A.step(img)) return;
        const fallback = document.createElement("div");
        fallback.className = "wrapped-art wrapped-art-fallback";
        fallback.innerHTML = toadSvg() + "<b>" + esc(img.getAttribute("alt") || "Card") + "</b>";
        img.replaceWith(fallback);
      });
    });
  }

  function ensureSheet() {
    if (sheet && sheet.isConnected) return sheet;
    sheet = document.getElementById("wrappedSheet");
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.id = "wrappedSheet";
    sheet.className = "wrapped-sheet";
    sheet.hidden = true;
    sheet.innerHTML = `<div class="wrapped-backdrop" data-wrapped-close tabindex="-1"></div>
      <div class="wrapped-dialog" role="dialog" aria-modal="true" aria-labelledby="wrappedTitle" aria-describedby="wrappedBody">
        <div class="wrapped-top">
          <div class="wrapped-dots" id="wrappedDots" role="tablist" aria-label="Wrapped slides"></div>
          <button type="button" class="wrapped-close" id="wrappedClose">Close</button>
        </div>
        <div class="wrapped-stage" id="wrappedStage"></div>
        <div class="wrapped-nav">
          <button type="button" class="wrapped-back" id="wrappedBack">Back</button>
          <button type="button" class="wrapped-next" id="wrappedNext">Next</button>
        </div>
      </div>`;
    document.body.appendChild(sheet);
    sheet.querySelector("#wrappedClose").onclick = close;
    sheet.querySelector("[data-wrapped-close]").onclick = close;
    sheet.querySelector("#wrappedBack").onclick = () => go(-1);
    sheet.querySelector("#wrappedNext").onclick = () => go(1);
    const stage = sheet.querySelector("#wrappedStage");
    stage.addEventListener("click", event => {
      if (swiped) {
        swiped = false;
        return;
      }
      if (event.target.closest("button, a, input")) return;
      const box = stage.getBoundingClientRect();
      const x = event.clientX - box.left;
      if (x < box.width * 0.28) go(-1);
      else go(1);
    });
    stage.addEventListener("pointerdown", event => {
      tracking = true;
      swiped = false;
      touchX = event.clientX;
      touchY = event.clientY;
    });
    stage.addEventListener("pointerup", event => {
      if (!tracking) return;
      tracking = false;
      const dx = event.clientX - touchX;
      const dy = event.clientY - touchY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      swiped = true;
      if (dx < 0) go(1);
      else go(-1);
    });
    stage.addEventListener("pointercancel", () => { tracking = false; });
    document.addEventListener("keydown", onKey, true);
    return sheet;
  }

  function focusables() {
    if (!sheet) return [];
    return [...sheet.querySelectorAll("button, a[href], input, select, textarea")].filter(el => {
      if (el.disabled || el.hidden || el.tabIndex < 0) return false;
      const style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  function onKey(event) {
    if (!sheet || sheet.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === "Tab") {
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = items.indexOf(document.activeElement) !== -1;
      if (!inside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      event.stopPropagation();
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      go(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      go(-1);
    }
  }

  function paintDots() {
    const host = sheet.querySelector("#wrappedDots");
    host.innerHTML = slides.map((item, i) => `<button type="button" class="wrapped-dot${i === index ? " on" : ""}" role="tab" aria-selected="${i === index ? "true" : "false"}" aria-label="Slide ${i + 1} of ${slides.length}" data-wrapped-dot="${i}"></button>`).join("");
    host.querySelectorAll("[data-wrapped-dot]").forEach(btn => {
      btn.onclick = event => {
        event.stopPropagation();
        index = Number(btn.getAttribute("data-wrapped-dot")) || 0;
        paint();
      };
    });
  }

  function paint() {
    const item = slides[index];
    if (!item) return;
    const stage = sheet.querySelector("#wrappedStage");
    const reduce = reduceMotion();
    stage.className = "wrapped-stage tone-" + item.tone + (reduce ? " reduce" : "");
    const body = (item.body || []).filter(Boolean).map(line => `<p>${esc(line)}</p>`).join("");
    const art = item.card ? artHtml(item.card) : "";
    const save = item.save ? `<button type="button" class="go wrapped-save" id="wrappedSave">Save image</button><p class="wrapped-save-note" id="wrappedSaveNote" role="status"></p>` : "";
    const hunt = item.hunt ? `<button type="button" class="go" id="wrappedHunt">Start swiping</button>` : "";
    const moneyTitle = /^\$/.test(item.title) ? " money" : "";
    stage.innerHTML = `<p class="wrapped-kicker">${esc(item.kicker)}</p>
      <h2 class="wrapped-title${moneyTitle}" id="wrappedTitle">${esc(item.title)}</h2>
      ${art}
      <div class="wrapped-copy" id="wrappedBody">${body}</div>
      ${save}${hunt}`;
    bindArt(stage);
    paintDots();
    const back = sheet.querySelector("#wrappedBack");
    const next = sheet.querySelector("#wrappedNext");
    back.disabled = index <= 0;
    next.textContent = index >= slides.length - 1 ? "Done" : "Next";
    const saveBtn = sheet.querySelector("#wrappedSave");
    if (saveBtn) saveBtn.onclick = event => { event.stopPropagation(); saveImage(); };
    const huntBtn = sheet.querySelector("#wrappedHunt");
    if (huntBtn) huntBtn.onclick = event => {
      event.stopPropagation();
      close();
      if (typeof showTab === "function") showTab("hunt");
    };
    const live = document.getElementById("live");
    if (live) live.textContent = item.title + ". Slide " + (index + 1) + " of " + slides.length + ".";
  }

  function go(dir) {
    if (!slides.length) return;
    if (dir > 0 && index >= slides.length - 1) {
      close();
      return;
    }
    index = Math.max(0, Math.min(slides.length - 1, index + dir));
    paint();
  }

  async function loadCatalog() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (typeof loadScrydex === "function") {
      try { await loadScrydex(); } catch (e) {}
    }
    let cards = {};
    try {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.cards) cards = scrydex.cards;
    } catch (e) { cards = {}; }
    if (!cards || !Object.keys(cards).length) {
      try {
        const res = await fetch("data/scrydex.json", { cache: "no-cache" });
        if (res && res.ok) {
          const file = await res.json();
          cards = file && file.cards ? file.cards : {};
        }
      } catch (e) { cards = {}; }
    }
    let priceHistory = null;
    try {
      if (typeof priceHistoryFile !== "undefined" && priceHistoryFile) priceHistory = priceHistoryFile;
    } catch (e) { priceHistory = null; }
    if (!priceHistory) {
      try {
        if (!g.BinderPriceHistory && typeof loadScript === "function") await loadScript("js/price-history.js");
        const res = await fetch("data/price-history.json", { cache: "no-cache" });
        if (res && res.ok) priceHistory = await res.json();
      } catch (e) { priceHistory = null; }
    }
    if (!g.BinderValue && typeof loadScript === "function") {
      try { await loadScript("js/value.js"); } catch (e) {}
    }
    const setNames = {};
    try {
      if (typeof meta !== "undefined" && meta && Array.isArray(meta.sets)) {
        meta.sets.forEach(set => { if (set && set.id) setNames[set.id] = set.name || set.id; });
      }
    } catch (e) {}
    return { cards: cards, priceHistory: priceHistory, setNames: setNames };
  }

  async function open(opts) {
    if (typeof document === "undefined") return;
    returnFocus = opts && opts.returnFocus && opts.returnFocus.focus ? opts.returnFocus : document.activeElement;
    ensureSheet();
    sheet.hidden = false;
    document.documentElement.classList.add("wrapped-open");
    if (typeof syncInert === "function") syncInert();
    const stage = sheet.querySelector("#wrappedStage");
    stage.innerHTML = `<p class="wrapped-kicker">Two Toads presents</p><h2 class="wrapped-title" id="wrappedTitle">Gathering your year…</h2><div class="wrapped-copy" id="wrappedBody"><p>Reading the cards already saved in this browser.</p></div>`;
    const closeBtn = sheet.querySelector("#wrappedClose");
    if (closeBtn) closeBtn.focus();
    const catalog = await loadCatalog();
    model = collect({
      storage: window.localStorage,
      cards: catalog.cards,
      priceHistory: catalog.priceHistory,
      setNames: catalog.setNames
    });
    slides = slidesFrom(model);
    index = 0;
    paint();
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!sheet) return;
    sheet.hidden = true;
    document.documentElement.classList.remove("wrapped-open");
    if (typeof syncInert === "function") syncInert();
    const back = returnFocus;
    returnFocus = null;
    if (back && typeof back.focus === "function" && document.contains(back)) back.focus();
  }

  function isOpen() {
    return !!(sheet && !sheet.hidden);
  }

  function artCandidates(url) {
    const out = [];
    const push = value => {
      if (typeof value === "string" && /^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io)\//.test(value) && out.indexOf(value) < 0) out.push(value);
    };
    if (typeof url === "string" && /\/low\.webp$/.test(url)) push(url.replace(/\/low\.webp$/, "/high.webp"));
    push(url);
    const A = lib("art.js", "BinderArt");
    if (A && typeof A.ptcgFromTcgdexUrl === "function") push(A.ptcgFromTcgdexUrl(url));
    return out;
  }

  async function loadCorsImage(url) {
    const candidates = artCandidates(url);
    for (let i = 0; i < candidates.length; i++) {
      try {
        const response = await fetch(candidates[i], { mode: "cors", credentials: "omit" });
        if (!response.ok) continue;
        const blob = await response.blob();
        if (!blob.size) continue;
        const bitmap = await createImageBitmap(blob);
        if (bitmap.width > 0 && bitmap.height > 0) return bitmap;
      } catch (e) {}
    }
    return null;
  }

  function wrapText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(word => {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    });
    if (line) lines.push(line);
    return lines.slice(0, 3);
  }

  function paintPoster(ctx, data, image) {
    const W = 1080;
    const H = 1350;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = BUTTER;
    ctx.fillRect(48, 48, W - 96, 220);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.fillStyle = INK;
    ctx.font = "700 28px Nunito, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TWO TOADS  ·  BINDERHUNT", 84, 110);
    ctx.font = "800 64px Nunito, Sniglet, sans-serif";
    ctx.fillText(YEAR + " Wrapped", 84, 190);
    ctx.font = "700 28px Nunito, sans-serif";
    ctx.fillStyle = INK2;
    ctx.fillText("A collector year, priced in this browser.", 84, 236);

    let y = 320;
    if (image) {
      const maxW = 280;
      const maxH = 392;
      const scale = Math.min(maxW / image.width, maxH / image.height);
      const w = Math.round(image.width * scale);
      const h = Math.round(image.height * scale);
      const x = W - 84 - w;
      try {
        ctx.drawImage(image, x, 300, w, h);
      } catch (e) {}
    }

    summaryLines(data).forEach(row => {
      ctx.fillStyle = ROSE;
      ctx.fillRect(84, y, image ? 560 : 912, 92);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeRect(84, y, image ? 560 : 912, 92);
      ctx.fillStyle = INK2;
      ctx.font = "700 22px Nunito, sans-serif";
      ctx.fillText(row.label.toUpperCase(), 108, y + 34);
      ctx.fillStyle = INK;
      ctx.font = "800 32px Nunito, sans-serif";
      wrapText(ctx, row.value, image ? 510 : 860).forEach((line, i) => {
        ctx.fillText(line, 108, y + 70 + i * 28);
      });
      y += 108;
    });

    ctx.fillStyle = INK;
    ctx.font = "800 36px Nunito, sans-serif";
    ctx.fillText("BinderHunt", 84, H - 120);
    ctx.fillStyle = INK2;
    ctx.font = "700 22px Nunito, sans-serif";
    ctx.fillText("Made with care by Two Toads. Not posted anywhere.", 84, H - 78);
  }

  function canvasTainted(canvas) {
    try {
      const ctx = canvas.getContext("2d");
      ctx.getImageData(0, 0, 1, 1);
      return false;
    } catch (e) {
      return true;
    }
  }

  async function renderPng(data, withArt) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    let image = null;
    if (withArt && data && data.jewel && data.jewel.art && data.jewel.art[0]) {
      image = await loadCorsImage(data.jewel.art[0]);
    }
    paintPoster(ctx, data, image);
    if (image && canvasTainted(canvas)) {
      paintPoster(ctx, data, null);
    }
    return await new Promise(resolve => {
      try {
        if (!canvas.toBlob) { resolve(null); return; }
        canvas.toBlob(blob => resolve(blob), "image/png");
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function saveImage() {
    const btn = document.getElementById("wrappedSave");
    const noteEl = document.getElementById("wrappedSaveNote");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Saving…";
    }
    try {
      let blob = await renderPng(model, true);
      if (!blob) blob = await renderPng(model, false);
      if (!blob) throw new Error("empty");
      const a = document.createElement("a");
      const href = URL.createObjectURL(blob);
      a.href = href;
      a.download = "binderhunt-2026-wrapped.png";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 2500);
      if (noteEl) noteEl.textContent = "Image saved.";
    } catch (e) {
      try {
        const blob = await renderPng(model, false);
        if (!blob) throw e;
        const a = document.createElement("a");
        const href = URL.createObjectURL(blob);
        a.href = href;
        a.download = "binderhunt-2026-wrapped.png";
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 2500);
        if (noteEl) noteEl.textContent = "Image saved without card art.";
      } catch (err) {
        if (noteEl) noteEl.textContent = "Couldn't make the image.";
      }
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Save image";
    }
  }

  return {
    KEY: KEY,
    YEAR: YEAR,
    moneyText: moneyText,
    readCounter: readCounter,
    note: note,
    collect: collect,
    historyMove: historyMove,
    slidesFrom: slidesFrom,
    summaryLines: summaryLines,
    open: open,
    close: close,
    isOpen: isOpen,
    renderPng: renderPng
  };
});
