/* Second Look screen. Loaded only after the shelf row is opened.
   Prices come from the cached file already in memory. No network price calls. */
(function () {
  let rootEl = null;
  let hooks = null;
  let sortMode = "newest";
  let cheaperOnly = false;
  let confirming = false;
  let token = 0;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function lib() {
    return window.BinderSecondLook;
  }

  function storage() {
    return (hooks && hooks.storage) || window.localStorage;
  }

  function lookup(id) {
    if (hooks && typeof hooks.priceOf === "function") return hooks.priceOf(id);
    return null;
  }

  function focusAfter(focusId, hadInside) {
    if (!rootEl) return;
    if (focusId) {
      const kept = document.getElementById(focusId);
      if (kept) { kept.focus(); return; }
    }
    const active = document.activeElement;
    if (active && active !== document.body && !rootEl.contains(active)) return;
    if (hadInside) return;
    const back = document.getElementById("backSecondLook");
    if (back) back.focus();
  }

  function artMarkup(row) {
    const card = {
      id: row.id,
      name: row.name,
      set: row.set,
      thumb: row.img,
      img: row.img,
      image: row.img
    };
    const urls = window.BinderArt && BinderArt.chain
      ? BinderArt.chain(card)
      : [row.img].filter(Boolean);
    if (!urls.length) return `<span class="second-look-ph" aria-hidden="true"></span>`;
    return `<img alt="" width="120" height="168" src="${esc(urls[0])}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async" loading="lazy">`;
  }

  function priceBits(row) {
    const L = lib();
    const shown = L && L.priceDisplay ? L.priceDisplay(row.price, row.current) : null;
    if (!shown || !shown.main) return { price: "", passedAt: "" };
    if (/NaN|undefined|\$0\.00/i.test(shown.main) || /NaN|undefined|\$0\.00/i.test(shown.passedAt || "")) {
      return { price: "", passedAt: "" };
    }
    return {
      price: `<span class="second-look-price">${esc(shown.main)}</span>`,
      passedAt: shown.passedAt ? `<span class="second-look-passed">${esc(shown.passedAt)}</span>` : ""
    };
  }

  function deltaChip(row) {
    const L = lib();
    const shown = L && L.priceDisplay ? L.priceDisplay(row.price, row.current) : null;
    const change = row && row.delta;
    if (!shown || !shown.showChip || !change || !change.shortChip || !change.label) return "";
    if (/NaN|undefined|\$0\.00/i.test(change.shortChip) || /NaN|undefined|\$0\.00/i.test(change.label)) return "";
    return `<span class="second-look-delta ${esc(change.dir)}"><span aria-hidden="true">${esc(change.shortChip)}</span><span class="sr-only">${esc(change.label)}</span></span>`;
  }

  function cardTile(row) {
    const setLine = row.set || "";
    const bits = priceBits(row);
    const chip = deltaChip(row);
    return `<article class="second-look-card" data-passed="${esc(row.id)}">
      <button type="button" class="second-look-open" data-open="${esc(row.id)}">
        <span class="second-look-art">${artMarkup(row)}</span>
        <span class="second-look-copy">
          <b class="second-look-name">${esc(row.name || "Card")}</b>
          <span class="fine second-look-set">${esc(setLine || " ")}</span>
          ${bits.price || `<span class="second-look-price is-empty" aria-hidden="true">&nbsp;</span>`}
          ${bits.passedAt || `<span class="second-look-passed is-empty" aria-hidden="true">&nbsp;</span>`}
          ${chip || `<span class="second-look-delta is-empty" aria-hidden="true">&nbsp;</span>`}
          <span class="sr-only">Open card profile</span>
        </span>
      </button>
      <div class="second-look-acts">
        <button type="button" class="chip second-look-rescue" data-rescue="${esc(row.id)}">Rescue to Wishlist<span class="sr-only"> for ${esc(row.name || "card")}</span></button>
        <button type="button" class="chip" data-profile="${esc(row.id)}">Open card profile<span class="sr-only"> for ${esc(row.name || "card")}</span></button>
        <button type="button" class="chip" data-dismiss="${esc(row.id)}">Dismiss for good<span class="sr-only"> ${esc(row.name || "card")}</span></button>
      </div>
    </article>`;
  }

  function sortButton(id, mode, label, spoken) {
    const on = sortMode === mode;
    return `<button type="button" role="radio" id="${id}" data-sort="${mode}" aria-checked="${on ? "true" : "false"}" aria-label="${esc(spoken || label)}">${esc(label)}</button>`;
  }

  function markup(rows, total) {
    const L = lib();
    const cheaper = L ? L.cheaperCount(L.read(storage()), lookup) : 0;
    const status = total
      ? (total === 1 ? "1 passed card" : total + " passed cards") + (cheaper ? ". " + L.cheaperLabel(cheaper) + "." : ".")
      : "Nothing in the pile yet. Pass a card in Hunt and it waits here.";
    const empty = cheaperOnly
      ? `<p class="empty-state">None of the passed cards are cheaper in the cached prices yet.</p>`
      : `<p class="empty-state">Pass a card in Hunt and it lands here, so you can come back for a second look.</p>`;
    const grid = rows.length
      ? `<div class="second-look-grid" role="list">${rows.map(row => `<div role="listitem">${cardTile(row)}</div>`).join("")}</div>`
      : empty;
    const confirm = confirming
      ? `<div class="second-look-confirm" role="group" aria-labelledby="secondLookClearAsk">
          <p id="secondLookClearAsk">Clear the whole pile? Passed cards leave this list. Your wishlist stays as it is.</p>
          <button type="button" class="chip" id="secondLookKeep">Keep the pile</button>
          <button type="button" class="chip danger" id="secondLookClearYes">Clear pile</button>
        </div>`
      : (total ? `<button type="button" class="chip danger" id="secondLookClear">Clear pile</button>` : "");
    return `<div class="second-look-wrap" data-second-look-ready="1">
      <div class="booktools"><button class="chip" id="backSecondLook" type="button">All binders</button>${confirming ? "" : confirm}</div>
      ${confirming ? confirm : ""}
      <h2 class="second-look-title" id="secondLookTitle">Second Look</h2>
      <p class="second-look-lead" id="secondLookStatus" role="status">${esc(status)}</p>
      <div class="second-look-tools">
        <div class="second-look-sort" role="radiogroup" aria-label="Sort passed cards">
          ${sortButton("secondLookNewest", "newest", "Newest")}
          ${sortButton("secondLookDrop", "drop", "Drop", "Biggest drop")}
          ${sortButton("secondLookPrice", "price", "Price", "Price high to low")}
        </div>
        <button type="button" class="chip" id="secondLookCheaper" aria-pressed="${cheaperOnly ? "true" : "false"}">Got cheaper</button>
      </div>
      ${grid}
    </div>`;
  }

  function bindImages() {
    if (!rootEl) return;
    rootEl.querySelectorAll(".second-look-art img").forEach(img => {
      img.addEventListener("error", () => {
        if (window.BinderArt && BinderArt.step(img)) return;
        const next = (img.getAttribute("data-art") || "").split("|").filter(Boolean);
        if (next.length) {
          img.setAttribute("data-art", next.slice(1).join("|"));
          img.src = next[0];
          return;
        }
        img.remove();
      });
    });
  }

  function bind(rows) {
    if (!rootEl || !hooks) return;
    const back = document.getElementById("backSecondLook");
    if (back) back.onclick = () => hooks.onBack && hooks.onBack();
    rootEl.querySelectorAll("[data-sort]").forEach(btn => {
      btn.onclick = () => {
        sortMode = btn.getAttribute("data-sort") || "newest";
        renderNow(btn.id);
      };
    });
    const group = rootEl.querySelector(".second-look-sort");
    if (group) group.onkeydown = event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const order = ["newest", "drop", "price"];
      const i = order.indexOf(sortMode);
      const next = event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? order[(i + order.length - 1) % order.length]
        : order[(i + 1) % order.length];
      sortMode = next;
      const id = next === "drop" ? "secondLookDrop" : next === "price" ? "secondLookPrice" : "secondLookNewest";
      renderNow(id);
    };
    const cheaper = document.getElementById("secondLookCheaper");
    if (cheaper) cheaper.onclick = () => {
      cheaperOnly = !cheaperOnly;
      renderNow("secondLookCheaper");
    };
    const clearBtn = document.getElementById("secondLookClear");
    if (clearBtn) clearBtn.onclick = () => {
      confirming = true;
      renderNow("secondLookKeep");
    };
    const keep = document.getElementById("secondLookKeep");
    if (keep) keep.onclick = () => {
      confirming = false;
      renderNow("secondLookClear");
    };
    const yes = document.getElementById("secondLookClearYes");
    if (yes) yes.onclick = () => {
      confirming = false;
      if (hooks.onClear) hooks.onClear();
      renderNow("backSecondLook");
    };
    const byId = new Map();
    rows.forEach(row => byId.set(row.id, row));
    rootEl.querySelectorAll("[data-open], [data-profile]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-open") || btn.getAttribute("data-profile");
        const row = byId.get(id);
        if (row && hooks.onOpen) hooks.onOpen(row);
      };
    });
    rootEl.querySelectorAll("[data-rescue]").forEach(btn => {
      btn.onclick = () => {
        const row = byId.get(btn.getAttribute("data-rescue"));
        if (row && hooks.onRescue) hooks.onRescue(row);
      };
    });
    rootEl.querySelectorAll("[data-dismiss]").forEach(btn => {
      btn.onclick = () => {
        const row = byId.get(btn.getAttribute("data-dismiss"));
        if (row && hooks.onDismiss) hooks.onDismiss(row);
      };
    });
    bindImages();
  }

  function renderNow(focusId) {
    if (!rootEl || !hooks || !lib()) return;
    const L = lib();
    const active = document.activeElement;
    const hadInside = !!(active && rootEl.contains(active));
    const keep = focusId || (hadInside && active.id) || "";
    const top = rootEl.scrollTop;
    const all = L.read(storage());
    const rows = L.view(storage(), lookup, { sort: sortMode, cheaperOnly });
    rootEl.innerHTML = markup(rows, all.length);
    bind(rows);
    rootEl.scrollTop = top;
    focusAfter(keep, hadInside && !keep);
  }

  function paint() {
    if (!rootEl || !hooks || !lib()) return;
    const my = ++token;
    if (hooks.ready && !hooks.ready()) {
      rootEl.innerHTML = `<div class="second-look-wrap"><div class="booktools"><button class="chip" id="backSecondLook" type="button">All binders</button></div><h2 class="second-look-title" id="secondLookTitle">Second Look</h2><p class="second-look-lead" role="status" aria-busy="true">Reading cached prices…</p></div>`;
      const back = document.getElementById("backSecondLook");
      if (back) back.onclick = () => hooks.onBack && hooks.onBack();
      const pending = hooks.load && hooks.load();
      if (pending && typeof pending.then === "function") pending.then(() => { if (my === token) paint(); });
      return;
    }
    renderNow("");
  }

  function open(el, bridge) {
    rootEl = el;
    hooks = bridge;
    confirming = false;
    paint();
  }

  window.BinderSecondLookUI = { open, refresh: paint };
})();
