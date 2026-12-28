/* Master-set chase tracker UI for Pokémon and illustrator browse.
   Shelves come from BinderChase and the saved price file. Pins stay in
   bh.chase.v1. Wishlist writes go through the hunt's existing addWish. */
(function () {
  const C = window.BinderChase;
  if (!C) return;

  let catalogCache = null;
  let catalogSource = null;
  let extraStamp = "";
  let filter = "all";
  let sort = "price-desc";
  let hooked = false;
  let lastUndo = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function cacheBag() {
    try {
      if (window.__bhChaseCards && typeof window.__bhChaseCards === "object") return window.__bhChaseCards;
    } catch (e) {}
    try {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.cards) return scrydex.cards;
    } catch (e) {}
    return {};
  }

  function extraRows() {
    const rows = [];
    const bag = cacheBag();
    try {
      if (typeof browseIndex !== "undefined" && browseIndex && browseIndex.byId) {
        browseIndex.byId.forEach(row => {
          if (!row || !row.id) return;
          const cached = bag[row.id];
          if (!cached) {
            rows.push(row);
            return;
          }
          const cachedArtist = (cached && (cached.illustrator || cached.artist)) || "";
          if (row.artist && String(cachedArtist).toLowerCase() !== String(row.artist).toLowerCase()) rows.push(row);
        });
      }
    } catch (e) {}
    return rows;
  }

  function catalog() {
    const cards = cacheBag();
    const extras = extraRows();
    const stamp = extras.map(row => row.id + ":" + (row.artist || "")).join("|");
    if (catalogCache && catalogSource === cards && extraStamp === stamp) return catalogCache;
    catalogSource = cards;
    extraStamp = stamp;
    catalogCache = C.indexCatalog(cards, extras);
    return catalogCache;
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

  function wishList() {
    try {
      if (typeof wish !== "undefined" && Array.isArray(wish)) return wish;
    } catch (e) {}
    return [];
  }

  function setDates() {
    const dates = {};
    try {
      if (typeof meta !== "undefined" && meta && Array.isArray(meta.sets)) {
        meta.sets.forEach((set, index) => {
          if (!set || !set.id) return;
          dates[set.id] = set.releaseDate || set.year || (index + 1);
        });
      }
    } catch (e) {}
    return dates;
  }

  function setLabel(row) {
    const id = row && row.setId;
    try {
      if (id && typeof setName === "function") {
        const name = setName(id);
        if (name) return name;
      }
    } catch (e) {}
    return id || "";
  }

  function cardsForBrowse(kind, name) {
    const type = C.chaseTypeFromBrowse(kind);
    return C.cardsFor(catalog(), type, name);
  }

  function modelFor(kind, name) {
    const cards = cardsForBrowse(kind, name);
    const owned = ownedSet();
    const wished = wishIds();
    return {
      cards: cards,
      owned: owned,
      wish: wished,
      progress: C.progress(cards, owned, wished),
      value: C.valuation(cards, owned, wished),
      counts: C.filterCounts(cards, owned, wished),
      missingWish: C.wishlistMissing(cards, owned, wished)
    };
  }

  function moneyOrDash(label) {
    return label || "—";
  }

  function barHtml(prog, name) {
    const seg = C.barSegments(prog);
    if (!seg) return "";
    const wishNote = prog.wishOnly ? ". " + prog.wishOnly + " wishlisted, not owned" : "";
    const valueText = prog.owned + " of " + prog.total + " owned, " + seg.pct + " percent" + wishNote;
    const wishSpan = seg.wish > 0 ? `<span class="chase-bar-wish" style="width:${seg.wish.toFixed(1)}%"></span>` : "";
    return `<div class="chase-bar" role="progressbar" aria-label="${esc((name || "Chase") + " completion")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${seg.pct}" aria-valuetext="${esc(valueText)}"><span class="chase-bar-track" aria-hidden="true"><span class="chase-bar-own" style="width:${seg.owned.toFixed(1)}%"></span>${wishSpan}</span><span class="chase-bar-pct">${esc(seg.pct + "%")}</span></div>`;
  }

  function miniBarHtml(prog) {
    const seg = C.barSegments(prog);
    if (!seg) return "";
    const wishSpan = seg.wish > 0 ? `<span class="chase-bar-wish" style="width:${seg.wish.toFixed(1)}%"></span>` : "";
    return `<span class="chase-bar-track" aria-hidden="true"><span class="chase-bar-own" style="width:${seg.owned.toFixed(1)}%"></span>${wishSpan}</span>`;
  }

  function stripHtml() {
    const pins = C.readPins(localStorage).pins;
    if (!pins.length) return "";
    const items = pins.map(pin => {
      const kind = C.browseKindFromChase(pin.type);
      const model = modelFor(kind, pin.name);
      const remain = model.value.remainingLabel ? model.value.remainingLabel + " left" : (model.progress.complete ? "Complete" : "No priced cards left");
      const ownedLine = model.progress.total ? model.progress.owned + "/" + model.progress.total + " owned" : "No saved cards";
      return `<article class="chase-pin">
        <button type="button" class="chase-pin-open" data-chase-open="${esc(pin.type)}" data-chase-name="${esc(pin.name)}">
          <span class="sr-only">Open chase</span>
          <span class="chase-pin-kind">${esc(pin.type === "artist" ? "Illustrator" : "Pokémon")}</span>
          <span class="chase-pin-name">${esc(pin.name)}</span>
          ${miniBarHtml(model.progress)}
          <span class="chase-pin-meta">${esc(ownedLine + " · " + remain)}</span>
        </button>
        <button type="button" class="chase-pin-unpin" data-chase-unpin="${esc(pin.type)}" data-chase-name="${esc(pin.name)}" aria-label="${esc("Unpin " + pin.name)}">Unpin</button>
      </article>`;
    }).join("");
    return `<section class="chase-strip" aria-labelledby="chaseStripTitle"><div class="chase-strip-head"><h2 class="chase-strip-title" id="chaseStripTitle">My Chases</h2></div><div class="chase-pins">${items}</div></section>`;
  }

  function summaryHtml(kind, name, model, withActions) {
    const type = C.chaseTypeFromBrowse(kind);
    const pinned = C.isPinned(localStorage, type, name);
    const prog = model.progress;
    const val = model.value;
    const wishBit = prog.wishlisted ? prog.wishlisted + " wishlisted" : "0 wishlisted";
    const missBit = prog.missing + " missing";
    const ownedBit = prog.total ? prog.owned + " / " + prog.total + " owned" : "0 / 0 owned";
    const note = val.unpriced ? val.note : (val.priced ? val.note : "No priced cards yet");
    const wishN = model.missingWish.count;
    const wishLabel = "Wishlist missing (" + wishN + ")";
    const wishBtn = withActions && wishN
      ? `<button class="chip go" id="chaseWishMissing" type="button" aria-label="${esc(wishLabel + ", " + name)}">${esc(wishLabel)}</button>`
      : "";
    const pinFace = pinned ? "Pinned" : "Pin chase";
    const pinAria = pinned ? "Pinned, unpin " + name : "Pin chase for " + name;
    const actions = withActions
      ? `<div class="chase-actions">
        <button class="chip" id="chasePin" type="button" aria-pressed="${pinned ? "true" : "false"}" aria-label="${esc(pinAria)}">${esc(pinFace)}</button>
        ${wishBtn}
      </div>`
      : "";
    const titleId = withActions ? "chaseSummaryTitle" : "chaseSideTitle";
    return `<section class="chase-summary" aria-labelledby="${titleId}">
      <h3 class="sr-only" id="${titleId}">${esc(name + " master set")}</h3>
      ${barHtml(prog, name)}
      <p class="chase-counts">${esc(ownedBit)} · ${esc(wishBit)} · ${esc(missBit)}</p>
      <div class="chase-money">
        <div class="chase-money-item"><span>Master set total</span><b>${esc(moneyOrDash(val.totalLabel))}</b></div>
        <div class="chase-money-item"><span>Owned value</span><b>${esc(moneyOrDash(val.ownedLabel))}</b></div>
        <div class="chase-money-item"><span>Remaining cost</span><b>${esc(moneyOrDash(val.remainingLabel))}</b></div>
      </div>
      ${note ? `<p class="fine chase-note">${esc(note)}. Prices are cached raw headlines. Unpriced cards stay out of the totals.</p>` : ""}
      ${actions}
    </section>`;
  }

  function toolsHtml(model) {
    const counts = model.counts;
    const chips = [
      ["all", "All", counts.all],
      ["missing", "Missing", counts.missing],
      ["owned", "Owned", counts.owned],
      ["wishlisted", "Wishlisted", counts.wishlisted]
    ].map(row => {
      const on = filter === row[0];
      return `<button class="chip${on ? " on" : ""}" type="button" data-chase-filter="${row[0]}" aria-pressed="${on ? "true" : "false"}">${esc(row[1] + " (" + row[2] + ")")}</button>`;
    }).join("");
    const options = [
      ["price-desc", "Price: High → Low"],
      ["price-asc", "Price: Low → High"],
      ["newest", "Newest"],
      ["oldest", "Oldest"],
      ["name", "Name"]
    ].map(row => `<option value="${row[0]}"${sort === row[0] ? " selected" : ""}>${esc(row[1])}</option>`).join("");
    return `<div class="chase-tools">
      <div class="chase-filters" role="group" aria-label="Filter chase cards">${chips}</div>
      <div class="chase-sort"><label for="chaseSort">Sort</label><select id="chaseSort" aria-label="Sort chase cards">${options}</select></div>
    </div>`;
  }

  function visibleCards(model) {
    return C.sortCards(C.filterCards(model.cards, filter, model.owned, model.wish), sort, setDates());
  }

  function priceLabel(row) {
    const text = C.moneyText(row && row.price);
    return text || "No price yet";
  }

  function paintTile(row, index, model) {
    const price = priceLabel(row);
    const priced = !!C.moneyText(row && row.price);
    const setNameText = setLabel(row);
    const metaLine = [setNameText, row.number ? "#" + row.number : ""].filter(Boolean).join(" · ");
    const owned = model.owned.has(row.id);
    const wished = model.wish.has(row.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "price-tile" + (owned ? " chase-owned" : wished ? " chase-wish" : "");
    const numberLabel = row.number ? "#" + row.number : "";
    const state = owned ? "owned" : wished ? "wishlisted" : "missing";
    btn.setAttribute("aria-label", [price, row.name || "Card", setNameText, numberLabel, state].filter(Boolean).join(", "));
    const mark = owned ? `<span class="chase-mark owned">Owned</span>` : wished ? `<span class="chase-mark wish">Wishlisted</span>` : "";
    btn.innerHTML = `<span class="tile-price${priced ? "" : " unpriced"}">${esc(price)}</span> <span class="art"></span> <b class="tile-name">${esc(row.name || "Card")}</b> <span class="fine">${esc(metaLine)}</span>${mark}`;
    const card = typeof cardFromBrowse === "function" ? cardFromBrowse(row) : null;
    if (card && typeof paintArt === "function") {
      paintArt(btn.querySelector(".art"), card, { lazy: index > 3, priority: index ? "low" : "auto" });
      const img = btn.querySelector("img");
      if (img) img.alt = "";
    }
    btn.onclick = () => {
      if (typeof openCachedCard === "function") openCachedCard(row);
    };
    return btn;
  }

  function bindStrip(root) {
    if (!root) return;
    root.querySelectorAll("[data-chase-open]").forEach(btn => {
      btn.onclick = () => {
        const kind = C.browseKindFromChase(btn.dataset.chaseOpen);
        if (typeof openBrowse === "function") openBrowse(kind, btn.dataset.chaseName);
      };
    });
    root.querySelectorAll("[data-chase-unpin]").forEach(btn => {
      btn.onclick = event => {
        event.preventDefault();
        event.stopPropagation();
        C.unpin(localStorage, btn.dataset.chaseUnpin, btn.dataset.chaseName);
        if (typeof announce === "function") announce("Unpinned " + btn.dataset.chaseName + ".");
        refreshBrowse();
      };
    });
  }

  function snapshotCard(row) {
    const price = C.positive(row && row.price);
    return {
      id: row.id,
      name: row.name || "",
      set: setLabel(row),
      setId: row.setId || "",
      number: row.number || "",
      img: row.img || "",
      thumb: row.thumb || "",
      image: row.image || "",
      backup: row.backup || "",
      artist: row.artist || "",
      rarity: "",
      types: [],
      variants: price ? [{ key: "recent", label: "Recent", market: price }] : [],
      source: row.source || "cache"
    };
  }

  function addMissing(kind, name) {
    const model = modelFor(kind, name);
    const plan = model.missingWish;
    if (!plan.count) return;
    const added = [];
    plan.add.forEach(row => {
      const card = snapshotCard(row);
      let ok = false;
      try {
        if (typeof addWish === "function") ok = addWish(card);
      } catch (e) { ok = false; }
      if (ok) added.push(card.id);
    });
    lastUndo = added.slice();
    const n = added.length;
    const text = n === 1 ? "Wishlisted 1 missing card." : "Wishlisted " + n + " missing cards.";
    if (typeof announce === "function") announce(text);
    refreshBrowse();
    if (typeof showToast === "function") {
      showToast(text, () => undoMissing(added));
      const toast = document.getElementById("binderToast");
      if (toast) toast.classList.add("chase-toast");
    }
  }

  function undoMissing(ids) {
    const drop = Array.isArray(ids) ? ids : (lastUndo || []);
    drop.forEach(id => {
      try {
        if (typeof removeFromWish === "function") removeFromWish(id);
      } catch (e) {}
    });
    lastUndo = null;
    if (typeof announce === "function") announce("Wishlist undo restored the previous list.");
    refreshBrowse();
  }

  function refreshBrowse() {
    try {
      if (typeof tab !== "undefined" && tab === "sets" && typeof renderSets === "function") renderSets();
      else if (typeof wide === "function" && wide() && typeof paintSide === "function") paintSide();
    } catch (e) {}
  }

  function insertStrip(root) {
    const html = stripHtml();
    if (!html || !root) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const strip = wrap.firstElementChild;
    const modes = root.querySelector(".modes");
    if (modes && modes.nextSibling) root.insertBefore(strip, modes.nextSibling);
    else if (modes) modes.after(strip);
    else root.insertBefore(strip, root.firstChild);
    bindStrip(root);
  }

  function renderShelf(root, kind, name) {
    const model = modelFor(kind, name);
    const shown = visibleCards(model);
    const countLine = !(typeof browseReady !== "undefined" && browseReady)
      ? "Reading saved prices…"
      : (model.progress.total
        ? model.progress.owned + " / " + model.progress.total + " owned"
        : "No saved cards");
    const backLabel = kind === "illustrator" ? "All illustrators" : "All Pokémon";
    const few = typeof fewBrowseCopy === "function" && typeof browseReady !== "undefined" && browseReady
      ? fewBrowseCopy(kind, name, model.cards.filter(card => C.positive(card.price)).length)
      : "";
    const pricedN = model.cards.filter(card => C.positive(card.price)).length;
    root.innerHTML = `<div class="modes" role="tablist" aria-label="Browse">${typeof browseModeButtons === "function" ? browseModeButtons(kind) : ""}</div>${stripHtml()}<div class="browse-head"><button class="chip" id="browseBack" type="button" aria-label="${esc(name + ", " + backLabel)}">←</button><div class="setname"><h2 id="browseTitle">${esc(name)}</h2><p class="fine" id="browseCount">${esc(countLine)}</p></div></div>${summaryHtml(kind, name, model, true)}${toolsHtml(model)}<div class="browse-actions"><button class="chip go" id="browseSwipe" type="button">${esc("Swipe " + name)}</button>${typeof browseReady !== "undefined" && browseReady && pricedN <= 6 ? `<button class="chip" id="browseWiden" type="button">Widen the hunt</button>` : ""}</div>${few ? `<p class="browse-note" role="status">${esc(few)}</p>` : ""}<div class="price-grid" id="browseGrid"></div>${typeof browseReady !== "undefined" && browseReady && !shown.length ? `<p class="empty-state">No cards match this filter for ${esc(name)}.</p>` : ""}`;
    if (typeof bindBrowseModes === "function") bindBrowseModes(root);
    bindStrip(root);
    const back = document.getElementById("browseBack");
    if (back) back.onclick = () => { browseMode = { kind }; renderSets(); };
    const swipe = document.getElementById("browseSwipe");
    if (swipe) swipe.onclick = () => { if (typeof swipeBrowse === "function") swipeBrowse(kind, name); };
    const widen = document.getElementById("browseWiden");
    if (widen) widen.onclick = () => { if (typeof widenBrowse === "function") widenBrowse(); };
    const pin = document.getElementById("chasePin");
    if (pin) pin.onclick = () => {
      const type = C.chaseTypeFromBrowse(kind);
      C.togglePin(localStorage, type, name);
      const nowPinned = C.isPinned(localStorage, type, name);
      if (typeof announce === "function") announce(nowPinned ? "Pinned " + name + "." : "Unpinned " + name + ".");
      renderShelf(root, kind, name);
      const again = document.getElementById("chasePin");
      if (again) again.focus();
    };
    const wishBtn = document.getElementById("chaseWishMissing");
    if (wishBtn) wishBtn.onclick = () => addMissing(kind, name);
    root.querySelectorAll("[data-chase-filter]").forEach(btn => {
      btn.onclick = () => {
        filter = C.normalizeFilter(btn.dataset.chaseFilter);
        renderShelf(root, kind, name);
        const again = root.querySelector('[data-chase-filter="' + filter + '"]');
        if (again) again.focus();
      };
    });
    const sortEl = document.getElementById("chaseSort");
    if (sortEl) sortEl.onchange = () => {
      sort = C.normalizeSort(sortEl.value);
      renderShelf(root, kind, name);
      const again = document.getElementById("chaseSort");
      if (again) again.focus();
    };
    const grid = document.getElementById("browseGrid");
    shown.forEach((row, index) => { if (grid) grid.append(paintTile(row, index, model)); });
  }

  function renderSide() {
    if (typeof browseMode === "undefined" || !browseMode) return false;
    const kind = browseMode.kind === "illustrator" ? "illustrator" : "pokemon";
    const name = browseMode.name || "";
    if (!name) return false;
    const model = modelFor(kind, name);
    const key = "browse-chase:" + kind + ":" + name + ":" + model.progress.owned + ":" + model.progress.wishlisted + ":" + model.progress.missing + ":" + (model.value.remainingLabel || "") + ":" + filter + ":" + sort;
    try {
      if (key === sideKey && profileEl.querySelector("[data-side='browse']")) return true;
      sideKey = key;
      summaryId = "";
      profileEl.hidden = false;
      shell.classList.remove("no-profile");
      if (typeof markProfile === "function") markProfile(false);
    } catch (e) { return false; }
    const eyebrow = kind === "illustrator" ? "Illustrator" : "Pokémon";
    const ownedBit = model.progress.total ? model.progress.owned + " / " + model.progress.total + " owned" : "No saved cards";
    const remain = model.value.remainingLabel ? model.value.remainingLabel + " remaining" : "No priced cards left";
    profileEl.innerHTML = `<div class="profile-scroll" data-side="browse"><p class="eyebrow">${esc(eyebrow)}</p><h2 class="pname" id="profileTitle">${esc(name)}</h2><p class="fine">${esc(ownedBit + " · " + model.progress.wishlisted + " wishlisted · " + model.progress.missing + " missing")}</p><p class="fine">${esc(remain)}</p><p class="fine">The master-set tracker on this shelf uses cached raw prices. Unpriced cards stay out of the totals.</p></div>`;
    return true;
  }

  function hook() {
    if (hooked) return;
    hooked = true;
    if (typeof renderBrowseShelf === "function") {
      const originalShelf = renderBrowseShelf;
      renderBrowseShelf = function (root, kind, name) {
        try { renderShelf(root, kind, name); }
        catch (e) {
          catalogCache = null;
          return originalShelf.apply(this, arguments);
        }
      };
    }
    if (typeof renderBrowseDirectory === "function") {
      const originalDir = renderBrowseDirectory;
      renderBrowseDirectory = function (root, kind) {
        const result = originalDir.apply(this, arguments);
        try { insertStrip(root); } catch (e) {}
        return result;
      };
    }
    if (typeof renderBrowseSide === "function") {
      const originalSide = renderBrowseSide;
      renderBrowseSide = function () {
        try {
          if (renderSide()) return;
        } catch (e) {}
        return originalSide.apply(this, arguments);
      };
    }
  }

  hook();
  window.BinderChaseUI = {
    refresh: refreshBrowse,
    catalog: catalog,
    modelFor: modelFor
  };
})();
