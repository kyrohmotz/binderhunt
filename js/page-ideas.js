/* Curated 9-card binder page ideas.
   Loaded as a classic script (window.BinderPageIdeas) and as CommonJS.
   Reads only records already in memory: data/scrydex.json cards,
   data/scrydex-seed.txt lines, data/daily.json pool rows, and
   BinderRawPrice headlines. It does not fetch Scrydex or TCGdex, and
   it does not touch the DOM. Unpriced cards stay out of totals and are
   never formatted as NaN or $0. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderPageIdeas = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const PAGE_SIZE = 9;
  const MIN_THEME = 6;
  const SEED_LINE = /^([AB])\s+(\S+)\s+#\s+(.*?)\s+·\s+(.*?)\s+·\s+([0-9.]+)\s+(USD|EUR)\s*$/;
  const EEVEELUTIONS = ["Eevee", "Vaporeon", "Jolteon", "Flareon", "Espeon", "Umbreon", "Leafeon", "Glaceon", "Sylveon"];
  const STARTERS = [
    "Bulbasaur", "Ivysaur", "Venusaur", "Charmander", "Charmeleon", "Charizard",
    "Squirtle", "Wartortle", "Blastoise", "Chikorita", "Bayleef", "Meganium",
    "Cyndaquil", "Quilava", "Typhlosion", "Totodile", "Croconaw", "Feraligatr",
    "Treecko", "Grovyle", "Sceptile", "Torchic", "Combusken", "Blaziken",
    "Mudkip", "Marshtomp", "Swampert", "Turtwig", "Grotle", "Torterra",
    "Chimchar", "Monferno", "Infernape", "Piplup", "Prinplup", "Empoleon",
    "Snivy", "Servine", "Serperior", "Tepig", "Pignite", "Emboar",
    "Oshawott", "Dewott", "Samurott", "Chespin", "Quilladin", "Chesnaught",
    "Fennekin", "Braixen", "Delphox", "Froakie", "Frogadier", "Greninja",
    "Rowlet", "Dartrix", "Decidueye", "Litten", "Torracat", "Incineroar",
    "Popplio", "Brionne", "Primarina", "Grookey", "Thwackey", "Rillaboom",
    "Scorbunny", "Raboot", "Cinderace", "Sobble", "Drizzile", "Inteleon",
    "Sprigatito", "Floragato", "Meowscarada", "Fuecoco", "Crocalor", "Skeledirge",
    "Quaxly", "Quaxwell", "Quaquaval"
  ];
  const DRAGONS = [
    "Dratini", "Dragonair", "Dragonite", "Kingdra", "Flygon", "Altaria",
    "Salamence", "Bagon", "Shelgon", "Latias", "Latios", "Rayquaza",
    "Gible", "Gabite", "Garchomp", "Dialga", "Palkia", "Giratina",
    "Axew", "Fraxure", "Haxorus", "Druddigon", "Reshiram", "Zekrom",
    "Kyurem", "Hydreigon", "Deino", "Zweilous", "Goodra", "Goomy",
    "Noivern", "Zygarde", "Dragalge", "Tyrantrum", "Dragapult", "Dreepy",
    "Drakloak", "Duraludon", "Archaludon", "Applin", "Flapple", "Appletun",
    "Tatsugiri", "Roaring Moon", "Walking Wake", "Koraidon", "Miraidon",
    "Regidrago", "Turtonator", "Drampa", "Kommo-o", "Jangmo-o", "Hakamo-o",
    "Naganadel", "Poipole", "Ultra Necrozma", "Eternatus", "Cyclizar"
  ];
  const PINK_SPECIES = [
    "Clefairy", "Clefable", "Jigglypuff", "Wigglytuff", "Mew", "Mewtwo",
    "Espeon", "Sylveon", "Slowpoke", "Slowbro", "Slowking", "Chansey",
    "Blissey", "Snubbull", "Granbull", "Igglybuff", "Cleffa", "Wigglytuff",
    "Mr. Mime", "Mime Jr.", "Hatterene", "Tinkaton", "Fidough", "Dachsbun"
  ];
  const VINTAGE_SET = /^(?:base|gym|neo|ecard|lc|ex|pop|si|np|dp|pl|hgss|col)/;
  const HOLO_RARITY = /holo|legend|prime|lv\.?\s*x|shining/i;
  const ILLUSTRATION_RARITY = /illustration/i;
  const BUDGETS = [
    { id: "any", label: "Any budget", cap: null },
    { id: "25", label: "Under $25/page", cap: 25 },
    { id: "100", label: "Under $100/page", cap: 100 }
  ];
  const THEMES = [
    { id: "pink-psychic", title: "Pink & Psychic", color: "#F4C6D7", kind: "type", types: ["Psychic", "Fairy"], blurb: "Soft pinks, psychics, and fairy glow." },
    { id: "icy-water", title: "Icy Blue Water", color: "#C7E3F6", kind: "type", types: ["Water"], blurb: "Cool blues from the Water aisle." },
    { id: "golden-lightning", title: "Golden Lightning", color: "#F9E6A2", kind: "type", types: ["Lightning"], blurb: "Bright yellows and crackling Lightning." },
    { id: "forest-grass", title: "Forest Grass", color: "#CBE8C8", kind: "type", types: ["Grass"], blurb: "Leafy greens for a forest page." },
    { id: "fiery-crimson", title: "Fiery Crimson", color: "#F6C7B6", kind: "type", types: ["Fire"], blurb: "Warm reds and Fire-type heat." },
    { id: "midnight-dark", title: "Midnight Dark", color: "#CFC8E8", kind: "type", types: ["Darkness"], blurb: "Dusk purples and Darkness cards." },
    { id: "eeveelution", title: "Eeveelution Shrine", color: "#E9D5C0", kind: "eeveelution", blurb: "Eevee and every evolution on one page." },
    { id: "under-five", title: "Under $5 Bangers", color: "#CBE8C8", kind: "under-five", blurb: "Priced over a cent and under five dollars." },
    { id: "vintage-holo", title: "Vintage Holo Throwback", color: "#F2D8B3", kind: "vintage", blurb: "Older-era holos with that classic shine." },
    { id: "illustration", title: "Illustration & Alt Art", color: "#E5D4F3", kind: "illustration", blurb: "Illustration rares and special art cards." },
    { id: "starters", title: "Starter Squad", color: "#D5E8F7", kind: "starters", blurb: "Starter lines from every generation." },
    { id: "dragons", title: "Dragon's Den", color: "#F5D0C5", kind: "dragons", blurb: "Dragons, legends, and den regulars." }
  ];

  function lib(file, key) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g[key]) return g[key];
    if (typeof require === "function") {
      try { return require("./" + file); } catch (e) { return null; }
    }
    return null;
  }

  function browse() { return lib("browse.js", "BinderBrowse"); }
  function rawPrice() { return lib("raw-price.js", "BinderRawPrice"); }
  function artLib() { return lib("art.js", "BinderArt"); }

  function norm(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function positive(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function moneyText(value) {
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

  function headlineOf(rec) {
    const R = rawPrice();
    if (R && typeof R.headline === "function") {
      const quote = R.headline(rec);
      return quote ? positive(quote.price) : null;
    }
    return null;
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function speciesOf(name) {
    const B = browse();
    if (B && typeof B.pokemonSpecies === "function") return B.pokemonSpecies(name) || "";
    const words = String(name || "").match(/[A-Za-z][A-Za-z'-]*/g) || [];
    return words.length ? words[words.length - 1] : "";
  }

  function speciesHit(cardName, species) {
    const B = browse();
    if (B && typeof B.speciesHit === "function") return B.speciesHit(cardName, species);
    const n = String(cardName || "").toLowerCase();
    const s = String(species || "").toLowerCase().trim();
    if (!s) return false;
    if (n === s) return true;
    return n.startsWith(s + " ") || n.endsWith(" " + s) || n.includes(" " + s + " ");
  }

  function nameHitsAny(cardName, list) {
    return (Array.isArray(list) ? list : []).some(species => speciesHit(cardName, species));
  }

  function cleanTypes(types) {
    if (!Array.isArray(types)) return [];
    const out = [];
    types.forEach(type => {
      if (typeof type !== "string") return;
      const text = type.trim();
      if (text && out.indexOf(text) === -1) out.push(text);
    });
    return out;
  }

  function eraOf(setId) {
    const s = String(setId || "");
    if (/^me/.test(s)) return "Mega Evolution";
    if (/^sv/.test(s)) return "Scarlet & Violet";
    if (/^swsh/.test(s)) return "Sword & Shield";
    if (/^sm/.test(s)) return "Sun & Moon";
    if (/^xy/.test(s)) return "XY";
    if (/^bw/.test(s)) return "Black & White";
    if (/^(hgss|col)/.test(s)) return "HeartGold & SoulSilver";
    if (/^(dp|pl)/.test(s)) return "Diamond & Pearl";
    if (/^ex/.test(s)) return "EX";
    if (/^(base|gym|neo|ecard|pop|np|si|lc)/.test(s)) return "WOTC";
    return "Other";
  }

  function artFor(id, hint) {
    const A = artLib();
    const parts = splitId(id);
    if (A && typeof A.parts === "function") return A.parts(parts.setId, parts.number, hint);
    if (A && typeof A.artFor === "function") return A.artFor(id);
    return { image: "", thumb: "", img: "", backup: "", setId: parts.setId, number: parts.number };
  }

  function parseSeed(text) {
    const rows = [];
    String(text || "").split(/\n/).forEach(line => {
      const raw = line.trim();
      if (!raw || raw.charAt(0) === "#") return;
      const match = SEED_LINE.exec(raw);
      if (!match) return;
      const id = match[2];
      const parts = splitId(id);
      if (!parts.setId) return;
      rows.push({
        id: id,
        name: match[3],
        rarity: match[4],
        setId: parts.setId,
        number: parts.number,
        quote: Number(match[5]),
        quoteCurrency: match[6]
      });
    });
    return rows;
  }

  function historyHasHolo(rec) {
    const rows = rec && Array.isArray(rec.history) ? rec.history : [];
    return rows.some(row => row && typeof row.v === "string" && /holo/i.test(row.v));
  }

  function copyCard(base) {
    const id = norm(base && base.id);
    if (!id) return null;
    const parts = splitId(id);
    const art = artFor(id);
    const types = cleanTypes(base.types);
    return {
      id: id,
      name: norm(base.name) || id,
      setId: norm(base.setId) || parts.setId,
      set: norm(base.set),
      number: norm(base.number || base.num) || parts.number,
      rarity: norm(base.rarity),
      era: norm(base.era) || eraOf(norm(base.setId) || parts.setId),
      types: types,
      illustrator: norm(base.illustrator || base.artist),
      price: positive(base.price),
      image: norm(base.image) || art.image || "",
      thumb: norm(base.thumb) || art.thumb || "",
      img: norm(base.img) || art.img || "",
      backup: norm(base.backup) || art.backup || "",
      holo: base.holo === true,
      source: norm(base.source)
    };
  }

  function mergeInto(map, row) {
    if (!row || !row.id) return;
    const prev = map.get(row.id);
    if (!prev) {
      map.set(row.id, copyCard(row));
      return;
    }
    const next = copyCard(Object.assign({}, prev, row, {
      name: row.name || prev.name,
      setId: row.setId || prev.setId,
      set: row.set || prev.set,
      number: row.number || row.num || prev.number,
      rarity: row.rarity || prev.rarity,
      era: row.era || prev.era,
      types: cleanTypes(row.types).length ? row.types : prev.types,
      illustrator: row.illustrator || row.artist || prev.illustrator,
      price: positive(row.price) || prev.price,
      image: row.image || prev.image,
      thumb: row.thumb || prev.thumb,
      img: row.img || prev.img,
      backup: row.backup || prev.backup,
      holo: row.holo === true || prev.holo === true,
      source: prev.source || row.source
    }));
    if (next) map.set(row.id, next);
  }

  function learnSpeciesTypes(cards) {
    const map = Object.create(null);
    (Array.isArray(cards) ? cards : []).forEach(card => {
      const types = cleanTypes(card && card.types);
      if (!types.length) return;
      const species = speciesOf(card.name);
      if (!species || map[species.toLowerCase()]) return;
      map[species.toLowerCase()] = types.slice();
    });
    return map;
  }

  function fillTypes(card, learned) {
    if (!card) return card;
    if (cleanTypes(card.types).length) return card;
    const species = speciesOf(card.name);
    const fromSpecies = species && learned[species.toLowerCase()];
    if (fromSpecies && fromSpecies.length) card.types = fromSpecies.slice();
    return card;
  }

  function buildPool(input) {
    const opts = input || {};
    const map = new Map();
    const scrydex = opts.scrydexCards && typeof opts.scrydexCards === "object" ? opts.scrydexCards : {};
    parseSeed(opts.seedText || "").forEach(row => mergeInto(map, Object.assign({ source: "seed" }, row)));
    const dailyPool = Array.isArray(opts.dailyPool)
      ? opts.dailyPool
      : (opts.daily && Array.isArray(opts.daily.pool) ? opts.daily.pool : []);
    dailyPool.forEach(row => {
      if (!row || !row.id) return;
      mergeInto(map, {
        id: row.id,
        name: row.name,
        set: row.set,
        setId: row.setId,
        number: row.num || row.number,
        rarity: row.rarity,
        era: row.era,
        types: row.types,
        image: row.image,
        source: "daily"
      });
    });
    Object.keys(scrydex).forEach(id => {
      const rec = scrydex[id];
      if (!rec || typeof rec !== "object") return;
      const price = headlineOf(rec);
      mergeInto(map, {
        id: id,
        name: rec.name,
        illustrator: rec.illustrator || rec.artist,
        price: price,
        holo: historyHasHolo(rec),
        source: "scrydex"
      });
      const card = map.get(id);
      if (card) {
        card.price = price;
        card.holo = card.holo || historyHasHolo(rec);
        if (rec.name) card.name = rec.name;
        if (rec.illustrator) card.illustrator = rec.illustrator;
      }
    });
    const cards = [];
    map.forEach(card => { if (card && card.id) cards.push(card); });
    const learned = learnSpeciesTypes(cards);
    cards.forEach(card => fillTypes(card, learned));
    cards.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return cards;
  }

  function themeById(id) {
    const key = String(id || "");
    return THEMES.find(theme => theme.id === key) || null;
  }

  function budgetById(id) {
    const key = String(id || "any");
    return BUDGETS.find(row => row.id === key) || BUDGETS[0];
  }

  function hasType(card, types) {
    const have = cleanTypes(card && card.types);
    if (!have.length) return false;
    return (Array.isArray(types) ? types : []).some(type => have.indexOf(type) !== -1);
  }

  function isVintageHolo(card) {
    if (!card) return false;
    const setId = card.setId || splitId(card.id).setId;
    const older = VINTAGE_SET.test(setId) || card.era === "WOTC" || card.era === "EX" || card.era === "Diamond & Pearl" || card.era === "HeartGold & SoulSilver";
    if (!older) return false;
    if (card.holo === true) return true;
    if (HOLO_RARITY.test(card.rarity || "")) return true;
    if (/^h\d+/i.test(card.number || "")) return true;
    return false;
  }

  function matchesTheme(card, themeId) {
    const theme = typeof themeId === "object" && themeId ? themeId : themeById(themeId);
    if (!theme || !card || !card.id) return false;
    if (theme.kind === "type") {
      if (hasType(card, theme.types)) return true;
      if (theme.id === "pink-psychic") return nameHitsAny(card.name, PINK_SPECIES);
      if (theme.id === "dragons") return false;
      return false;
    }
    if (theme.kind === "eeveelution") return nameHitsAny(card.name, EEVEELUTIONS);
    if (theme.kind === "under-five") {
      const price = positive(card.price);
      return !!(price && price < 5);
    }
    if (theme.kind === "vintage") return isVintageHolo(card);
    if (theme.kind === "illustration") return ILLUSTRATION_RARITY.test(card.rarity || "");
    if (theme.kind === "starters") return nameHitsAny(card.name, STARTERS);
    if (theme.kind === "dragons") return hasType(card, ["Dragon"]) || nameHitsAny(card.name, DRAGONS);
    return false;
  }

  function matchingCards(pool, themeId) {
    return (Array.isArray(pool) ? pool : []).filter(card => matchesTheme(card, themeId));
  }

  function visibleThemes(pool) {
    return THEMES.filter(theme => matchingCards(pool, theme.id).length >= MIN_THEME);
  }

  function mulberry32(seed) {
    let t = (Number(seed) >>> 0) || 1;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rngFrom(seed) {
    if (typeof seed === "function") return seed;
    if (seed == null || seed === "") return Math.random;
    if (typeof seed === "number" && Number.isFinite(seed)) return mulberry32(seed);
    const text = String(seed);
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return mulberry32(hash >>> 0);
  }

  function shuffle(list, rng) {
    const random = typeof rng === "function" ? rng : Math.random;
    const copy = (Array.isArray(list) ? list : []).slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const swap = copy[i];
      copy[i] = copy[j];
      copy[j] = swap;
    }
    return copy;
  }

  function fillBudget(ordered, cap, size) {
    const picked = [];
    const seen = new Set();
    let sum = 0;
    const tryAdd = card => {
      if (!card || seen.has(card.id) || picked.length >= size) return false;
      const price = positive(card.price);
      if (!price) return false;
      if (sum + price > cap + 1e-9) return false;
      picked.push(card);
      seen.add(card.id);
      sum = Math.round((sum + price) * 100) / 100;
      return true;
    };
    (Array.isArray(ordered) ? ordered : []).forEach(tryAdd);
    if (picked.length < size) {
      const rest = (Array.isArray(ordered) ? ordered : [])
        .filter(card => card && !seen.has(card.id) && positive(card.price))
        .slice()
        .sort((a, b) => a.price - b.price || (a.id < b.id ? -1 : 1));
      rest.forEach(tryAdd);
    }
    return picked;
  }

  function preferFresh(matches, previousIds, rng) {
    const previous = new Set(Array.isArray(previousIds) ? previousIds : []);
    const shuffled = shuffle(matches, rng);
    if (!previous.size || matches.length <= PAGE_SIZE) return shuffled;
    const fresh = shuffled.filter(card => !previous.has(card.id));
    const stale = shuffled.filter(card => previous.has(card.id));
    if (fresh.length >= PAGE_SIZE) return fresh.concat(stale);
    return fresh.concat(stale);
  }

  function summarize(cards, owned, wish) {
    const list = Array.isArray(cards) ? cards : [];
    const ownedSet = owned instanceof Set ? owned : new Set(Array.isArray(owned) ? owned : []);
    const wishSet = wish instanceof Set ? wish : new Set(Array.isArray(wish) ? wish : []);
    let total = 0;
    let priced = 0;
    let unpriced = 0;
    let ownedN = 0;
    let wishN = 0;
    list.forEach(card => {
      if (!card || !card.id) return;
      if (ownedSet.has(card.id)) ownedN += 1;
      if (wishSet.has(card.id)) wishN += 1;
      const price = positive(card.price);
      if (!price) {
        unpriced += 1;
        return;
      }
      priced += 1;
      total += price;
    });
    total = priced ? Math.round(total * 100) / 100 : 0;
    const avg = priced ? Math.round((total / priced) * 100) / 100 : null;
    const totalLabel = priced ? moneyText(total) : "";
    const avgLabel = avg ? moneyText(avg) : "";
    let note = "";
    if (!list.length) note = "No cards on this page yet.";
    else if (!priced) note = "None of these cards have a cached raw price yet.";
    else if (unpriced) note = unpriced + (unpriced === 1 ? " unpriced card stays" : " unpriced cards stay") + " out of the total.";
    return {
      count: list.length,
      priced: priced,
      unpriced: unpriced,
      owned: ownedN,
      wishlisted: wishN,
      total: priced ? total : null,
      avg: avg,
      totalLabel: totalLabel,
      avgLabel: avgLabel,
      note: note
    };
  }

  function pickPage(pool, themeId, opts) {
    const options = opts || {};
    const theme = themeById(themeId) || THEMES[0];
    const budget = budgetById(options.budget);
    const rng = rngFrom(options.seed);
    const matches = matchingCards(pool, theme.id);
    const poolSize = matches.length;
    let candidates = matches;
    if (budget.cap) candidates = matches.filter(card => positive(card.price));
    const ordered = preferFresh(candidates, options.previousIds, rng);
    let cards = [];
    let note = "";
    if (budget.cap) {
      cards = fillBudget(ordered, budget.cap, PAGE_SIZE);
      if (!cards.length) note = "No priced cards from this theme fit under $" + budget.cap + ".";
      else if (cards.length < PAGE_SIZE) {
        note = "Only " + cards.length + (cards.length === 1 ? " card fits" : " cards fit") + " under $" + budget.cap + " for this theme.";
      }
    } else {
      cards = ordered.slice(0, PAGE_SIZE);
      if (!cards.length) note = "This theme has no cards in the saved catalog yet.";
      else if (cards.length < PAGE_SIZE) note = "Only " + cards.length + " matching cards are saved for this theme.";
    }
    const summary = summarize(cards, options.owned, options.wish);
    return {
      theme: theme,
      budget: budget,
      cards: cards,
      poolSize: poolSize,
      note: note,
      summary: summary
    };
  }

  function snapshotCard(card) {
    if (!card || !card.id) return null;
    const price = positive(card.price);
    return {
      id: card.id,
      name: card.name || "",
      set: card.set || "",
      setId: card.setId || "",
      number: card.number || "",
      rarity: card.rarity || "",
      types: cleanTypes(card.types),
      img: card.img || "",
      thumb: card.thumb || "",
      image: card.image || "",
      backup: card.backup || "",
      artist: card.illustrator || card.artist || "",
      price: price,
      variants: price ? [{ key: "recent", label: "Recent", market: price }] : [],
      source: card.source || "cache"
    };
  }

  function savePlan(spread, wishIds) {
    const page = spread && Array.isArray(spread.cards) ? spread.cards : [];
    const theme = spread && spread.theme ? spread.theme : THEMES[0];
    const wished = wishIds instanceof Set ? wishIds : new Set(Array.isArray(wishIds) ? wishIds : []);
    const cards = page.map(snapshotCard).filter(Boolean);
    const wishlistAdd = cards.filter(card => !wished.has(card.id)).map(card => card.id);
    return {
      name: theme.title,
      color: theme.color,
      cards: cards,
      wishlistAdd: wishlistAdd
    };
  }

  return {
    PAGE_SIZE,
    MIN_THEME,
    THEMES,
    BUDGETS,
    EEVEELUTIONS,
    STARTERS,
    DRAGONS,
    positive,
    moneyText,
    headlineOf,
    parseSeed,
    buildPool,
    themeById,
    budgetById,
    matchesTheme,
    matchingCards,
    visibleThemes,
    shuffle,
    pickPage,
    summarize,
    snapshotCard,
    savePlan,
    eraOf,
    speciesOf
  };
});
