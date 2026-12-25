/* Keep hunting rail inside the card profile.
   Shelves come from BinderRelated and the saved price file. Opening a
   related card stays inside #profile and uses the in-profile back stack. */
(function () {
  const R = window.BinderRelated;
  if (!R) return;

  const stack = R.createStack(R.STACK_MAX);
  let jumping = false;
  let lastProfileId = "";
  let activeShelfId = "";
  let catalogCache = null;
  let catalogSource = null;
  let retryTimer = 0;
  let hooked = false;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function profileRoot() {
    return document.getElementById("profile");
  }

  function cacheBag() {
    try {
      if (typeof scrydex !== "undefined" && scrydex && scrydex.cards) return scrydex;
    } catch (e) {}
    return null;
  }

  function catalog() {
    const bag = cacheBag();
    const cards = bag && bag.cards ? bag.cards : {};
    if (catalogCache && catalogSource === cards) return catalogCache;
    catalogSource = cards;
    catalogCache = R.indexCatalog(cards);
    return catalogCache;
  }

  function setLabel(row) {
    if (row && row.set) return row.set;
    const id = row && row.setId;
    try {
      if (id && typeof setName === "function") {
        const name = setName(id);
        if (name) return name;
      }
    } catch (e) {}
    try {
      if (id && typeof meta !== "undefined" && meta && Array.isArray(meta.sets)) {
        const found = meta.sets.find(s => s && s.id === id);
        if (found && found.name) return found.name;
      }
    } catch (e) {}
    return id || "";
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

  function ownedSet() {
    try {
      if (typeof ownedIds !== "undefined" && ownedIds && typeof ownedIds.has === "function") return ownedIds;
    } catch (e) {}
    const ids = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem("bh.owned.v1") || "null");
      const list = raw && Array.isArray(raw.ids) ? raw.ids : [];
      list.forEach(id => { if (id) ids.add(id); });
    } catch (e) {}
    return ids;
  }

  function currentCard() {
    try {
      if (typeof profileCard !== "undefined" && profileCard && profileCard.id) return profileCard;
    } catch (e) {}
    const marker = profileRoot() && profileRoot().querySelector("[data-profile-id]");
    if (!marker) return null;
    return { id: marker.getAttribute("data-profile-id") };
  }

  function artUrls(row) {
    const card = {
      id: row.id,
      setId: row.setId,
      number: row.number,
      thumb: row.thumb,
      img: row.img,
      image: row.image,
      backup: row.backup
    };
    if (window.BinderArt && typeof BinderArt.chain === "function") {
      const urls = BinderArt.chain(card) || [];
      if (urls.length) return urls;
    }
    return [row.thumb, row.img, row.backup].filter(Boolean);
  }

  function placeholderNode(name) {
    const d = document.createElement("div");
    d.className = "related-art-fallback";
    d.setAttribute("aria-hidden", "true");
    d.textContent = (name || "Card").slice(0, 18);
    return d;
  }

  function wireArt(img, urls, name) {
    if (!img) return;
    const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
    img.addEventListener("error", function onErr() {
      const next = list.find(url => url && url !== img.getAttribute("src") && url !== img.src);
      if (window.BinderArt && typeof BinderArt.nextUrl === "function") {
        const hop = BinderArt.nextUrl(list, img.currentSrc || img.src);
        if (hop) {
          img.src = hop;
          return;
        }
      } else if (next) {
        img.src = next;
        return;
      }
      img.removeEventListener("error", onErr);
      const host = img.parentNode;
      if (host) host.replaceChildren(placeholderNode(name));
    });
  }

  function priceLabel(row) {
    return R.moneyText(row && row.price);
  }

  function savedMark(id, wished, owned) {
    if (owned && owned.has(id)) {
      return `<span class="related-saved owned" title="Owned"><span aria-hidden="true">✓</span><span class="sr-only">Owned</span></span>`;
    }
    if (wished && wished.has(id)) {
      return `<span class="related-saved wish" title="On wishlist"><span aria-hidden="true">♥</span><span class="sr-only">On wishlist</span></span>`;
    }
    return "";
  }

  function tileHtml(row, wished, owned) {
    const price = priceLabel(row);
    const set = setLabel(row);
    const urls = artUrls(row);
    const img = urls.length
      ? `<img alt="" width="92" height="128" src="${esc(urls[0])}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async">`
      : "";
    const priceBit = price
      ? `<span class="related-price">${esc(price)}</span>`
      : `<span class="related-price missing">Price soon</span>`;
    return `<button type="button" class="related-tile" data-related-id="${esc(row.id)}" aria-label="${esc((row.name || "Card") + (price ? ", " + price : "") + (set ? ", " + set : ""))}">
      <span class="related-art">${img}${savedMark(row.id, wished, owned)}</span>
      <span class="related-copy">
        <b class="related-name">${esc(row.name || "Card")}</b>
        <span class="related-set">${esc(set)}</span>
        ${priceBit}
      </span>
    </button>`;
  }

  function shelfById(shelves, id) {
    return shelves.find(shelf => shelf.id === id) || shelves[0] || null;
  }

  function sectionHtml(shelves, active) {
    const tabs = shelves.map(shelf => {
      const on = shelf.id === active.id;
      return `<button type="button" class="related-tab" role="tab" id="relatedTab-${esc(shelf.id)}" aria-selected="${on ? "true" : "false"}" aria-controls="relatedPanel" tabindex="${on ? "0" : "-1"}" data-related-shelf="${esc(shelf.id)}">${esc(shelf.tab)}</button>`;
    }).join("");
    const see = active.seeAll
      ? `<button type="button" class="related-see" id="relatedSeeAll" aria-label="${active.kind === "illustrator" ? "See all cards by this illustrator" : "See all " + esc(active.species || "Pokémon") + " cards"}">See all</button>`
      : "";
    return `<section class="related-keep" id="relatedKeep" aria-labelledby="relatedKeepTitle">
      <div class="related-head">
        <h3 class="related-title" id="relatedKeepTitle">Keep hunting</h3>
        ${see}
      </div>
      <div class="related-tabs" role="tablist" aria-label="Related cards">${tabs}</div>
      <div class="related-panel" role="tabpanel" id="relatedPanel" aria-labelledby="relatedTab-${esc(active.id)}">
        <p class="related-shelf-name">${esc(active.title)}</p>
        <div class="related-rail" id="relatedRail"></div>
      </div>
    </section>`;
  }

  function fillRail(active) {
    const rail = document.getElementById("relatedRail");
    if (!rail || !active) return;
    const wished = wishIds();
    const owned = ownedSet();
    rail.innerHTML = active.cards.map(row => tileHtml(row, wished, owned)).join("");
    rail.querySelectorAll(".related-tile").forEach(btn => {
      const id = btn.getAttribute("data-related-id");
      const row = active.cards.find(card => card.id === id);
      const img = btn.querySelector("img");
      if (img && row) wireArt(img, artUrls(row), row.name);
      btn.onclick = () => openRelated(row);
    });
  }

  function bindTabs(shelves) {
    const list = document.querySelector("#relatedKeep [role='tablist']");
    if (!list) return;
    const tabs = [...list.querySelectorAll("[role='tab']")];
    tabs.forEach(tab => {
      tab.onclick = () => selectShelf(tab.getAttribute("data-related-shelf"), shelves, true);
    });
    list.onkeydown = event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      event.stopPropagation();
      const i = tabs.indexOf(document.activeElement);
      let next = i < 0 ? 0 : i;
      if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      const tab = tabs[next];
      if (!tab) return;
      selectShelf(tab.getAttribute("data-related-shelf"), shelves, true);
    };
  }

  function keepNavKey(key) {
    return key === "ArrowRight" || key === "ArrowLeft" || key === "Home" || key === "End";
  }

  function bindKeepKeys() {
    const host = document.getElementById("relatedKeep");
    if (!host || host.dataset.relatedKeys === "1") return;
    host.dataset.relatedKeys = "1";
    host.addEventListener("keydown", event => {
      if (!keepNavKey(event.key)) return;
      const rail = document.getElementById("relatedRail");
      const tile = event.target && event.target.closest ? event.target.closest(".related-tile") : null;
      if (tile && rail && rail.contains(tile)) {
        const tiles = [...rail.querySelectorAll(".related-tile")];
        const i = tiles.indexOf(tile);
        let next = i < 0 ? 0 : i;
        if (event.key === "ArrowRight") next = Math.min(tiles.length - 1, i + 1);
        else if (event.key === "ArrowLeft") next = Math.max(0, i - 1);
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tiles.length - 1;
        event.preventDefault();
        if (tiles[next]) {
          tiles[next].focus();
          if (typeof tiles[next].scrollIntoView === "function") {
            tiles[next].scrollIntoView({ inline: "nearest", block: "nearest" });
          }
        }
      }
      event.stopPropagation();
    });
  }

  function selectShelf(id, shelves, focusTab) {
    const active = shelfById(shelves, id);
    if (!active) return;
    activeShelfId = active.id;
    const host = document.getElementById("relatedKeep");
    if (!host) return;
    host.querySelectorAll("[role='tab']").forEach(tab => {
      const on = tab.getAttribute("data-related-shelf") === active.id;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    const panel = document.getElementById("relatedPanel");
    if (panel) panel.setAttribute("aria-labelledby", "relatedTab-" + active.id);
    const name = host.querySelector(".related-shelf-name");
    if (name) name.textContent = active.title;
    const see = document.getElementById("relatedSeeAll");
    const head = host.querySelector(".related-head");
    if (active.seeAll) {
      if (!see && head) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "related-see";
        btn.id = "relatedSeeAll";
        head.appendChild(btn);
      }
      const again = document.getElementById("relatedSeeAll");
      if (again) {
        again.textContent = "See all";
        again.setAttribute("aria-label", active.kind === "illustrator" ? "See all cards by this illustrator" : "See all " + (active.species || "Pokémon") + " cards");
        again.onclick = () => seeAll(active);
      }
    } else if (see) {
      see.remove();
    }
    fillRail(active);
    if (focusTab) {
      const tab = document.getElementById("relatedTab-" + active.id);
      if (tab) tab.focus();
    }
  }

  function seeAll(shelf) {
    if (!shelf || !shelf.seeAll) return;
    try {
      if (typeof openBrowse === "function") {
        if (shelf.kind === "illustrator") openBrowse("illustrator", shelf.artist);
        else openBrowse("pokemon", shelf.species);
      }
    } catch (e) {}
  }

  function stubFrom(row) {
    if (!row || !row.id) return null;
    try {
      if (typeof cardCache !== "undefined" && cardCache && cardCache.has(row.id)) return cardCache.get(row.id);
    } catch (e) {}
    return {
      id: row.id,
      name: row.name || "",
      set: setLabel(row),
      setId: row.setId || "",
      number: row.number || "",
      artist: row.artist || "",
      image: row.image || "",
      img: row.img || "",
      thumb: row.thumb || "",
      backup: row.backup || "",
      localId: row.number || ""
    };
  }

  function scrollProfileTop() {
    const root = profileRoot();
    if (!root) return;
    root.scrollTop = 0;
    const scroller = root.querySelector(".profile-scroll");
    if (scroller) scroller.scrollTop = 0;
  }

  function openCard(card) {
    if (!card || !card.id) return;
    try {
      if (typeof openProfile === "function") openProfile(card);
    } catch (e) { return; }
    scrollProfileTop();
    try {
      if (typeof cardCache !== "undefined" && cardCache && cardCache.has(card.id)) return;
      if (typeof hydrate === "function") {
        hydrate(card).then(full => {
          try {
            if (!full || typeof profilePinned === "undefined" || !profilePinned) return;
            if (typeof profileCard === "undefined" || !profileCard || profileCard.id !== card.id) return;
            if (typeof renderProfile === "function") renderProfile(full);
            scrollProfileTop();
          } catch (err) {}
        }).catch(() => {});
      }
    } catch (e) {}
  }

  function openRelated(row) {
    const next = stubFrom(row);
    const current = currentCard();
    if (!next || !current || next.id === current.id) return;
    stack.push({
      id: current.id,
      name: current.name || "",
      set: current.set || "",
      setId: current.setId || "",
      number: current.number || "",
      artist: current.artist || "",
      image: current.image || "",
      img: current.img || "",
      thumb: current.thumb || ""
    });
    jumping = true;
    openCard(next);
    jumping = false;
  }

  function goBack() {
    const prev = stack.pop();
    if (!prev) return;
    jumping = true;
    openCard(stubFrom(prev) || prev);
    jumping = false;
  }

  function paintBack() {
    const root = profileRoot();
    if (!root) return;
    const tools = root.querySelector(".profile-tools");
    const existing = document.getElementById("relatedBack");
    const prev = stack.peek();
    if (!prev || !tools) {
      if (existing) existing.remove();
      return;
    }
    const label = "← Back to " + (prev.name || "previous card");
    if (existing) {
      existing.textContent = label;
      existing.setAttribute("aria-label", "Back to " + (prev.name || "previous card"));
      existing.onclick = goBack;
      return;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "related-back";
    btn.id = "relatedBack";
    btn.textContent = label;
    btn.setAttribute("aria-label", "Back to " + (prev.name || "previous card"));
    btn.onclick = goBack;
    tools.insertBefore(btn, tools.firstChild);
  }

  function mount(card) {
    const root = profileRoot();
    if (!root || root.hidden) return;
    const marker = root.querySelector("[data-profile-id]");
    if (!marker) {
      const back = document.getElementById("relatedBack");
      if (back) back.remove();
      return;
    }
    const current = card && card.id ? card : currentCard();
    if (!current || !current.id) return;
    paintBack();
    const bag = cacheBag();
    if (!bag || !bag.ready) {
      scheduleRetry(current);
      return;
    }
    const shelves = R.shelves(current, catalog());
    const rest = root.querySelector(".profile-rest") || root.querySelector(".profile-scroll");
    const old = document.getElementById("relatedKeep");
    if (!shelves.length) {
      if (old) old.remove();
      return;
    }
    if (!activeShelfId || !shelves.some(shelf => shelf.id === activeShelfId) || lastProfileId !== current.id) {
      activeShelfId = shelves[0].id;
    }
    const active = shelfById(shelves, activeShelfId);
    const wrap = document.createElement("div");
    wrap.innerHTML = sectionHtml(shelves, active);
    const section = wrap.firstElementChild;
    if (old) old.replaceWith(section);
    else if (rest) rest.appendChild(section);
    else marker.appendChild(section);
    bindTabs(shelves);
    bindKeepKeys();
    selectShelf(active.id, shelves, false);
    lastProfileId = current.id;
  }

  function scheduleRetry(card) {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      catalogCache = null;
      mount(card);
    }, 250);
  }

  function onRender(card) {
    const id = card && card.id ? card.id : "";
    if (!jumping && id && lastProfileId && id !== lastProfileId) stack.clear();
    if (!jumping && id && !lastProfileId) {
      /* First paint of a freshly opened profile. */
    }
    mount(card);
  }

  function hook() {
    if (hooked) return;
    hooked = true;
    if (typeof renderProfile === "function") {
      const originalRender = renderProfile;
      renderProfile = function (card) {
        const result = originalRender.apply(this, arguments);
        try { onRender(card); } catch (e) {}
        return result;
      };
    }
    if (typeof closeProfile === "function") {
      const originalClose = closeProfile;
      closeProfile = function () {
        stack.clear();
        lastProfileId = "";
        activeShelfId = "";
        catalogCache = null;
        return originalClose.apply(this, arguments);
      };
    }
    if (typeof openProfile === "function") {
      const originalOpen = openProfile;
      openProfile = function (card) {
        const nextId = card && card.id ? card.id : "";
        let pinned = false;
        let currentId = "";
        try {
          pinned = typeof profilePinned !== "undefined" && profilePinned;
          currentId = typeof profileCard !== "undefined" && profileCard && profileCard.id ? profileCard.id : "";
        } catch (e) {}
        if (!jumping && (!pinned || (nextId && currentId && nextId !== currentId))) {
          stack.clear();
          activeShelfId = "";
        }
        const result = originalOpen.apply(this, arguments);
        try { paintBack(); } catch (e) {}
        return result;
      };
    }
  }

  hook();
  window.BinderRelatedUI = {
    mount: mount,
    stack: stack,
    back: goBack
  };
})();
