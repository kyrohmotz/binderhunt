/* Related-card shelves for a card profile.
   Loaded as a classic script (window.BinderRelated) and as CommonJS.
   Reads only records already in memory. It does not fetch Scrydex or
   TCGdex, and it does not touch the DOM.

   Species and illustrator names come from BinderBrowse. Headline prices
   come from BinderRawPrice (the standard printing). A missing, zero, or
   non-finite price is treated as unpriced and is never formatted as
   NaN or $0. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderRelated = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SPECIES_CAP = 12;
  const ARTIST_CAP = 12;
  const PRICE_CAP = 10;
  const PRICE_WINDOW = 0.35;
  const STACK_MAX = 20;
  const MIN_SHELF = 2;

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

  function norm(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function keyOf(value) {
    return norm(value).toLowerCase();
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
    const text = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
    if (!text || /NaN/i.test(text) || /^[^0-9]*0\.00$/.test(text)) return "";
    return text;
  }

  function compactMoney(value) {
    const n = positive(value);
    if (!n) return "";
    if (n >= 10000) return "$" + Math.round(n / 1000) + "k";
    if (n >= 100) return "$" + Math.round(n).toLocaleString("en-US");
    if (Math.abs(n - Math.round(n)) < 0.001) return "$" + String(Math.round(n));
    return "$" + n.toFixed(2);
  }

  function headlineOf(rec) {
    const R = rawPrice();
    if (R && typeof R.headline === "function") {
      const quote = R.headline(rec);
      return quote ? positive(quote.price) : null;
    }
    const B = browse();
    if (B && typeof B.latestPrice === "function") return positive(B.latestPrice(rec));
    return null;
  }

  function speciesOf(name) {
    const B = browse();
    if (B && typeof B.pokemonSpecies === "function") return B.pokemonSpecies(name) || "";
    return "";
  }

  function artistOf(rec) {
    const B = browse();
    if (!rec || typeof rec !== "object") return "";
    const raw = typeof rec.illustrator === "string" ? rec.illustrator : rec.artist;
    if (B && typeof B.cleanPerson === "function") return B.cleanPerson(raw);
    return typeof raw === "string" ? norm(raw).slice(0, 80) : "";
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function artFor(id) {
    const B = browse();
    if (B && typeof B.artFor === "function") return B.artFor(id);
    const Art = lib("art.js", "BinderArt");
    if (Art && typeof Art.artFor === "function") return Art.artFor(id);
    const parts = splitId(id);
    return { image: "", thumb: "", img: "", backup: "", setId: parts.setId, number: parts.number };
  }

  function cardId(card) {
    if (!card) return "";
    if (typeof card === "string") return norm(card);
    return norm(card.id);
  }

  function recordOf(id, rec, extra) {
    const info = extra && typeof extra === "object" ? extra : {};
    const bag = rec && typeof rec === "object" ? rec : {};
    const name = norm(info.name || bag.name || id);
    const parts = splitId(id);
    const art = artFor(id);
    const price = headlineOf(bag);
    const artist = artistOf(bag) || artistOf(info);
    return {
      id: id,
      name: name,
      species: speciesOf(name),
      artist: artist,
      price: price,
      setId: norm(info.setId || bag.setId) || parts.setId,
      number: norm(info.number || bag.number || bag.localId) || parts.number,
      set: norm(info.set || bag.set || ""),
      image: art.image || "",
      img: art.img || "",
      thumb: art.thumb || "",
      backup: art.backup || ""
    };
  }

  function catalogList(cards) {
    if (!cards) return [];
    if (Array.isArray(cards)) {
      return cards.filter(row => row && (row.id || typeof row === "string")).map(row => {
        if (typeof row === "string") return recordOf(row, {}, {});
        const id = cardId(row);
        return recordOf(id, row, row);
      }).filter(row => row.id);
    }
    if (typeof cards !== "object") return [];
    return Object.keys(cards).map(id => {
      const rec = cards[id];
      if (!rec || typeof rec !== "object" || rec.missing) return null;
      return recordOf(id, rec, rec);
    }).filter(Boolean);
  }

  function indexCatalog(cards) {
    const list = catalogList(cards);
    const byId = new Map();
    const bySpecies = new Map();
    const byArtist = new Map();
    list.forEach(row => {
      if (!row.id || byId.has(row.id)) return;
      byId.set(row.id, row);
      if (row.species) {
        const key = keyOf(row.species);
        if (!bySpecies.has(key)) bySpecies.set(key, []);
        bySpecies.get(key).push(row);
      }
      if (row.artist) {
        const key = keyOf(row.artist);
        if (!byArtist.has(key)) byArtist.set(key, []);
        byArtist.get(key).push(row);
      }
    });
    return { list: list, byId: byId, bySpecies: bySpecies, byArtist: byArtist };
  }

  function resolveCurrent(card, index) {
    const id = cardId(card);
    const cached = id && index.byId.get(id);
    const extra = card && typeof card === "object" ? card : {};
    if (cached) {
      const name = norm(extra.name) || cached.name;
      const artist = artistOf(extra) || cached.artist;
      return {
        id: cached.id,
        name: name,
        species: speciesOf(name) || cached.species,
        artist: artist,
        price: cached.price || headlineOf(extra) || positive(extra.price),
        setId: cached.setId,
        number: cached.number,
        set: norm(extra.set) || cached.set,
        image: cached.image,
        img: cached.img,
        thumb: cached.thumb,
        backup: cached.backup
      };
    }
    if (!id) return null;
    return recordOf(id, extra, extra);
  }

  function byPriceDesc(a, b) {
    const ap = positive(a.price);
    const bp = positive(b.price);
    if (ap && bp && ap !== bp) return bp - ap;
    if (ap && !bp) return -1;
    if (!ap && bp) return 1;
    return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  }

  function takeShelf(rows, currentId, cap) {
    return rows
      .filter(row => row && row.id && row.id !== currentId)
      .slice()
      .sort(byPriceDesc)
      .slice(0, cap);
  }

  function samePokemonShelf(current, index) {
    if (!current || !current.species) return null;
    const group = index.bySpecies.get(keyOf(current.species)) || [];
    const cards = takeShelf(group, current.id, SPECIES_CAP);
    if (cards.length < MIN_SHELF) return null;
    return {
      id: "pokemon",
      kind: "pokemon",
      title: "More " + current.species,
      tab: "Same Pokémon (" + cards.length + ")",
      species: current.species,
      artist: "",
      seeAll: true,
      cards: cards
    };
  }

  function sameArtistShelf(current, index) {
    if (!current || !current.artist) return null;
    const group = index.byArtist.get(keyOf(current.artist)) || [];
    const cards = takeShelf(group, current.id, ARTIST_CAP);
    if (cards.length < MIN_SHELF) return null;
    return {
      id: "illustrator",
      kind: "illustrator",
      title: "More by " + current.artist,
      tab: "Same Illustrator (" + cards.length + ")",
      species: "",
      artist: current.artist,
      seeAll: true,
      cards: cards
    };
  }

  function similarPriceShelf(current, index) {
    const target = current && positive(current.price);
    if (!target) return null;
    const low = target * (1 - PRICE_WINDOW);
    const high = target * (1 + PRICE_WINDOW);
    const currentSpecies = keyOf(current.species);
    const matches = [];
    index.list.forEach(row => {
      if (!row || row.id === current.id) return;
      const price = positive(row.price);
      if (!price) return;
      if (price < low || price > high) return;
      matches.push(row);
    });
    if (!matches.length) return null;
    const others = currentSpecies
      ? matches.filter(row => keyOf(row.species) !== currentSpecies)
      : matches;
    const pool = others.length ? others : matches;
    pool.sort((a, b) => {
      const da = Math.abs(positive(a.price) - target);
      const db = Math.abs(positive(b.price) - target);
      if (da !== db) return da - db;
      return a.id.localeCompare(b.id);
    });
    const cards = pool.slice(0, PRICE_CAP);
    if (!cards.length) return null;
    const label = compactMoney(target);
    if (!label) return null;
    return {
      id: "price",
      kind: "price",
      title: "Around " + label,
      tab: "Around " + label,
      species: "",
      artist: "",
      seeAll: false,
      target: target,
      cards: cards
    };
  }

  function shelves(card, cards) {
    const index = cards && cards.byId instanceof Map ? cards : indexCatalog(cards);
    const current = resolveCurrent(card, index);
    if (!current) return [];
    return [samePokemonShelf(current, index), sameArtistShelf(current, index), similarPriceShelf(current, index)]
      .filter(Boolean);
  }

  function createStack(maxDepth) {
    const cap = maxDepth > 0 ? Math.floor(maxDepth) : STACK_MAX;
    const items = [];

    function snapshot(entry) {
      if (!entry) return null;
      if (typeof entry === "string") return { id: norm(entry), name: "" };
      const id = cardId(entry);
      if (!id) return null;
      return {
        id: id,
        name: norm(entry.name),
        set: norm(entry.set),
        setId: norm(entry.setId),
        number: norm(entry.number),
        artist: artistOf(entry),
        image: typeof entry.image === "string" ? entry.image : "",
        img: typeof entry.img === "string" ? entry.img : "",
        thumb: typeof entry.thumb === "string" ? entry.thumb : ""
      };
    }

    return {
      max: cap,
      push: function (entry) {
        const row = snapshot(entry);
        if (!row) return this.peek();
        if (items.length && items[items.length - 1].id === row.id) return this.peek();
        items.push(row);
        while (items.length > cap) items.shift();
        return row;
      },
      pop: function () {
        return items.length ? items.pop() : null;
      },
      peek: function () {
        return items.length ? items[items.length - 1] : null;
      },
      clear: function () {
        items.length = 0;
      },
      size: function () {
        return items.length;
      },
      list: function () {
        return items.slice();
      }
    };
  }

  return {
    SPECIES_CAP: SPECIES_CAP,
    ARTIST_CAP: ARTIST_CAP,
    PRICE_CAP: PRICE_CAP,
    PRICE_WINDOW: PRICE_WINDOW,
    STACK_MAX: STACK_MAX,
    positive: positive,
    moneyText: moneyText,
    compactMoney: compactMoney,
    headlineOf: headlineOf,
    speciesOf: speciesOf,
    artistOf: artistOf,
    indexCatalog: indexCatalog,
    shelves: shelves,
    createStack: createStack
  };
});
