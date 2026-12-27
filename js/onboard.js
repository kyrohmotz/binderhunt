/* Start your hunt: first-visit onboarding for the swipe deck.
   Three skippable steps pick favorite Pokémon, an era, and a budget.
   Era and budget go through the existing swipe filters. Favorite
   Pokémon bias the deck and never hard-filter it empty. Completion
   lives in bh.onboard.v1. Loaded as a classic script
   (window.BinderOnboard) and as CommonJS. Does not call Scrydex. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BinderOnboard = api;
  if (typeof document !== "undefined" && document.getElementById && document.getElementById("onboard") && api.install) {
    api.install();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEY = "bh.onboard.v1";
  const FAVORITE_MAX = 3;
  const TOO_FEW = 8;
  const POPULAR = ["Pikachu", "Charizard", "Eevee", "Gengar", "Mewtwo", "Umbreon", "Lucario", "Greninja", "Snorlax", "Rayquaza", "Mimikyu", "Gardevoir", "Mew", "Lugia"];
  const ERA_CHOICES = [
    { id: "vintage", label: "Vintage", era: "vintage", hint: "WotC sets" },
    { id: "modern", label: "Modern", era: "svmega", hint: "SV / Mega" },
    { id: "any", label: "Any era", era: "", hint: "The whole hunt" }
  ];
  const BUDGET_CHOICES = [
    { id: "under5", label: "Under $5", max: 5 },
    { id: "under25", label: "Under $25", max: 25 },
    { id: "under100", label: "Under $100", max: 100 },
    { id: "any", label: "Any", max: null }
  ];

  let installed = false;
  let step = 1;
  let mode = "first";
  let favorites = [];
  let eraChoice = "any";
  let budgetChoice = "any";
  let opener = null;
  let speciesCache = null;
  let censusJob = null;
  let previewGen = 0;

  function readJson(storage, key) {
    try {
      const raw = storage && storage.getItem ? storage.getItem(key) : null;
      if (raw == null || raw === "") return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function cleanName(value) {
    if (typeof value !== "string") return "";
    return value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 24);
  }

  function sameName(a, b) {
    return String(a || "").toLowerCase() === String(b || "").toLowerCase();
  }

  function uniqueNames(list, max) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach(item => {
      const name = cleanName(item);
      if (!name || out.some(have => sameName(have, name)) || out.length >= (max || 24)) return;
      out.push(name);
    });
    return out;
  }

  function huntFootprint(storage) {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return false;
    const wish = readJson(store, "binderhuntWish");
    if (Array.isArray(wish) && wish.some(card => card && card.id)) return true;
    const binders = readJson(store, "bh.binders.v1");
    if (binders && Array.isArray(binders.binders) && binders.binders.length) return true;
    const owned = readJson(store, "bh.owned.v1");
    const ownedIds = Array.isArray(owned) ? owned : (owned && Array.isArray(owned.ids) ? owned.ids : []);
    if (ownedIds.length) return true;
    const filters = readJson(store, "bh.filters.v3");
    if (filters && typeof filters === "object" && !Array.isArray(filters)) {
      if (filters.set || filters.type || filters.era || filters.artist || filters.gem || filters.graded || filters.pricePreset) return true;
      if (filters.min != null || filters.max != null) return true;
      if (Array.isArray(filters.names) && filters.names.length) return true;
      if (Array.isArray(filters.rarities) && filters.rarities.length) return true;
    }
    const pwa = readJson(store, "bh.pwa.v1");
    if (pwa && Number(pwa.swipes) > 0) return true;
    const log = readJson(store, "bh.log.v1");
    if (log && Array.isArray(log.events) && log.events.length) return true;
    const wrapped = readJson(store, "bh.wrapped.v1");
    if (wrapped && (Number(wrapped.swipes) > 0 || Number(wrapped.saves) > 0 || Number(wrapped.owns) > 0)) return true;
    return false;
  }

  function loadSaved(storage) {
    const raw = readJson(storage || (typeof localStorage !== "undefined" ? localStorage : null), KEY);
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
  }

  function shouldShowFirstVisit(storage) {
    const saved = loadSaved(storage);
    if (saved && saved.done) return false;
    return !huntFootprint(storage);
  }

  function eraFilter(choice) {
    const row = ERA_CHOICES.find(item => item.id === choice);
    return row ? row.era : "";
  }

  function budgetMax(choice) {
    const row = BUDGET_CHOICES.find(item => item.id === choice);
    return row ? row.max : null;
  }

  function draftFilters(state) {
    const src = state || {};
    return {
      set: "",
      rarities: [],
      era: eraFilter(src.eraChoice || src.era || "any"),
      type: "",
      names: [],
      artist: "",
      min: null,
      max: budgetMax(src.budgetChoice || src.budget || "any"),
      pricePreset: "",
      graded: false,
      gem: false
    };
  }

  function favoriteNames(saved) {
    const raw = saved || loadSaved();
    if (!raw || raw.skipped) return [];
    return uniqueNames(raw.favorites || raw.custom || [], FAVORITE_MAX);
  }

  function speciesHit(cardName, species) {
    if (typeof rootSpeciesHit === "function") return rootSpeciesHit(cardName, species);
    const n = String(cardName || "").toLowerCase();
    const s = String(species || "").toLowerCase().trim();
    if (!s) return false;
    if (n === s) return true;
    const edges = [" ", "-"];
    for (let i = 0; i < edges.length; i++) {
      if (n.startsWith(s + edges[i]) || n.endsWith(edges[i] + s)) return true;
      for (let j = 0; j < edges.length; j++) {
        if (n.includes(edges[i] + s + edges[j])) return true;
      }
    }
    return false;
  }

  function rootSpeciesHit(cardName, species) {
    try {
      if (typeof globalThis !== "undefined" && typeof globalThis.speciesHit === "function") return globalThis.speciesHit(cardName, species);
    } catch (e) {}
    return false;
  }

  function namesInText(text) {
    const found = [];
    String(text || "").split(/\n/).forEach(line => {
      const mark = line.indexOf("#");
      if (mark < 0) return;
      const rest = line.slice(mark + 1);
      const name = cleanName(rest.split("·")[0] || "");
      if (name) found.push(name);
    });
    return found;
  }

  function popularFromCache(speciesList, cardNames) {
    const species = uniqueNames(speciesList, 2000);
    const cards = Array.isArray(cardNames) ? cardNames : [];
    const present = POPULAR.filter(name => {
      if (species.length && !species.some(item => sameName(item, name))) return false;
      if (!cards.length) return true;
      return cards.some(card => speciesHit(card, name));
    });
    return present.length ? present : POPULAR.slice(0, 12);
  }

  function searchSpecies(query, speciesList, limit) {
    const q = cleanName(query).toLowerCase();
    if (!q) return [];
    const max = limit || 8;
    return uniqueNames(speciesList, 2000).filter(name => name.toLowerCase().includes(q)).slice(0, max);
  }

  function toggleFavorite(list, name) {
    const next = uniqueNames(list, FAVORITE_MAX);
    const clean = cleanName(name);
    if (!clean) return next;
    const index = next.findIndex(item => sameName(item, clean));
    if (index >= 0) {
      next.splice(index, 1);
      return next;
    }
    if (next.length >= FAVORITE_MAX) return next;
    next.push(clean);
    return next;
  }

  function tooFew(passes) {
    const n = typeof passes === "number" && Number.isFinite(passes) ? passes : 0;
    return n < TOO_FEW;
  }

  function factsFor(filters) {
    const facts = [];
    if (filters && filters.era) facts.push({ key: "era", label: filters.era === "vintage" ? "Vintage" : "Modern", locked: false });
    if (filters && (filters.max != null || filters.min != null || filters.pricePreset)) {
      const label = filters.max != null ? "Under $" + filters.max : "Price";
      facts.push({ key: "price", label: label, locked: false });
    }
    return facts;
  }

  function planLoosen(cards, filters, ux) {
    const apiUx = ux || (typeof BinderFilterUx !== "undefined" ? BinderFilterUx : null);
    if (!apiUx || typeof apiUx.countCards !== "function") return { filters: filters, loosened: [], passes: 0 };
    let spec = apiUx.sanitizeFilters ? apiUx.sanitizeFilters(filters) : filters;
    const loosened = [];
    let counted = apiUx.countCards(cards, spec, { closed: true });
    let guard = 0;
    while (tooFew(counted.passes) && guard < 4) {
      guard += 1;
      const facts = factsFor(spec);
      if (!facts.length) break;
      const tight = apiUx.mostRestrictive(cards, spec, facts, { closed: true });
      if (!tight || !tight.key) break;
      spec = apiUx.clearKey(spec, tight.key);
      loosened.push(tight.key);
      counted = apiUx.countCards(cards, spec, { closed: true });
    }
    return { filters: spec, loosened: loosened, passes: counted.passes, unchecked: counted.unchecked };
  }

  function esc(value) {
    if (typeof globalThis !== "undefined" && typeof globalThis.esc === "function") return globalThis.esc(value);
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function layer() {
    return typeof document !== "undefined" ? document.getElementById("onboard") : null;
  }

  function saveRecord(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  function currentDraft() {
    return { favorites: favorites.slice(), eraChoice: eraChoice, budgetChoice: budgetChoice };
  }

  async function loadSpecies() {
    if (speciesCache) return speciesCache;
    let names = [];
    try {
      const res = await fetch("data/dex.json", { cache: "no-cache" });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.names)) names = data.names;
      }
    } catch (e) {}
    if (!names.length && typeof MON_LIST !== "undefined") names = MON_LIST.slice();
    speciesCache = uniqueNames(names, 2000);
    return speciesCache;
  }

  async function loadCensusCards() {
    if (censusJob) return censusJob;
    censusJob = (async () => {
      const ux = typeof BinderFilterUx !== "undefined" ? BinderFilterUx : null;
      if (ux && typeof ux.ensureCensus === "function") {
        try { await ux.ensureCensus(); } catch (e) {}
        if (typeof ux.getCensus === "function") return ux.getCensus() || [];
      }
      try {
        const [seedText, daily, fx] = await Promise.all([
          fetch("data/scrydex-seed.txt", { cache: "no-cache" }).then(res => res.ok ? res.text() : "").catch(() => ""),
          fetch("data/daily.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null),
          fetch("data/fx.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null)
        ]);
        const rate = fx && Number(fx.eurUsd);
        if (ux && typeof ux.buildCensus === "function") return ux.buildCensus(seedText, daily && daily.pool, Number.isFinite(rate) && rate > 0 ? rate : 0);
        return ux && typeof ux.parseSeed === "function" ? ux.parseSeed(seedText, Number.isFinite(rate) && rate > 0 ? rate : 0) : [];
      } catch (e) {
        return [];
      }
    })();
    return censusJob;
  }

  function paintCount(text) {
    const node = document.getElementById("onboardCount");
    if (node) node.textContent = text || "";
  }

  async function refreshPreview() {
    const gen = ++previewGen;
    paintCount("Counting cards that fit…");
    const ux = typeof BinderFilterUx !== "undefined" ? BinderFilterUx : null;
    const cards = await loadCensusCards();
    if (gen !== previewGen) return;
    const spec = draftFilters(currentDraft());
    if (!ux || !cards.length) {
      paintCount("The hunt will search the full catalog.");
      return;
    }
    const counted = ux.countCards(cards, spec, { closed: true });
    const copy = ux.presentCount(spec, { passes: counted.passes, unchecked: counted.unchecked });
    let text = copy && copy.text ? copy.text : ux.matchLabel(counted.passes);
    if (tooFew(counted.passes) && factsFor(spec).length) {
      const plan = planLoosen(cards, spec, ux);
      if (plan.loosened.length) text += " We'll loosen a tight filter so the deck stays full.";
    }
    paintCount(text);
  }

  function bindPicks(root) {
    root.querySelectorAll("[data-fav]").forEach(btn => {
      btn.onclick = () => {
        if (typeof popBtn === "function") popBtn(btn);
        const name = btn.getAttribute("data-fav");
        const before = favorites.length;
        favorites = toggleFavorite(favorites, name);
        if (before === FAVORITE_MAX && favorites.length === FAVORITE_MAX && !favorites.some(item => sameName(item, name))) {
          if (typeof announce === "function") announce("Pick up to 3 favorite Pokémon.");
        }
        render();
      };
    });
  }

  async function render() {
    const title = document.getElementById("onboardTitle");
    const sub = document.getElementById("onboardSub");
    const stepEl = document.getElementById("onboardStep");
    const body = document.getElementById("onboardBody");
    const back = document.getElementById("onboardBack");
    const next = document.getElementById("onboardNext");
    if (!title || !body || !next) return;
    back.hidden = step === 1;
    stepEl.textContent = step + " of 3";
    if (step === 1) {
      title.textContent = "Start your hunt";
      sub.textContent = "Pick up to 3 favorite Pokémon. We'll mix them in, not hide everyone else.";
      next.textContent = "Next";
      const species = await loadSpecies();
      const cards = await loadCensusCards();
      const popular = popularFromCache(species, (cards || []).map(card => card && card.name).filter(Boolean));
      const extra = favorites.filter(name => !popular.some(item => sameName(item, name)));
      body.innerHTML = `<p class="fine" id="onboardFavCount">${favorites.length} of ${FAVORITE_MAX} picked</p><div class="onboard-grid" role="group" aria-label="Popular Pokémon">${popular.map(name => {
        const on = favorites.some(item => sameName(item, name));
        return `<button type="button" class="huntpick onboard-tile${on ? " on" : ""}" aria-pressed="${on ? "true" : "false"}" data-fav="${esc(name)}">${esc(name)}</button>`;
      }).join("")}${extra.map(name => `<button type="button" class="huntpick onboard-tile on" aria-pressed="true" data-fav="${esc(name)}">${esc(name)}</button>`).join("")}</div><div class="searchrow"><input id="obFind" type="search" placeholder="Search a Pokémon" aria-label="Search a Pokémon" enterkeyhint="search" autocomplete="off"></div><div class="suggest" id="obSuggest" role="listbox" aria-label="Search results"></div>`;
      bindPicks(body);
      const find = document.getElementById("obFind");
      const addName = name => {
        favorites = toggleFavorite(favorites, name);
        render();
      };
      find.oninput = () => {
        const box = document.getElementById("obSuggest");
        const hits = searchSpecies(find.value, species, 8);
        box.innerHTML = hits.map(name => `<button type="button" class="huntpick" data-add="${esc(name)}">${esc(name)}</button>`).join("");
        box.querySelectorAll("[data-add]").forEach(btn => btn.onclick = () => { if (typeof popBtn === "function") popBtn(btn); addName(btn.dataset.add); });
      };
      find.onkeydown = event => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        const hits = searchSpecies(find.value, species, 1);
        const name = hits[0] || cleanName(find.value);
        if (name) addName(name);
      };
      find.focus();
    } else if (step === 2) {
      title.textContent = "Eras you love";
      sub.textContent = "Vintage, modern, or the whole hunt.";
      next.textContent = "Next";
      body.innerHTML = `<div class="onboard-grid onboard-eras" role="group" aria-label="Era">${ERA_CHOICES.map(choice => {
        const on = eraChoice === choice.id;
        return `<button type="button" class="huntpick onboard-tile${on ? " on" : ""}" aria-pressed="${on ? "true" : "false"}" data-era-choice="${esc(choice.id)}"><b>${esc(choice.label)}</b><span class="fine">${esc(choice.hint)}</span></button>`;
      }).join("")}</div>`;
      body.querySelectorAll("[data-era-choice]").forEach(btn => btn.onclick = () => {
        if (typeof popBtn === "function") popBtn(btn);
        eraChoice = btn.getAttribute("data-era-choice") || "any";
        render();
      });
      const selected = body.querySelector("[aria-pressed='true']") || body.querySelector("button");
      if (selected) selected.focus();
    } else {
      title.textContent = "Pick a budget";
      sub.textContent = "Raw headline prices for the common printing.";
      next.textContent = "Start hunting";
      body.innerHTML = `<div class="onboard-grid onboard-budget" role="group" aria-label="Budget">${BUDGET_CHOICES.map(choice => {
        const on = budgetChoice === choice.id;
        return `<button type="button" class="huntpick onboard-tile${on ? " on" : ""}" aria-pressed="${on ? "true" : "false"}" data-budget-choice="${esc(choice.id)}">${esc(choice.label)}</button>`;
      }).join("")}</div><p class="onboard-count" id="onboardCount" role="status" aria-live="polite">Counting cards that fit…</p>`;
      body.querySelectorAll("[data-budget-choice]").forEach(btn => btn.onclick = () => {
        if (typeof popBtn === "function") popBtn(btn);
        budgetChoice = btn.getAttribute("data-budget-choice") || "any";
        render();
      });
      const selected = body.querySelector("[aria-pressed='true']") || body.querySelector("button");
      if (selected) selected.focus();
      refreshPreview();
    }
  }

  function close(restore) {
    const box = layer();
    if (box) box.hidden = true;
    const back = opener;
    opener = null;
    if (typeof syncInert === "function") syncInert();
    if (restore !== false) {
      if (back && back.isConnected && typeof back.focus === "function") back.focus();
      else if (typeof deck !== "undefined" && deck) deck.focus();
    }
    if (typeof syncActs === "function") syncActs();
    try { document.dispatchEvent(new CustomEvent("bh-onboard-closed")); } catch (e) {}
    try { bhOnboardPending = false; } catch (e) {}
  }

  function open(nextMode) {
    const saved = loadSaved() || {};
    mode = nextMode || "first";
    step = 1;
    if (mode === "retake") {
      favorites = uniqueNames(saved.favorites || saved.custom || [], FAVORITE_MAX);
      eraChoice = ERA_CHOICES.some(item => item.id === saved.eraChoice) ? saved.eraChoice : (saved.era === "vintage" ? "vintage" : (saved.era === "svmega" ? "modern" : "any"));
      budgetChoice = BUDGET_CHOICES.some(item => item.id === saved.budgetChoice) ? saved.budgetChoice : "any";
    } else {
      favorites = [];
      eraChoice = "any";
      budgetChoice = "any";
    }
    const active = document.activeElement;
    const box = layer();
    if (active && active !== document.body && box && !box.contains(active)) opener = active;
    if (box) box.hidden = false;
    if (typeof syncInert === "function") syncInert();
    render();
  }

  function skip() {
    if (mode !== "retake") {
      saveRecord({ done: true, skipped: true, favorites: [], eraChoice: "any", budgetChoice: "any", era: "", budget: "", at: Date.now() });
      if (typeof countEvent === "function") countEvent("onboard-skip");
    }
    close();
    if (mode !== "retake" && typeof maybeInstallHint === "function") maybeInstallHint();
  }

  async function finish() {
    if (step < 3) {
      step += 1;
      render();
      return;
    }
    const draft = currentDraft();
    let spec = draftFilters(draft);
    const cards = await loadCensusCards();
    const ux = typeof BinderFilterUx !== "undefined" ? BinderFilterUx : null;
    let loosened = [];
    if (ux && cards.length) {
      const plan = planLoosen(cards, spec, ux);
      spec = plan.filters;
      loosened = plan.loosened;
    }
    if (typeof dropHeldFilters === "function") dropHeldFilters();
    if (typeof blankFilters === "function") filters = blankFilters();
    filters.names = [];
    filters.era = spec.era || "";
    filters.pricePreset = "";
    filters.min = null;
    filters.max = spec.max;
    saveRecord({
      done: true,
      skipped: !draft.favorites.length && !filters.era && filters.max == null,
      favorites: draft.favorites.slice(),
      eraChoice: loosened.indexOf("era") >= 0 ? "any" : draft.eraChoice,
      budgetChoice: loosened.indexOf("price") >= 0 ? "any" : draft.budgetChoice,
      era: filters.era,
      budget: filters.max,
      loosened: loosened,
      at: Date.now()
    });
    close();
    if (mode !== "retake" && typeof countEvent === "function") countEvent("onboard-done");
    if (typeof saveFilters === "function") saveFilters();
    if (typeof restart === "function") restart();
    const bits = [];
    if (draft.favorites.length) bits.push(draft.favorites.join(", "));
    if (filters.era && typeof eraLabel === "function") bits.push(eraLabel(filters.era));
    if (filters.max != null && typeof priceLabel === "function") bits.push(priceLabel());
    if (typeof announce === "function") {
      announce(bits.length ? "Hunting " + bits.join(" · ") + ". Favorites mix in without hiding other cards." : "A mixed hunt. The chips up top can narrow it.");
    }
    if (typeof maybeInstallHint === "function") maybeInstallHint();
  }

  function onKey(event) {
    const box = layer();
    if (!box || box.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      skip();
    }
  }

  function install() {
    if (installed || typeof document === "undefined") return;
    const box = layer();
    if (!box) return;
    installed = true;
    const skipBtn = document.getElementById("onboardSkip");
    const backBtn = document.getElementById("onboardBack");
    const nextBtn = document.getElementById("onboardNext");
    if (skipBtn) skipBtn.onclick = skip;
    if (backBtn) backBtn.onclick = () => { if (step > 1) { step -= 1; render(); } };
    if (nextBtn) nextBtn.onclick = () => { finish(); };
    document.addEventListener("keydown", onKey);
  }

  return {
    KEY: KEY,
    FAVORITE_MAX: FAVORITE_MAX,
    TOO_FEW: TOO_FEW,
    POPULAR: POPULAR,
    ERA_CHOICES: ERA_CHOICES,
    BUDGET_CHOICES: BUDGET_CHOICES,
    huntFootprint: huntFootprint,
    shouldShowFirstVisit: shouldShowFirstVisit,
    loadSaved: loadSaved,
    eraFilter: eraFilter,
    budgetMax: budgetMax,
    draftFilters: draftFilters,
    favoriteNames: favoriteNames,
    popularFromCache: popularFromCache,
    searchSpecies: searchSpecies,
    toggleFavorite: toggleFavorite,
    tooFew: tooFew,
    planLoosen: planLoosen,
    factsFor: factsFor,
    namesInText: namesInText,
    install: install,
    open: open,
    close: close,
    skip: skip,
    finish: finish
  };
});
