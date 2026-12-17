/* Trophy shelf and the one-at-a-time milestone toast.
   Loaded with the page. It only reads storage and data already in memory. */
(function () {
  let hostEl = null;
  let toastEl = null;
  let queue = [];
  let showing = false;
  let hideTimer = 0;
  const toasted = new Set();

  function reduceMotion() {
    try {
      const root = document.documentElement;
      if (root.classList.contains("motion-on")) return false;
      if (root.classList.contains("reduce")) return true;
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function ensureCss() {
    if (document.querySelector('link[rel="stylesheet"][href="css/milestones.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/milestones.css";
    document.head.appendChild(link);
  }

  function speciesNames() {
    if (!window.BinderBrowse || typeof BinderBrowse.pokemonSpecies !== "function") return null;
    if (typeof scrydex === "undefined" || !scrydex || !scrydex.ready || !scrydex.cards) return null;
    const ids = typeof ownedIds !== "undefined" && ownedIds ? [...ownedIds] : [];
    const names = [];
    ids.forEach(id => {
      const rec = scrydex.cards[id];
      const cardName = rec && typeof rec.name === "string" ? rec.name : "";
      if (!cardName) return;
      let species = "";
      try { species = BinderBrowse.pokemonSpecies(cardName) || ""; } catch (e) { species = ""; }
      if (species) names.push(species);
    });
    return names;
  }

  function collect(opts) {
    const M = window.BinderMilestones;
    if (!M) return null;
    const extras = {
      wishIds: (typeof wish !== "undefined" && Array.isArray(wish) ? wish : []).map(card => card && card.id).filter(Boolean),
      ownedIds: (typeof ownedIds !== "undefined" && ownedIds ? [...ownedIds] : []),
      today: window.BinderDaily && BinderDaily.nyDateISO ? BinderDaily.nyDateISO(new Date()) : ""
    };
    if (typeof binderState !== "undefined" && binderState && Array.isArray(binderState.binders)) extras.binders = binderState.binders;
    // Indexing the price cache is the slow part. The tick that follows
    // the cache landing stays on storage so it does not stall the hunt.
    if (!(opts && opts.lite)) {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.ready && scrydex.cards) extras.cards = scrydex.cards;
      const names = speciesNames();
      if (names) extras.speciesNames = names;
    }
    return M.readSnapshot(window.localStorage, extras);
  }

  function shelf() {
    if (hostEl && hostEl.isConnected) return hostEl;
    hostEl = document.getElementById("milestoneHost");
    return hostEl;
  }

  function paint(model) {
    const el = shelf();
    if (!el || !window.BinderMilestones) return;
    el.innerHTML = BinderMilestones.markup(model);
  }

  function ensureToast() {
    if (toastEl && toastEl.isConnected) return toastEl;
    toastEl = document.getElementById("milestoneToast");
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "milestoneToast";
      toastEl.className = "milestone-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      toastEl.setAttribute("aria-atomic", "true");
      toastEl.hidden = true;
      toastEl.innerHTML = `<span class="milestone-emoji" data-emoji aria-hidden="true">🏆</span><span class="milestone-toast-copy"><b data-cheer></b><span class="milestone-toast-line" data-line></span></span>`;
      document.body.appendChild(toastEl);
    }
    return toastEl;
  }

  function hideToast() {
    hideTimer = 0;
    if (toastEl) {
      toastEl.hidden = true;
      toastEl.classList.remove("is-on");
    }
    showing = false;
    pump();
  }

  function showToast(item) {
    const toast = ensureToast();
    const reduce = reduceMotion();
    const cheer = item.cheer || item.title || "Milestone";
    const line = item.done || item.cheer || "";
    toast.hidden = false;
    toast.classList.toggle("is-on", !reduce);
    const emoji = toast.querySelector("[data-emoji]");
    const heading = toast.querySelector("[data-cheer]");
    const detail = toast.querySelector("[data-line]");
    if (emoji) emoji.textContent = item.emoji || "🏆";
    if (heading) heading.textContent = "";
    if (detail) detail.textContent = "";
    if (heading) heading.textContent = cheer;
    if (detail) detail.textContent = line;
  }

  function pump() {
    if (showing || !queue.length) return;
    const item = queue.shift();
    if (!item) return;
    showing = true;
    showToast(item);
    const wait = reduceMotion() ? 2600 : 3400;
    hideTimer = window.setTimeout(hideToast, wait);
  }

  function enqueue(item) {
    if (!item || !item.id || toasted.has(item.id) || queue.some(row => row.id === item.id)) return;
    toasted.add(item.id);
    queue.push(item);
    pump();
  }

  let shown = null;

  function sync(opts) {
    if (!window.BinderMilestones) return null;
    let model = null;
    let result = null;
    try {
      model = collect(opts);
      if (!model) return null;
      result = BinderMilestones.reconcile(window.localStorage, model);
    } catch (e) {
      return null;
    }
    // A storage-only pass must not paint over trophies that came from the catalog.
    if (!(opts && opts.lite)) {
      shown = BinderMilestones.keepShelf(shown, model);
      paint(shown);
    }
    (result.celebrate || []).forEach(enqueue);
    return result;
  }

  function mount(el) {
    hostEl = el || document.getElementById("milestoneHost");
    ensureCss();
    return sync();
  }

  function boot() {
    ensureCss();
    // Storage only. Scanning the price cache here delays the hunt's match count.
    try { sync({ lite: true }); } catch (e) {}
  }

  window.BinderMilestonesUI = { mount: mount, sync: sync };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
