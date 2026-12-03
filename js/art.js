/* Card art sources.
   Loaded as a classic script (window.BinderArt) and as CommonJS.
   TCGdex is the first scan. If that host fails, the next file is
   images.pokemontcg.io under that catalog's set id, which is not always
   the TCGdex id (sv03.5 is sv3pt5, swsh3.5 is swsh35, lc is base6).
   A URL already stored on a card or in the price cache is the last real
   image. The toad placeholder is only for when every real host has failed.
   A host that answers 5xx, or that misses twice with no success, is
   skipped for a few minutes so the next card does not wait on it. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderArt = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const DOWN_MS = 3 * 60 * 1000;
  const TCGDEX = "https://assets.tcgdex.net/";
  const PTCG = "https://images.pokemontcg.io/";
  const SCRY = "https://images.scrydex.com/";

  /* Checked against images.pokemontcg.io (HTTP 200) for a card in each set.
     The generic rule strips TCGdex's zero padding and writes ".5" as "pt5".
     These sets do not follow that rule. */
  const SET_OVERRIDE = {
    lc: "base6",
    "sm3.5": "sm35",
    "sm7.5": "sm75",
    "swsh3.5": "swsh35",
    "swsh4.5": "swsh45",
    "swsh4.5sv": "swsh45sv",
    "swsh10.5": "pgo",
    "swsh12.5gg": "swsh12pt5gg",
    cel25cc: "cel25c",
    "sv10.5b": "zsv10pt5",
    "sv10.5w": "rsv10pt5"
  };

  /* TCGdex serie folder when it is not the leading letters of the set id. */
  const SERIE = { g1: "xy", dc1: "xy" };

  /* The card endpoint leaves image empty and the asset URL 404s.
     Pointing the img at that URL only adds a miss. e-Card holos are
     the same kind of miss and are handled with the H-number rule. */
  const NO_TCGDEX = {
    cel25: 1,
    cel25cc: 1,
    exu: 1,
    swsh9tg: 1,
    swsh10tg: 1,
    swsh11tg: 1,
    swsh12tg: 1,
    "swsh4.5sv": 1,
    "swsh12.5gg": 1
  };

  /* Celebrations Classic Collection keeps the original collector number
     on pokemontcg.io, with an _A/_B suffix when several reprints share it.
     TCGdex numbers them CC001–CC025 in checklist order. */
  const CC = {
    CC001: "2_A",
    CC002: "4_A",
    CC003: "15_A",
    CC004: "73_A",
    CC005: "8_A",
    CC006: "15_B",
    CC007: "15_C",
    CC008: "24_A",
    CC009: "20_A",
    CC010: "66_A",
    CC011: "9_A",
    CC012: "86_A",
    CC013: "88_A",
    CC014: "93_A",
    CC015: "17_A",
    CC016: "15_D",
    CC017: "109_A",
    CC018: "145_A",
    CC019: "107_A",
    CC020: "113_A",
    CC021: "114_A",
    CC022: "54_A",
    CC023: "97_A",
    CC024: "76_A",
    CC025: "60_A"
  };

  function globalRoot() {
    return typeof globalThis !== "undefined" ? globalThis : {};
  }

  function downBook() {
    const g = globalRoot();
    if (!g.__bhArtDown || typeof g.__bhArtDown !== "object") g.__bhArtDown = {};
    return g.__bhArtDown;
  }

  function statBook() {
    const g = globalRoot();
    if (!g.__bhArtStats || typeof g.__bhArtStats !== "object") g.__bhArtStats = {};
    return g.__bhArtStats;
  }

  function clearHosts() {
    const g = globalRoot();
    g.__bhArtDown = {};
    g.__bhArtStats = {};
  }

  function hostOf(url) {
    const match = /^https:\/\/([^/?#]+)/i.exec(String(url || ""));
    return match ? match[1].toLowerCase() : "";
  }

  function markHostDown(host, now) {
    const name = String(host || "").toLowerCase();
    if (!name) return;
    downBook()[name] = (typeof now === "number" ? now : Date.now()) + DOWN_MS;
  }

  function hostDown(host, now) {
    const name = String(host || "").toLowerCase();
    if (!name) return false;
    const book = downBook();
    const until = book[name];
    const time = typeof now === "number" ? now : Date.now();
    if (typeof until !== "number" || until <= time) {
      if (typeof until === "number") delete book[name];
      return false;
    }
    return true;
  }

  function noteImageResult(url, ok, now) {
    const host = hostOf(url);
    if (!host) return;
    const book = statBook();
    const row = book[host] || (book[host] = { wins: 0, fails: 0 });
    if (ok) {
      row.wins += 1;
      row.fails = 0;
      return;
    }
    row.fails += 1;
    if (row.wins === 0 && row.fails >= 2) markHostDown(host, now);
  }

  function failing(host, now) {
    if (hostDown(host, now)) return true;
    const row = statBook()[String(host || "").toLowerCase()];
    return !!(row && row.wins === 0 && row.fails > 0);
  }

  function splitId(id) {
    const text = String(id || "");
    const cut = text.lastIndexOf("-");
    if (cut <= 0 || cut === text.length - 1) return { setId: "", number: "" };
    return { setId: text.slice(0, cut), number: text.slice(cut + 1) };
  }

  function ptcgSet(setId) {
    const id = String(setId || "");
    if (!id) return "";
    if (SET_OVERRIDE[id]) return SET_OVERRIDE[id];
    const match = /^([a-z]+)(\d+)(\.5)?$/i.exec(id);
    if (!match) return id.toLowerCase();
    return match[1].toLowerCase() + String(parseInt(match[2], 10)) + (match[3] ? "pt5" : "");
  }

  function ptcgNumber(setId, number) {
    const raw = String(number == null ? "" : number).trim();
    const set = String(setId || "");
    if (!raw) return "";
    if (set === "cel25cc" || set === "cel25c") {
      const key = /^cc\d+$/i.test(raw) ? raw.toUpperCase() : (/^\d+$/.test(raw) ? "CC" + raw.padStart(3, "0") : raw.toUpperCase());
      if (CC[key]) return CC[key];
    }
    if ((set === "ecard2" || set === "ecard3") && /^h\d+$/i.test(raw)) {
      const n = parseInt(raw.replace(/\D/g, ""), 10);
      return Number.isFinite(n) ? "H" + String(n) : "";
    }
    if (/^\d+$/.test(raw)) {
      const n = parseInt(raw, 10);
      return Number.isFinite(n) ? String(n) : "";
    }
    const pref = /^([A-Za-z]+)(\d+)$/.exec(raw);
    if (pref) return pref[1].toUpperCase() + pref[2];
    return raw;
  }

  function ptcgUrl(setId, number) {
    const set = ptcgSet(setId);
    const num = ptcgNumber(setId, number);
    if (!set || !num) return "";
    return PTCG + set + "/" + num + ".png";
  }

  function serieOf(setId, hint) {
    if (SERIE[setId]) return SERIE[setId];
    const hinted = String(hint || "").trim().toLowerCase();
    if (/^[a-z][a-z0-9]*$/.test(hinted)) return hinted;
    const match = /^[a-z]+/i.exec(String(setId || ""));
    return match ? match[0].toLowerCase() : "";
  }

  function ecardHolo(setId, number) {
    return (setId === "ecard2" || setId === "ecard3") && /^h\d+$/i.test(String(number || ""));
  }

  function tcgdexBase(setId, number, hint) {
    const set = String(setId || "");
    const local = String(number == null ? "" : number).trim();
    if (!set || !local) return "";
    if (NO_TCGDEX[set] || ecardHolo(set, local)) return "";
    const serie = serieOf(set, hint);
    if (!serie) return "";
    return TCGDEX + "en/" + serie + "/" + set + "/" + local;
  }

  function parts(setId, number, hint) {
    const set = String(setId || "");
    const local = String(number == null ? "" : number).trim();
    const blank = { image: "", thumb: "", img: "", backup: "", setId: set, number: local };
    if (!set || !local) return blank;
    const png = ptcgUrl(set, local);
    const base = tcgdexBase(set, local, hint);
    if (!base) return { image: "", thumb: png, img: png, backup: png, setId: set, number: local };
    return {
      image: base,
      thumb: base + "/low.webp",
      img: base + "/high.webp",
      backup: png,
      setId: set,
      number: local
    };
  }

  function artFor(id) {
    const parsed = splitId(id);
    return parts(parsed.setId, parsed.number);
  }

  function ptcgFromTcgdexUrl(url) {
    const text = String(url || "").split("?")[0];
    const match = text.match(/^https:\/\/assets\.tcgdex\.net\/en\/[^/]+\/([^/]+)\/([^/]+?)(?:\/(?:low|high)\.(?:webp|png))?$/i);
    if (!match) return "";
    let number = match[2];
    try { number = decodeURIComponent(number); } catch (e) {}
    return ptcgUrl(match[1], number);
  }

  function fileUrl(url) {
    if (typeof url !== "string") return "";
    const text = url.trim();
    if (!text || text.length > 300) return "";
    if (text.indexOf("..") !== -1) return "";
    if (text.startsWith(TCGDEX)) {
      if (/\/(?:low|high)\.(?:webp|png)(?:\?|$)/i.test(text)) return text;
      if (/\.(?:webp|png|jpe?g)(?:\?|$)/i.test(text)) return text;
      return "";
    }
    if (text.startsWith(PTCG)) return /\.png(?:\?|$)/i.test(text) ? text : "";
    if (text.startsWith(SCRY)) {
      if (/\.(?:webp|png|jpe?g)(?:\?|$)/i.test(text)) return text;
      if (/\/(?:small|large)(?:\?|$)/i.test(text)) return text;
      return "";
    }
    return "";
  }

  function urlsFromRecord(record) {
    const out = [];
    const push = value => {
      const url = fileUrl(value);
      if (url && out.indexOf(url) === -1) out.push(url);
    };
    if (!record || typeof record !== "object") return out;
    push(record.thumb);
    push(record.img);
    push(record.backup);
    const images = record.images;
    if (images && typeof images === "object") {
      push(images.small);
      push(images.large);
      push(images.hires);
    }
    Object.keys(record).forEach(key => {
      if (key === "images") return;
      const value = record[key];
      if (typeof value === "string") push(value);
    });
    return out;
  }

  function expandBase(url) {
    const text = String(url || "").split("?")[0];
    if (!text.startsWith(TCGDEX)) return [];
    const base = text.replace(/\/(?:low|high)\.(?:webp|png)$/i, "");
    if (!/^https:\/\/assets\.tcgdex\.net\/en\/[^/]+\/[^/]+\/[^/]+$/.test(base)) return [];
    return [base + "/low.webp", base + "/high.webp"];
  }

  function unique(list) {
    const out = [];
    list.forEach(url => { if (url && out.indexOf(url) === -1) out.push(url); });
    return out;
  }

  function orderTcg(urls, large) {
    const low = [];
    const high = [];
    const rest = [];
    urls.forEach(url => {
      if (/\/low\.webp(?:\?|$)/i.test(url)) low.push(url);
      else if (/\/high\.(?:webp|png)(?:\?|$)/i.test(url)) high.push(url);
      else rest.push(url);
    });
    return unique((large ? high : low).concat(large ? low : high, rest));
  }

  function chain(card, opts) {
    const options = opts || {};
    const obj = card && typeof card === "object" ? card : { id: card };
    const parsed = splitId(obj.id);
    const setId = String(obj.setId || parsed.setId || "");
    const number = String(obj.number || obj.localId || obj.num || parsed.number || "");
    const hint = obj.serie || obj.serieId || "";
    const tcg = [];
    const ptcg = [];
    const other = [];
    const take = value => {
      const url = fileUrl(value);
      if (!url || hostDown(hostOf(url))) return;
      if (url.startsWith(TCGDEX)) tcg.push(url);
      else if (url.startsWith(PTCG)) ptcg.push(url);
      else other.push(url);
    };
    /* A card that already names its scan keeps that file. Guessing a second
       TCGdex path would paint a different picture over the one we were given. */
    const hasOwn = [obj.image, obj.thumb, obj.img, obj.backup].some(value => fileUrl(value) || expandBase(value).length);
    if (!hasOwn) expandBase(tcgdexBase(setId, number, hint)).forEach(take);
    expandBase(obj.image).forEach(take);
    take(obj.thumb);
    take(obj.img);
    take(obj.backup);
    take(ptcgUrl(setId, number));
    urlsFromRecord(options.record).forEach(take);
    (Array.isArray(options.extra) ? options.extra : []).forEach(take);
    return orderTcg(tcg, !!options.large).concat(unique(ptcg), unique(other));
  }

  function bare(url) {
    return String(url || "").split("?")[0];
  }

  function nextUrl(urls, current) {
    const list = Array.isArray(urls) ? urls : [];
    const now = bare(current);
    let passed = !now;
    for (let i = 0; i < list.length; i++) {
      const url = list[i];
      if (!passed) {
        if (bare(url) === now) passed = true;
        continue;
      }
      if (!url || bare(url) === now) continue;
      if (hostDown(hostOf(url))) continue;
      return url;
    }
    if (!passed) {
      for (let i = 0; i < list.length; i++) {
        const url = list[i];
        if (!url || bare(url) === now) continue;
        if (hostDown(hostOf(url))) continue;
        return url;
      }
    }
    return "";
  }

  function step(img) {
    if (!img || !img.getAttribute) return false;
    const current = img.currentSrc || img.getAttribute("src") || "";
    noteImageResult(current, false);
    const more = String(img.getAttribute("data-art") || "").split("|").filter(Boolean);
    const urls = [];
    const push = value => { if (value && urls.indexOf(value) === -1) urls.push(value); };
    push(current);
    more.forEach(push);
    const next = nextUrl(urls, current);
    if (!next) return false;
    const rest = [];
    let seen = false;
    urls.forEach(url => {
      if (!seen) {
        if (bare(url) === bare(next)) seen = true;
        return;
      }
      rest.push(url);
    });
    img.setAttribute("data-art", rest.join("|"));
    img.src = next;
    return true;
  }

  return {
    DOWN_MS: DOWN_MS,
    SET_OVERRIDE: SET_OVERRIDE,
    CC: CC,
    artFor: artFor,
    parts: parts,
    ptcgSet: ptcgSet,
    ptcgNumber: ptcgNumber,
    ptcgUrl: ptcgUrl,
    tcgdexBase: tcgdexBase,
    ptcgFromTcgdexUrl: ptcgFromTcgdexUrl,
    urlsFromRecord: urlsFromRecord,
    chain: chain,
    hostOf: hostOf,
    hostDown: hostDown,
    markHostDown: markHostDown,
    noteImageResult: noteImageResult,
    failing: failing,
    clearHosts: clearHosts,
    nextUrl: nextUrl,
    step: step
  };
});
