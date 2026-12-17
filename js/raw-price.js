/* Headline raw price for one card.
   Loaded as a classic script (window.BinderRawPrice) and as CommonJS.
   It only reads rows already stored in data/scrydex.json. It does not
   fetch Scrydex. Graded sales live on a different array and are never
   a raw price.

   The headline is the card's normal, most common printing. "Latest"
   is the newest saved day with a positive price of at least one cent;
   a later zero does not erase it. Unlimited, normal, and plain holofoil
   come first. 1st Edition, Shadowless, reverse holo, cracked-ice,
   cosmos, and non-e-reader rows are used only when no common printing
   exists. A 1st Edition or Shadowless row priced at or below a common
   printing is never the headline. Inside one rank, the cheaper latest
   price wins, then the printing with more saved days, then the variant
   name that sorts first, so the same card does not hop between printings.

   Standard printings are the finishes and editions in the cache:
   normal, holofoil, reverse holofoil, 1st edition, unlimited,
   shadowless, cracked-ice holo, cosmos holo, and non-e-reader.
   A key is standard when its letters include one of those tokens.

   Oddball rows are left out of that choice. The keys in the cache are:
   jumbo; metal; stamp printings (league, prerelease, staff, expansion,
   Play! Pokémon, Burger King, EB Games, GameStop, Gym Challenge, movie,
   National Championships, Pokémon Rocks America, winner); and signer
   names (jasonKlaczynski, tomRoos, and the other camelCase personal
   names). Oversize, signed, autograph, error, misprint, and miscut are
   excluded the same way when a later sync stores them. The sync already
   drops rows flagged is_signed or is_error, so those words are not keys
   today. An oddball row is the headline only when the card has no
   standard row, and then the price is marked with that variant. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderRawPrice = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ODD = /jumbo|oversize|metal|stamp|signed|autograph|misprint|miscut|error/;
  const STANDARD = /normal|holo|foil|reverse|edition|unlimited|shadowless|cosmos|cracked|ereader/;
  const EDITION_PREMIUM = /firstedition|1stedition|shadowless/;
  const OTHER_PREMIUM = /reverse|cracked|cosmos|nonereader/;
  const COMMON = /unlimited|normal|holo|foil/;

  function normalizeKey(name) {
    return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function isStandardPrinting(name) {
    const key = normalizeKey(name);
    if (!key || ODD.test(key)) return false;
    return STANDARD.test(key);
  }

  /* 0 common base, 1 premium standard, 2 oddball or unknown.
     Premium tokens win over "unlimited" and "holo", so
     unlimitedShadowlessHolofoil stays a Shadowless row. */
  function printingTier(name) {
    const key = normalizeKey(name);
    if (!key || ODD.test(key) || !STANDARD.test(key)) return 2;
    if (EDITION_PREMIUM.test(key) || OTHER_PREMIUM.test(key)) return 1;
    if (COMMON.test(key)) return 0;
    return 1;
  }

  function isEditionPremium(name) {
    const key = normalizeKey(name);
    if (!key || printingTier(name) === 2) return false;
    return EDITION_PREMIUM.test(key);
  }

  function displayLabel(name) {
    return String(name || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function variantTag(name) {
    if (isStandardPrinting(name)) return "";
    const key = normalizeKey(name);
    if (!key) return "";
    if (key.indexOf("jumbo") !== -1 || key.indexOf("oversize") !== -1) return "Jumbo";
    if (key.indexOf("metal") !== -1) return "Metal";
    if (key.indexOf("misprint") !== -1 || key.indexOf("miscut") !== -1 || key.indexOf("error") !== -1) return "Error";
    if (key.indexOf("signed") !== -1 || key.indexOf("autograph") !== -1) return "Signed";
    const label = displayLabel(name);
    if (key.indexOf("stamp") !== -1) return label.length <= 22 ? label : "Stamp";
    return label.length <= 22 ? label : "Signed";
  }

  function cents(value) {
    const n = typeof value === "number" ? value : NaN;
    if (!Number.isFinite(n) || n < 0.01) return null;
    const rounded = Math.round(n * 100) / 100;
    return rounded >= 0.01 ? rounded : null;
  }

  function dayKey(value) {
    const m = String(value || "").match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!m) return 0;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return 0;
    return y * 10000 + mo * 100 + d;
  }

  /* True when next should replace prev. Common printings beat premium
     ones, and any standard printing beats an oddball row. A 1st Edition
     or Shadowless row priced at or below the common printing never
     wins, including an equal price. Inside one rank, the cheaper latest
     price wins, then the longer saved series, then the variant name. */
  function headlineBeats(next, prev) {
    if (!next || !(next.latest > 0) || !next.variant) return false;
    if (!prev) return true;
    const nextTier = printingTier(next.variant);
    const prevTier = printingTier(prev.variant);
    if (isEditionPremium(next.variant) && prevTier === 0 && next.latest <= prev.latest) return false;
    if (isEditionPremium(prev.variant) && nextTier === 0 && prev.latest <= next.latest) return true;
    if (nextTier !== prevTier) return nextTier < prevTier;
    if (next.latest !== prev.latest) return next.latest < prev.latest;
    const nextPoints = next.points > 0 ? next.points : 0;
    const prevPoints = prev.points > 0 ? prev.points : 0;
    if (nextPoints !== prevPoints) return nextPoints > prevPoints;
    return String(next.variant) < String(prev.variant);
  }

  function variantLatest(rec) {
    const rows = rec && Array.isArray(rec.history) ? rec.history : [];
    const byVariant = new Map();
    rows.forEach(row => {
      if (!row || typeof row !== "object") return;
      const price = cents(row.m);
      const day = dayKey(row.d);
      const variant = typeof row.v === "string" ? row.v : "";
      if (!price || !day || !variant) return;
      let bag = byVariant.get(variant);
      if (!bag) {
        bag = { variant, price, day, points: 0 };
        byVariant.set(variant, bag);
      }
      if (!bag.seen) bag.seen = new Set();
      if (!bag.seen.has(day)) {
        bag.seen.add(day);
        bag.points += 1;
      }
      if (day >= bag.day) {
        bag.day = day;
        bag.price = price;
      }
    });
    const out = [];
    byVariant.forEach(bag => {
      out.push({ variant: bag.variant, price: bag.price, day: bag.day, points: bag.points });
    });
    return out;
  }

  function headline(rec) {
    const rows = variantLatest(rec);
    let best = null;
    rows.forEach(row => {
      const candidate = { variant: row.variant, latest: row.price, points: row.points };
      if (headlineBeats(candidate, best)) best = candidate;
    });
    if (!best) return null;
    const oddball = !isStandardPrinting(best.variant);
    return {
      variant: best.variant,
      price: best.latest,
      label: displayLabel(best.variant),
      oddball: oddball,
      tag: oddball ? variantTag(best.variant) : "",
      points: best.points
    };
  }

  return {
    isStandardPrinting,
    printingTier,
    isEditionPremium,
    displayLabel,
    variantTag,
    headlineBeats,
    variantLatest,
    headline
  };
});
