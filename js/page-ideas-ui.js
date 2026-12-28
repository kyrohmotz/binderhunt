/* Binder Page Ideas UI. Theme matching and price math live in
   BinderPageIdeas. This file paints the Sets/Browse entry, the 3×3
   preview, and Save as Binder. Card art uses the hunt's paintArt
   pipeline. Opening a tile uses the existing card profile. */
(function () {
  const P = window.BinderPageIdeas;
  if (!P) return;

  let hooked = false;
  let open = false;
  let themeId = "";
  let budgetId = "any";
  let seed = 1;
  let previousIds = [];
  let lastSpread = null;
  let lastPickKey = "";
  let lastSave = null;
  let avoidPrevious = false;
  let poolCache = null;
  let poolStamp = "";
  let seedText = "";
  let dailyPool = [];
  let sourcesReady = false;
  let sourcesPromise = null;
  let opener = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function cacheBag() {
    try {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.cards) return scrydex.cards;
    } catch (e) {}
    return {};
  }

  function cacheReady() {
    try {
      return typeof scrydex !== "undefined" && scrydex && scrydex.ready;
    } catch (e) {
      return false;
    }
  }

  function ownedSet() {
    try {
      if (typeof ownedIds !== "undefined" && ownedIds && typeof ownedIds.has === "function") return ownedIds;
    } catch (e) {}
    const ids = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem("bh.owned.v1") || "null");
      const list = raw && Array.isArray(raw.ids) ? raw.ids : [];
      list.forEach(id => { if (id) ids.add(String(id)); });
    } catch (e) {}
    return ids;
  }

  function wishIds() {
    const ids = new Set();
    try {
      if (typeof wish !== "undefined" && Array.isArray(wish)) {
        wish.forEach(card => { if (card && card.id) ids.add(card.id); });
        return ids;
      }
    } catch (e) {}
    try {
      const raw = JSON.parse(localStorage.getItem("binderhuntWish") || "[]");
      if (Array.isArray(raw)) raw.forEach(card => { if (card && card.id) ids.add(card.id); });
    } catch (e) {}
    return ids;
  }

  function loadSources() {
    if (sourcesReady) return Promise.resolve();
    if (sourcesPromise) return sourcesPromise;
    sourcesPromise = Promise.all([
      fetch("data/scrydex-seed.txt", { cache: "no-cache" }).then(res => res.ok ? res.text() : "").catch(() => ""),
      fetch("data/daily.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null)
    ]).then(pair => {
      seedText = pair[0] || "";
      dailyPool = pair[1] && Array.isArray(pair[1].pool) ? pair[1].pool : [];
      sourcesReady = true;
      poolCache = null;
    }).catch(() => {
      sourcesReady = true;
    });
    return sourcesPromise;
  }

  function pool() {
    const cards = cacheBag();
    const stamp = (cacheReady() ? "1" : "0") + ":" + Object.keys(cards).length + ":" + seedText.length + ":" + dailyPool.length;
    if (poolCache && poolStamp === stamp) return poolCache;
    poolStamp = stamp;
    poolCache = P.buildPool({
      scrydexCards: cards,
      seedText: seedText,
      dailyPool: dailyPool
    });
    return poolCache;
  }

  function moneyOrDash(card) {
    const text = P.moneyText(card && card.price);
    return text || "—";
  }

  function currentSpread() {
    const themes = P.visibleThemes(pool());
    if (!themes.length) return null;
    if (!themeId || !themes.some(theme => theme.id === themeId)) themeId = themes[0].id;
    const key = themeId + ":" + budgetId + ":" + seed + ":" + poolStamp;
    if (lastSpread && lastPickKey === key && !avoidPrevious) {
      lastSpread.summary = P.summarize(lastSpread.cards, ownedSet(), wishIds());
      return lastSpread;
    }
    lastSpread = P.pickPage(pool(), themeId, {
      budget: budgetId,
      seed: seed,
      previousIds: avoidPrevious ? previousIds : [],
      owned: ownedSet(),
      wish: wishIds()
    });
    lastPickKey = key;
    avoidPrevious = false;
    previousIds = lastSpread.cards.map(card => card.id);
    return lastSpread;
  }

  function cardForArt(card) {
    const snap = P.snapshotCard(card) || {};
    return {
      id: snap.id,
      name: snap.name,
      set: snap.set,
      setId: snap.setId,
      number: snap.number,
      localId: snap.number,
      img: snap.img,
      thumb: snap.thumb,
      image: snap.image,
      backup: snap.backup,
      rarity: snap.rarity,
      types: snap.types,
      artist: snap.artist,
      variants: snap.variants || []
    };
  }

  function openCard(card) {
    const art = cardForArt(card);
    try {
      if (typeof openCachedCard === "function") {
        openCachedCard({
          id: art.id,
          name: art.name,
          setId: art.setId,
          number: art.number,
          img: art.img,
          thumb: art.thumb,
          image: art.image,
          backup: art.backup,
          artist: art.artist,
          price: P.positive(card && card.price),
          source: "cache"
        });
        return;
      }
    } catch (e) {}
    try {
      if (typeof openProfile === "function") openProfile(art);
    } catch (e) {}
  }

  function entryHtml() {
    return `<section class="page-ideas-entry" aria-labelledby="pageIdeasEntryTitle">
      <div class="page-ideas-entry-copy">
        <p class="eyebrow">Binder pages</p>
        <h2 class="page-ideas-entry-title" id="pageIdeasEntryTitle">Page Ideas</h2>
        <p class="fine">See a 9-card themed page and what it costs before you hunt.</p>
      </div>
      <button class="chip go" id="openPageIdeas" type="button" aria-haspopup="dialog" aria-controls="pageIdeasSheet">Page Ideas</button>
    </section>`;
  }

  function insertEntry(root) {
    if (!root || root.querySelector(".page-ideas-entry")) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = entryHtml();
    const entry = wrap.firstElementChild;
    const modes = root.querySelector(".modes");
    const modebar = root.querySelector(".modebar");
    if (modebar && modebar.nextSibling) root.insertBefore(entry, modebar.nextSibling);
    else if (modebar) modebar.after(entry);
    else if (modes && modes.parentNode === root && modes.nextSibling) root.insertBefore(entry, modes.nextSibling);
    else if (modes) modes.after(entry);
    else root.insertBefore(entry, root.firstChild);
    const btn = entry.querySelector("#openPageIdeas");
    if (btn) btn.onclick = () => openIdeas(btn);
  }

  function sheet() {
    let el = document.getElementById("pageIdeasSheet");
    if (el) return el;
    el = document.createElement("div");
    el.id = "pageIdeasSheet";
    el.className = "sheet page-ideas-sheet";
    el.hidden = true;
    el.innerHTML = `<button class="backdrop" type="button" tabindex="-1" aria-label="Close Page Ideas"></button>
      <div class="sheet-card tall page-ideas-card" role="dialog" aria-modal="true" aria-labelledby="pageIdeasTitle">
        <div class="sheet-top">
          <h2 id="pageIdeasTitle">Page Ideas</h2>
          <button class="chip" type="button" id="pageIdeasDone">Done</button>
        </div>
        <div class="sheet-body" id="pageIdeasBody"></div>
      </div>`;
    document.body.appendChild(el);
    el.querySelector(".backdrop").onclick = () => closeIdeas();
    el.querySelector("#pageIdeasDone").onclick = () => closeIdeas();
    el.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeIdeas();
        return;
      }
      if (event.key !== "Tab") return;
      const root = el.querySelector(".page-ideas-card") || el;
      const items = [...root.querySelectorAll("button, a[href], input, select, textarea, [tabindex='0']")].filter(node => {
        if (node.disabled || node.getAttribute("aria-hidden") === "true" || node.tabIndex < 0) return false;
        return node.getClientRects().length > 0;
      });
      const toastBtn = document.querySelector("#binderToast:not([hidden]) button");
      if (toastBtn && toastBtn.getClientRects().length) items.push(toastBtn);
      if (!items.length) { event.preventDefault(); event.stopPropagation(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!items.includes(active)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
      else if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
      event.stopPropagation();
    });
    return el;
  }

  function themeButtons(themes) {
    return themes.map(theme => {
      const on = theme.id === themeId;
      return `<button class="page-ideas-theme${on ? " on" : ""}" type="button" data-page-theme="${esc(theme.id)}" aria-pressed="${on ? "true" : "false"}" aria-label="${esc(theme.title + ". " + theme.blurb)}" style="--page-cover:${esc(theme.color)}">
        <span class="page-ideas-swatch" aria-hidden="true"></span>
        <b>${esc(theme.title)}</b>
      </button>`;
    }).join("");
  }

  function budgetPills() {
    return P.BUDGETS.map(row => {
      const on = row.id === budgetId;
      return `<button class="chip${on ? " on" : ""}" type="button" data-page-budget="${esc(row.id)}" aria-pressed="${on ? "true" : "false"}">${esc(row.label)}</button>`;
    }).join("");
  }

  function summaryHtml(spread) {
    const sum = spread.summary || P.summarize(spread.cards);
    const total = sum.totalLabel || "—";
    const avg = sum.avgLabel || "—";
    const poolLine = "from " + spread.poolSize + (spread.poolSize === 1 ? " matching card" : " matching cards");
    return `<section class="page-ideas-summary" aria-labelledby="pageIdeasSummaryTitle">
      <h3 class="sr-only" id="pageIdeasSummaryTitle">Page price summary</h3>
      <div class="page-ideas-money">
        <div class="page-ideas-money-item"><span>Page Total</span><b>${esc(total)}</b></div>
        <div class="page-ideas-money-item"><span>Avg / card</span><b>${esc(avg)}</b></div>
        <div class="page-ideas-money-item"><span>Collection</span><b>${esc(sum.owned + " owned · " + sum.wishlisted + " wishlisted")}</b></div>
      </div>
      <p class="fine page-ideas-pool">${esc(poolLine)}. Prices are cached raw headlines. Unpriced cards stay out of the totals.</p>
      ${spread.note ? `<p class="fine page-ideas-note" role="status">${esc(spread.note)}</p>` : ""}
      ${sum.note ? `<p class="fine page-ideas-note">${esc(sum.note)}</p>` : ""}
    </section>`;
  }

  function paintGrid(host, spread) {
    if (!host) return;
    host.replaceChildren();
    const owned = ownedSet();
    const wished = wishIds();
    (spread.cards || []).forEach((card, index) => {
      const price = moneyOrDash(card);
      const priced = !!P.moneyText(card && card.price);
      const isOwned = owned.has(card.id);
      const isWish = wished.has(card.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-ideas-tile" + (isOwned ? " is-owned" : isWish ? " is-wish" : "");
      const badge = isOwned ? "Owned" : isWish ? "Wishlisted" : "";
      btn.innerHTML = `<span class="art"></span><b class="page-ideas-name">${esc(card.name || "Card")}</b><span class="page-ideas-price${priced ? "" : " unpriced"}">${esc(price)}</span>${priced ? "" : `<span class="sr-only">Unpriced</span>`}${badge ? `<span class="page-ideas-badge">${esc(badge)}</span>` : ""}`;
      const artHost = btn.querySelector(".art");
      const artCard = cardForArt(card);
      try {
        if (artHost && typeof paintArt === "function") {
          paintArt(artHost, artCard, { lazy: index > 2, priority: index ? "low" : "auto" });
          const img = artHost.querySelector("img");
          if (img) img.alt = "";
        } else if (artHost && typeof placeholder === "function") {
          artHost.append(placeholder(artCard));
        }
      } catch (e) {
        try { if (artHost && typeof placeholder === "function") artHost.append(placeholder(artCard)); } catch (err) {}
      }
      btn.onclick = () => openCard(card);
      host.append(btn);
    });
    for (let i = (spread.cards || []).length; i < P.PAGE_SIZE; i++) {
      const empty = document.createElement("div");
      empty.className = "page-ideas-tile is-empty";
      empty.setAttribute("aria-hidden", "true");
      empty.innerHTML = `<span class="page-ideas-empty-slot">Empty pocket</span>`;
      host.append(empty);
    }
  }

  function paintBody() {
    const body = document.getElementById("pageIdeasBody");
    if (!body) return;
    if (!cacheReady() || !sourcesReady) {
      body.innerHTML = `<p class="empty-state" role="status">Reading saved cards and prices…</p>`;
      return;
    }
    const themes = P.visibleThemes(pool());
    if (!themes.length) {
      body.innerHTML = `<p class="empty-state">No page themes have enough saved cards yet. ${typeof toad === "function" ? toad() : ""}</p>`;
      return;
    }
    const spread = currentSpread();
    if (!spread) {
      body.innerHTML = `<p class="empty-state">Page Ideas could not build a spread from the saved catalog.</p>`;
      return;
    }
    body.innerHTML = `<div class="page-ideas-themes" role="group" aria-label="Page themes">${themeButtons(themes)}</div>
      <div class="page-ideas-budgets" role="group" aria-label="Page budget">${budgetPills()}</div>
      ${summaryHtml(spread)}
      <div class="page-ideas-grid" id="pageIdeasGrid" role="group" aria-label="${esc(spread.theme.title + " 9-card preview")}"></div>
      <div class="page-ideas-actions">
        <button class="chip" id="pageIdeasShuffle" type="button">Shuffle 9</button>
        <button class="chip go" id="pageIdeasSave" type="button"${spread.cards.length ? "" : " disabled"}>Save as Binder</button>
      </div>`;
    paintGrid(document.getElementById("pageIdeasGrid"), spread);
    body.querySelectorAll("[data-page-theme]").forEach(btn => {
      btn.onclick = () => {
        themeId = btn.dataset.pageTheme;
        previousIds = [];
        avoidPrevious = false;
        seed += 1;
        paintBody();
        const again = body.querySelector('[data-page-theme="' + themeId + '"]');
        if (again) again.focus();
      };
    });
    body.querySelectorAll("[data-page-budget]").forEach(btn => {
      btn.onclick = () => {
        budgetId = btn.dataset.pageBudget;
        previousIds = [];
        avoidPrevious = false;
        seed += 1;
        paintBody();
        const again = body.querySelector('[data-page-budget="' + budgetId + '"]');
        if (again) again.focus();
      };
    });
    const shuffleBtn = document.getElementById("pageIdeasShuffle");
    if (shuffleBtn) shuffleBtn.onclick = () => {
      avoidPrevious = true;
      seed += 1;
      paintBody();
      const again = document.getElementById("pageIdeasShuffle");
      if (again) again.focus();
      try { if (typeof announce === "function") announce("Shuffled a fresh 9-card page."); } catch (e) {}
    };
    const saveBtn = document.getElementById("pageIdeasSave");
    if (saveBtn) saveBtn.onclick = () => saveSpread();
  }

  function persistBinders() {
    try { if (typeof saveBinders === "function") saveBinders(); } catch (e) {}
    try {
      if (typeof binderState !== "undefined") localStorage.setItem("bh.binders.v1", JSON.stringify(binderState));
    } catch (e) {}
  }

  function saveSpread() {
    const spread = lastSpread || currentSpread();
    if (!spread || !spread.cards.length) return;
    const plan = P.savePlan(spread, wishIds());
    const addedWish = [];
    plan.cards.forEach(card => {
      let ok = false;
      try {
        if (typeof addWish === "function") ok = addWish(card);
      } catch (e) { ok = false; }
      if (ok) addedWish.push(card.id);
    });
    let binder = null;
    try {
      if (window.BinderThemes && typeof binderState !== "undefined") {
        binder = BinderThemes.createBinder(binderState, {
          name: plan.name,
          color: plan.color,
          theme: { kind: "none" },
          charm: "toad"
        });
        if (binder) plan.cards.forEach(card => BinderThemes.addCard(binder, card));
        persistBinders();
      }
    } catch (e) { binder = null; }
    lastSave = binder ? { binderId: binder.id, wishIds: addedWish.slice() } : { binderId: "", wishIds: addedWish.slice() };
    const text = binder
      ? "Saved " + plan.name + " as a binder."
      : "Wishlisted this page. A binder could not be created.";
    try { if (typeof announce === "function") announce(text); } catch (e) {}
    try {
      if (typeof showToast === "function") {
        showToast(text, () => undoSave(lastSave));
        const toast = document.getElementById("binderToast");
        if (toast) toast.classList.add("page-ideas-toast");
      }
    } catch (e) {}
    paintBody();
  }

  function undoSave(saved) {
    const plan = saved || lastSave;
    if (!plan) return;
    try {
      if (plan.binderId && window.BinderThemes && typeof binderState !== "undefined") {
        BinderThemes.deleteBinder(binderState, plan.binderId);
        persistBinders();
      }
    } catch (e) {}
    (plan.wishIds || []).forEach(id => {
      try { if (typeof removeFromWish === "function") removeFromWish(id); } catch (e) {}
    });
    lastSave = null;
    try { if (typeof announce === "function") announce("Binder and new wishlist cards were undone."); } catch (e) {}
    if (open) paintBody();
  }

  function openIdeas(from) {
    opener = from || document.activeElement;
    open = true;
    const el = sheet();
    el.hidden = false;
    if (typeof syncInert === "function") syncInert();
    paintBody();
    const done = document.getElementById("pageIdeasDone");
    if (done) done.focus();
    loadSources().then(() => {
      if (!open) return;
      paintBody();
    });
    const waitReady = () => {
      if (!open) return;
      if (cacheReady() && sourcesReady) {
        paintBody();
        return;
      }
      setTimeout(waitReady, 120);
    };
    if (!cacheReady()) waitReady();
  }

  function closeIdeas() {
    open = false;
    const el = document.getElementById("pageIdeasSheet");
    if (el) el.hidden = true;
    if (typeof syncInert === "function") syncInert();
    const back = opener && opener.isConnected ? opener : document.getElementById("openPageIdeas");
    if (back && typeof back.focus === "function") {
      try { back.focus(); } catch (e) {}
    }
  }

  function hook() {
    if (hooked) return;
    hooked = true;
    if (typeof renderSets === "function") {
      const original = renderSets;
      renderSets = function () {
        const result = original.apply(this, arguments);
        try {
          const root = document.getElementById("setsScroll");
          if (root && typeof tab !== "undefined" && tab === "sets") insertEntry(root);
        } catch (e) {}
        return result;
      };
    }
    if (typeof renderBrowseDirectory === "function") {
      const originalDir = renderBrowseDirectory;
      renderBrowseDirectory = function (root, kind) {
        const result = originalDir.apply(this, arguments);
        try { insertEntry(root); } catch (e) {}
        return result;
      };
    }
    if (typeof renderBrowseShelf === "function") {
      const originalShelf = renderBrowseShelf;
      renderBrowseShelf = function (root, kind, name) {
        const result = originalShelf.apply(this, arguments);
        try { insertEntry(root); } catch (e) {}
        return result;
      };
    }
  }

  hook();
  window.BinderPageIdeasUI = {
    open: openIdeas,
    close: closeIdeas,
    pool: pool,
    spread: currentSpread,
    undo: undoSave
  };
})();
