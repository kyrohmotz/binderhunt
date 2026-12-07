/* Spot a fake. Era rules for the card profile checklist.
   Loaded as a classic script (window.BinderFakeCheck) and as CommonJS.
   It only reads fields the app already has: set id and name, release
   date, rarity, category, holo and printing, number, and printed total.
   It does not fetch, and it only writes localStorage key bh.fakecheck.v1.

   Era boundaries are English release dates. A full YYYY-MM-DD picks the
   era and, only then, the copyright year. A missing or unusable date
   falls back to the set id and does not invent a year. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderFakeCheck = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.fakecheck.v1";
  const CAP = 100;
  const ITEM_IDS = ["copyright", "number", "print", "holo", "back", "light", "stock", "rip", "price"];
  /* Cuts sit between the last set of one era and the first of the next.
     Confirmed anchors: Base Set 1999-01-09, Ruby & Sapphire 2003-07-01,
     Diamond & Pearl 2007-05-01, XY 2014-02-05, Sun & Moon 2017-02-03,
     Sword & Shield 2020-02-07, Crown Zenith 2023-01-20, Scarlet & Violet
     2023-03-31, Destined Rivals 2025-05-30, Mega Evolution 2025-09-26.
     `end` is exclusive. */
  const ERAS = [
    { id: "wotc", label: "Wizards", start: "1999-01-01", end: "2003-06-01" },
    { id: "ex", label: "EX", start: "2003-06-01", end: "2007-05-01" },
    { id: "dp", label: "Diamond & Pearl", start: "2007-05-01", end: "2010-02-01" },
    { id: "hgss", label: "HeartGold & SoulSilver", start: "2010-02-01", end: "2011-04-01" },
    { id: "bw", label: "Black & White", start: "2011-04-01", end: "2014-02-01" },
    { id: "xy", label: "XY", start: "2014-02-01", end: "2017-02-01" },
    { id: "sm", label: "Sun & Moon", start: "2017-02-01", end: "2020-02-01" },
    { id: "swsh", label: "Sword & Shield", start: "2020-02-01", end: "2023-03-01" },
    { id: "sv", label: "Scarlet & Violet", start: "2023-03-01", end: "2025-09-26" },
    { id: "me", label: "Mega Evolution", start: "2025-09-26", end: "9999-12-31" }
  ];

  let session = blankState();
  let sessionGen = 0;
  let storedGen = 0;

  function blankState() {
    return { v: 1, order: [], cards: {} };
  }

  function cleanId(id) {
    const text = typeof id === "string" ? id.trim() : "";
    return text && text.length <= 80 ? text : "";
  }

  function cleanItem(id) {
    const text = String(id || "");
    return ITEM_IDS.indexOf(text) >= 0 ? text : "";
  }

  function parseRelease(value) {
    const text = String(value || "").trim();
    if (!text || text === "—" || text === "…") return { day: "", year: null };
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!iso) return { day: "", year: null };
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return { day: "", year: null };
    const t = Date.UTC(y, m - 1, d);
    const check = new Date(t);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return { day: "", year: null };
    return { day: iso[1] + "-" + iso[2] + "-" + iso[3], year: y };
  }

  function eraFromSetId(setId) {
    const s = String(setId || "").toLowerCase();
    if (!s) return "";
    if (/^me/.test(s)) return "me";
    if (/^sv/.test(s)) return "sv";
    if (/^swsh/.test(s)) return "swsh";
    if (/^sm/.test(s)) return "sm";
    if (/^xy/.test(s)) return "xy";
    if (/^bw/.test(s)) return "bw";
    if (/^(hgss|col)/.test(s)) return "hgss";
    if (/^(dp|pl)/.test(s)) return "dp";
    if (/^(ex|pop)/.test(s)) return "ex";
    if (/^(base|gym|neo|ecard|lc|np|si)/.test(s)) return "wotc";
    return "";
  }

  function eraById(id) {
    for (let i = 0; i < ERAS.length; i++) if (ERAS[i].id === id) return ERAS[i];
    return null;
  }

  function eraFor(releaseDate, setId) {
    const parsed = parseRelease(releaseDate);
    if (parsed.day) {
      for (let i = 0; i < ERAS.length; i++) {
        const era = ERAS[i];
        if (parsed.day >= era.start && parsed.day < era.end) {
          return { id: era.id, label: era.label, year: parsed.year, from: "date" };
        }
      }
    }
    const id = eraFromSetId(setId);
    const era = eraById(id);
    if (era) return { id: era.id, label: era.label, year: null, from: "set" };
    return { id: "unknown", label: "Unknown", year: null, from: "none" };
  }

  function copyrightLine(era) {
    const year = era && era.year;
    if (!era || era.id === "wotc") {
      if (year === 1999) return "Usually reads ©1995, 96, 98 Nintendo, Creatures, GAMEFREAK and ©1999 Wizards. No modern slash line.";
      if (year) return "Usually starts ©1995, 96, 98 Nintendo, Creatures, GAMEFREAK, with a Wizards line from ©1999 through the set year (" + year + "). Later printings add years, so check the card.";
      return "Wizards-era cards usually show ©1995, 96, 98 Nintendo, Creatures, GAMEFREAK and a ©1999 Wizards line. Later sets in this era add years.";
    }
    if (era.id === "ex" || era.id === "dp" || era.id === "hgss" || era.id === "bw") {
      const when = year ? " A set from " + year + " usually carries that year." : " The year usually matches the set.";
      return "No Wizards line. Usually a Pokémon copyright with Nintendo, Creatures, and GAME FREAK." + when + " Breaks and slashes vary, so compare a card from the same set.";
    }
    if (era.id === "unknown") {
      return "Check the copyright against a real card from the same set. Wizards-era cards name Wizards. Modern ones usually read Pokémon / Nintendo / Creatures / GAME FREAK.";
    }
    if (year) return "Usually one line: ©" + year + " Pokémon / Nintendo / Creatures / GAME FREAK. No Wizards. The year should match the set.";
    return "Usually one line like ©20XX Pokémon / Nintendo / Creatures / GAME FREAK. No Wizards. The year should match the set.";
  }

  function cardKind(card) {
    const cat = String((card && (card.category || card.supertype)) || "").toLowerCase();
    if (cat.indexOf("energy") === 0) return "energy";
    if (cat.indexOf("trainer") === 0) return "trainer";
    if (cat.indexOf("pok") === 0) return "pokemon";
    if (Number(card && card.hp) > 0) return "pokemon";
    if (Array.isArray(card && card.types) && card.types.length) return "pokemon";
    if (/energy$/i.test(String(card && card.name || "")) && !(Number(card && card.hp) > 0)) return "energy";
    return "";
  }

  function printLine(era, card) {
    const id = era && era.id;
    const kind = cardKind(card);
    if (kind === "energy") {
      if (id === "wotc") return "Font and symbol check: the energy symbol should be the rounder WotC shape, with light, even type. A muddy symbol is a common fake.";
      return "Font and symbol check: this card is mostly the energy symbol. It should be crisp, the right color, and even. A blurry symbol is a tell.";
    }
    if (kind === "trainer") {
      if (id === "wotc") return "Font check: WotC trainer text is usually lighter and tighter. Energy symbols are rare here; bold or blurry type is a common fake.";
      return "Font check: trainer text should be sharp and even. These cards usually have few energy symbols, and any should match the era.";
    }
    if (id === "wotc") return "Font check: WotC text is usually lighter and tighter, and energy symbols are rounder. Bold or blurry type is a common fake.";
    if (id === "ex") return "Font check: EX-era type is crisper than WotC. Energy symbols should be clean and evenly printed.";
    if (id === "xy" || id === "sm" || id === "swsh" || id === "sv" || id === "me") return "Font check: text should be sharp, not overly bold. Energy symbols are crisp circles. Fuzzy edges are a tell.";
    return "Font check: text should be sharp and even. Energy symbols are the modern round icons, not the softer WotC ones.";
  }

  function isLegendary(card) {
    if (/legendary collection/i.test(String(card && card.set || ""))) return true;
    const id = String(card && card.setId || "").toLowerCase();
    return id === "lc" || id === "base6";
  }

  function isHolo(card) {
    const rarity = String(card && card.rarity || "");
    if (/holo|illustration|hyper|secret|shiny|radiant|amazing|ultra|rainbow/i.test(rarity)) return true;
    if (card && card.holo === true) return true;
    const variants = Array.isArray(card && card.variants) ? card.variants : [];
    return variants.some(function (v) {
      const key = String(v && (v.key || v.label) || v || "");
      return /holo/i.test(key) && !/reverse/i.test(key);
    });
  }

  function isTextured(era, card) {
    if (!era || ["sm", "swsh", "sv", "me"].indexOf(era.id) < 0) return false;
    const rarity = String(card && card.rarity || "");
    if (/illustration|hyper|rainbow|secret|ultra|full art|alt art|double rare|mega hyper/i.test(rarity)) return true;
    if ((era.id === "sv" || era.id === "me") && /\bex\b/i.test(String(card && card.name || ""))) return true;
    return false;
  }

  function holoLine(era, card) {
    const key = String(card && card.variantKey || "");
    if (/reverse/i.test(key)) return "Holo check: a reverse holo usually shines on the frame and leaves the picture plain. Match it to another reverse from the set.";
    if (isTextured(era, card)) return "Holo check: full arts and special rares from this era usually have a texture you can feel. A slick, flat shine is a common fake.";
    if (isHolo(card) && era && era.id === "wotc" && isLegendary(card)) return "Holo check: Legendary Collection holos usually sparkle like fireworks, not the cosmos starfield on other WotC holos.";
    if (isHolo(card) && era && era.id === "wotc") return "Holo check: WotC holos usually show a cosmos (starfield) pattern. A flat rainbow sticker with no stars is a common fake.";
    if (isHolo(card) && era && (era.id === "ex" || era.id === "dp" || era.id === "hgss")) return "Holo check: holos from this era are usually a smooth shine, not a cosmos starfield. Match it to another card from the set.";
    if (isHolo(card)) return "Holo check: a regular holo is usually smooth. Texture is for full arts and special illustration rares.";
    if ((card && card.holo === false) || /^(common|uncommon|rare)$/i.test(String(card && card.rarity || "").trim())) return "Holo check: this printing is usually flat, not holo. A shiny film the real card doesn't have is a tell.";
    return "Holo check: match the shine to this printing. Cosmos starfields are older holos; texture shows up on modern full arts.";
  }

  function backLine(era) {
    if (era && era.id === "wotc") return "Back check: usually a darker blue than modern cards, with a thicker gold border.";
    if (!era || era.id === "unknown") return "Back check: the blue and the border should match a real card from the same era. A purple cast or a wavy edge is a tell.";
    return "Back check: usually a lighter blue than WotC cards, with a clean yellow border. A purple cast or a wavy edge is a tell.";
  }

  function stockLine(era) {
    if (era && era.id === "wotc") return "Stock check: it should feel stiff, not floppy or like plastic. WotC cards feel a little different from modern ones, and still like card.";
    return "Stock check: it should feel stiff and slightly fibrous, not thin plastic or soggy paper.";
  }

  function rarityLabel(rarity) {
    const text = String(rarity || "").trim();
    if (!text || text === "—" || text === "-") return "";
    return text;
  }

  function rarityKind(rarity) {
    const text = rarityLabel(rarity);
    if (!text || /^unknown$/i.test(text)) return "unknown";
    if (/illustration|hyper rare|mega hyper|\bsecret\b|rainbow|shiny|gold star|shining/i.test(text)) return "secret";
    if (/vmax|vstar|lv\.?\s*x|prime|legend|break/i.test(text)) return "other";
    if (/^(common|uncommon|rare|rare holo|holo rare|promo|classic collection)$/i.test(text)) return "main";
    return "other";
  }

  function parseNumber(raw) {
    const text = String(raw || "").trim();
    if (!text || text === "—" || text === "…") return null;
    if (/^\d+$/.test(text)) return { kind: "set", n: parseInt(text, 10), text: text };
    const prefixed = text.match(/^([A-Za-z]+)(\d+)$/);
    if (prefixed) return { kind: "gallery", prefix: prefixed[1].toUpperCase(), n: parseInt(prefixed[2], 10), text: text };
    const suffixed = text.match(/^(\d+)[a-zA-Z]$/);
    if (suffixed) return { kind: "set", n: parseInt(suffixed[1], 10), text: text };
    return { kind: "other", text: text };
  }

  function positiveInt(value) {
    const n = typeof value === "number" ? value : (value == null || value === "" ? NaN : Number(value));
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n);
  }

  /* Promo set ids end in p (basep, np, dpp, svp, swshp, mep, tk-ex-p).
     Promos-A is the one id that does not. A promo number is not a secret
     slot, so it is never compared with the printed set total. */
  function isPromoSet(setId) {
    const id = String(setId || "").trim().toLowerCase();
    if (!id) return false;
    if (id === "p-a") return true;
    return id.charAt(id.length - 1) === "p";
  }

  function isPromoCard(rarity, setId) {
    if (/^promo$/i.test(rarityLabel(rarity))) return true;
    return isPromoSet(setId);
  }

  function numberItem(number, printedTotal, rarity, setId) {
    const parsed = parseNumber(number);
    if (!parsed) return null;
    if (parsed.kind !== "other" && !(parsed.n > 0)) return null;
    if (parsed.kind === "gallery") {
      if (parsed.prefix === "H" && /^ecard/i.test(String(setId || ""))) {
        return { id: "number", flag: false, text: "Number " + parsed.text + " is an e-Card holo slot. It isn't a secret past the printed set total." };
      }
      return { id: "number", flag: false, text: "Number " + parsed.text + " is a gallery or promo number. The total on the card is often a different series, so don't judge it against the main set size." };
    }
    if (parsed.kind !== "set") {
      return { id: "number", flag: false, text: "Number " + parsed.text + " isn't a plain set number. Compare it with the total printed in the corner." };
    }
    const total = positiveInt(printedTotal);
    const kind = rarityKind(rarity);
    const label = rarityLabel(rarity);
    if (isPromoCard(rarity, setId)) {
      return { id: "number", flag: false, text: "Number " + parsed.n + " is a promo number. The total on the card is often a different series, so don't judge it against the main set size." };
    }
    if (total == null) {
      return { id: "number", flag: false, text: "Corner number is " + parsed.n + ". The printed set size isn't saved here, so this can't confirm a secret rare." };
    }
    if (parsed.n > total) {
      /* Older catalogs store real secrets as the coarse string "Rare".
         A card we already list past the printed total is that secret. */
      if (/^rare$/i.test(label)) {
        return { id: "number", flag: false, text: "Number " + parsed.n + " is past the printed total (" + total + "). A card in the catalog with that number is a known secret, and older sets often list the rarity as Rare." };
      }
      if (kind === "main") {
        return { id: "number", flag: true, text: "Number " + parsed.n + " is past the printed total (" + total + "). That spot is usually a secret rare. The saved rarity says " + label + ", so check both." };
      }
      if (kind === "secret" && label) {
        return { id: "number", flag: false, text: "Number " + parsed.n + " is past the printed total (" + total + "), which fits a secret or special rare. Saved rarity: " + label + "." };
      }
      if (label) {
        return { id: "number", flag: false, text: "Number " + parsed.n + " is past the printed total (" + total + "). Saved rarity: " + label + ". Cards past that line are usually secrets or special rares, so match the number on the card." };
      }
      return { id: "number", flag: false, text: "Number " + parsed.n + " is past the printed total (" + total + "). That usually means a secret rare. The saved rarity doesn't say, so check the mark on the card." };
    }
    if (kind === "secret" && label) {
      return { id: "number", flag: true, text: "Number " + parsed.n + " is inside the printed total (" + total + "). Secret rares are usually numbered past that. The saved rarity says " + label + ", so check the corner." };
    }
    return { id: "number", flag: false, text: "Number " + parsed.n + " is inside the printed total (" + total + "). A secret rare is usually numbered past that." };
  }

  function priceItem(label) {
    const text = String(label || "").trim();
    if (!text || text === "—" || text === "-") return null;
    if (/nan|infinity/i.test(text)) return null;
    if (/^[^0-9]*0(?:\.00)?$/.test(text)) return null;
    if (!/\d/.test(text)) return null;
    return { id: "price", flag: false, text: "Price too good? Listings under about half of " + text + " (the price shown here) are a red flag." };
  }

  function checklist(card, context) {
    const src = card || {};
    const ctx = context || {};
    const setId = ctx.setId || src.setId || String(src.id || "").split("-")[0];
    const rawRelease = ctx.releaseDate != null && ctx.releaseDate !== "" ? ctx.releaseDate : (src.releaseDate || "");
    const era = eraFor(rawRelease, setId);
    const view = {
      id: src.id || "",
      name: src.name || "",
      set: ctx.setName || src.set || "",
      setId: setId,
      number: ctx.number != null && ctx.number !== "" ? ctx.number : (src.number || ""),
      rarity: src.rarity || "",
      category: src.category || src.supertype || "",
      hp: src.hp,
      types: src.types || [],
      holo: src.holo,
      variants: src.variants || [],
      variantKey: ctx.variantKey || src.variantKey || ""
    };
    const items = [
      { id: "copyright", flag: false, text: copyrightLine(era) },
      numberItem(view.number, ctx.printedTotal, view.rarity, setId),
      { id: "print", flag: false, text: printLine(era, view) },
      { id: "holo", flag: false, text: holoLine(era, view) },
      { id: "back", flag: false, text: backLine(era) },
      { id: "light", flag: false, text: "Light test: a real card usually has a black layer inside, so a flashlight barely shines through. A bright glow is a red flag." },
      { id: "stock", flag: false, text: stockLine(era) },
      { id: "rip", flag: false, text: "Rip test: don't. A tear would show that black core, and it destroys the card." },
      priceItem(ctx.priceLabel)
    ].filter(Boolean);
    return {
      era: era,
      items: items,
      disclaimer: "A guide, not authentication. Grading companies authenticate cards."
    };
  }

  function normalizeState(raw) {
    const state = blankState();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return state;
    const cards = raw.cards && typeof raw.cards === "object" && !Array.isArray(raw.cards) ? raw.cards : {};
    const order = Array.isArray(raw.order) ? raw.order : Object.keys(cards);
    order.forEach(function (id) {
      const key = cleanId(id);
      if (!key || state.cards[key]) return;
      const list = Array.isArray(cards[key]) ? cards[key] : [];
      const picked = [];
      list.forEach(function (item) {
        const name = cleanItem(item);
        if (name && picked.indexOf(name) < 0) picked.push(name);
      });
      state.cards[key] = picked;
      state.order.push(key);
    });
    while (state.order.length > CAP) {
      const drop = state.order.shift();
      delete state.cards[drop];
    }
    return state;
  }

  function read(storage) {
    if (sessionGen !== storedGen) return normalizeState(session);
    try {
      if (storage && typeof storage.getItem === "function") {
        const raw = storage.getItem(KEY);
        if (raw != null && raw !== "") return normalizeState(JSON.parse(raw));
      }
    } catch (e) {
      return normalizeState(session);
    }
    return normalizeState(session);
  }

  function write(storage, state) {
    const next = normalizeState(state);
    session = next;
    sessionGen += 1;
    try {
      if (storage && typeof storage.setItem === "function") {
        storage.setItem(KEY, JSON.stringify(next));
        storedGen = sessionGen;
      }
    } catch (e) {}
    return next;
  }

  function isChecked(state, cardId, itemId) {
    const card = state && state.cards && state.cards[cleanId(cardId)];
    return Array.isArray(card) && card.indexOf(cleanItem(itemId)) >= 0;
  }

  function setChecked(storage, cardId, itemId, on) {
    const state = read(storage);
    const id = cleanId(cardId);
    const item = cleanItem(itemId);
    if (!id || !item) return state;
    const have = [];
    (state.cards[id] || []).forEach(function (name) { if (have.indexOf(name) < 0) have.push(name); });
    const at = have.indexOf(item);
    if (on && at < 0) have.push(item);
    if (!on && at >= 0) have.splice(at, 1);
    state.cards[id] = have;
    state.order = state.order.filter(function (key) { return key !== id; });
    state.order.push(id);
    return write(storage, state);
  }

  return {
    KEY: KEY,
    ERAS: ERAS,
    eraFor: eraFor,
    copyrightLine: copyrightLine,
    numberItem: numberItem,
    checklist: checklist,
    read: read,
    isChecked: isChecked,
    setChecked: setChecked
  };
});
