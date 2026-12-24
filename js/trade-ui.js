/* Trade Check sheet. Loaded only after Trade Check is opened.
   Prices stay on the cached catalog. The draft lives in bh.trade.v1. */
(function () {
  let rootEl = null;
  let hooks = null;
  let state = null;
  let query = "";
  let filter = "all";
  let addingTo = "give";
  let cashDraft = { give: "", get: "" };
  let lastAnnounce = "";
  let searchTimer = 0;

  function T() { return window.BinderTrade; }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function storage() {
    return hooks && hooks.storage ? hooks.storage() : window.localStorage;
  }

  function cards() {
    try { return hooks && hooks.cards ? hooks.cards() : {}; }
    catch (e) { return {}; }
  }

  function ready() {
    try { return !!(hooks && hooks.ready && hooks.ready()); }
    catch (e) { return false; }
  }

  function ownedIds() {
    try {
      const list = hooks && hooks.ownedIds ? hooks.ownedIds() : [];
      return list instanceof Set ? list : new Set(list || []);
    } catch (e) { return new Set(); }
  }

  function wishIds() {
    try {
      const list = hooks && hooks.wishIds ? hooks.wishIds() : [];
      return list instanceof Set ? list : new Set(list || []);
    } catch (e) { return new Set(); }
  }

  function setName(id) {
    try { return hooks && hooks.setName ? hooks.setName(id) : id; }
    catch (e) { return id; }
  }

  function announce(text) {
    if (text && hooks && hooks.announce) hooks.announce(text);
  }

  function namesFor(bag) {
    const names = {};
    Object.keys(bag || {}).forEach(id => {
      const rec = bag[id];
      const parts = T().splitId(id);
      names[id] = {
        name: rec && rec.name,
        setName: setName(parts.setId)
      };
    });
    ((state && state.give) || []).concat((state && state.get) || []).forEach(line => {
      if (!line || !line.id || names[line.id]) return;
      const parts = T().splitId(line.id);
      names[line.id] = { name: line.name, setName: setName(parts.setId) };
    });
    return names;
  }

  function persist() {
    T().write(storage(), state);
  }

  function report() {
    return T().summarize(state, cards(), namesFor(cards()));
  }

  function moneyOrDash(total, unpriced) {
    if (total == null) return unpriced ? "Unpriced" : "—";
    return T().totalText(total) || "—";
  }

  function thumbHtml(art, name, id) {
    const card = {
      id: id || "",
      img: art && art.img,
      thumb: art && art.thumb,
      image: art && art.image,
      backup: art && art.backup,
      setId: art && art.setId,
      number: art && art.number
    };
    const urls = window.BinderArt && BinderArt.chain ? BinderArt.chain(card) : [];
    const src = urls.length ? urls[0] : (art && (art.thumb || art.img) || "");
    if (!src) return `<span class="trade-art" aria-hidden="true"></span>`;
    return `<img alt="" width="36" height="50" src="${esc(src)}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async" loading="lazy">`;
  }

  function optionHtml(opt, selected) {
    const money = opt.price != null ? T().moneyText(opt.price) : "Unpriced";
    return `<option value="${esc(opt.key)}"${opt.key === selected ? " selected" : ""}>${esc(opt.label)} · ${esc(money || "Unpriced")}</option>`;
  }

  function priceSelect(side, index, row) {
    const options = row.options || [];
    if (options.length < 2) return "";
    const plain = options.filter(opt => opt.kind !== "grade");
    const grades = options.filter(opt => opt.kind === "grade");
    const groups = [];
    grades.forEach(opt => {
      const key = opt.printing || "";
      let group = groups.find(item => item.key === key);
      if (!group) {
        group = { key, label: opt.printingLabel || "Graded", options: [] };
        groups.push(group);
      }
      group.options.push(opt);
    });
    const body = plain.map(opt => optionHtml(opt, row.price)).join("")
      + (groups.length > 1
        ? groups.map(group => `<optgroup label="${esc(group.label)}">${group.options.map(opt => optionHtml(opt, row.price)).join("")}</optgroup>`).join("")
        : grades.map(opt => optionHtml(opt, row.price)).join(""));
    return `<label class="trade-price"><span class="sr-only">Price for ${esc(row.name)}</span><select data-trade-price="${esc(side)}" data-index="${index}" aria-label="Price for ${esc(row.name)}">${body}</select></label>`;
  }

  function lineHtml(side, row, index) {
    const price = row.priced ? T().moneyText(row.lineTotal) : "";
    const chip = row.priced ? `<b class="trade-money">${esc(price)}</b>` : `<span class="trade-unpriced">Unpriced</span>`;
    const meta = [row.setName, row.number ? "#" + row.number : ""].filter(Boolean).join(" · ");
    return `<article class="trade-line" data-side="${esc(side)}" data-index="${index}">
      ${thumbHtml(row.art, row.name, row.id)}
      <div class="trade-line-copy">
        <b>${esc(row.name)}</b>
        <span class="fine">${esc(meta)}</span>
        ${priceSelect(side, index, row)}
      </div>
      <div class="trade-line-side">
        ${chip}
        <div class="trade-qty" role="group" aria-label="Quantity for ${esc(row.name)}">
          <button type="button" class="trade-step" data-trade-qty="${esc(side)}" data-index="${index}" data-delta="-1" aria-label="Decrease quantity of ${esc(row.name)}">−</button>
          <span aria-live="polite">${row.qty}</span>
          <button type="button" class="trade-step" data-trade-qty="${esc(side)}" data-index="${index}" data-delta="1" aria-label="Increase quantity of ${esc(row.name)}">+</button>
        </div>
        <button type="button" class="trade-remove" data-trade-remove="${esc(side)}" data-index="${index}" aria-label="Remove ${esc(row.name)} from ${side === "get" ? "You Get" : "You Give"}">Remove</button>
      </div>
    </article>`;
  }

  function sideHtml(side, bag, title) {
    const cashId = side === "get" ? "tradeCashGet" : "tradeCashGive";
    const cashVal = cashDraft[side];
    const lines = bag.rows.length
      ? bag.rows.map((row, index) => lineHtml(side, row, index)).join("")
      : `<p class="fine trade-empty">${side === "get" ? "Search and add cards you would receive." : "Search and add cards you would give."}</p>`;
    const market = bag.cardsMarket != null ? T().moneyText(bag.cardsMarket) : "";
    const credit = bag.credit != null ? T().moneyText(bag.credit) : "";
    let note = "";
    if (side === "give" && state.tradeIn < 100 && market) {
      note = `<p class="fine trade-credit">Market ${esc(market)} · vendor credit ${esc(credit || "under one cent")} at ${state.tradeIn}%</p>`;
    }
    if (bag.unpriced) {
      note += `<p class="fine">${bag.unpriced === 1 ? "1 unpriced card stays out of this total." : bag.unpriced + " unpriced cards stay out of this total."}</p>`;
    }
    return `<section class="trade-side trade-${side}" aria-labelledby="trade${side === "get" ? "Get" : "Give"}Title">
      <div class="trade-side-head">
        <h3 id="trade${side === "get" ? "Get" : "Give"}Title">${esc(title)}</h3>
        <b class="trade-side-total">${esc(moneyOrDash(bag.total, bag.unpriced))}</b>
      </div>
      ${note}
      <div class="trade-lines">${lines}</div>
      <label class="trade-cash" for="${cashId}">Cash (+$)
        <input id="${cashId}" data-trade-cash="${esc(side)}" type="text" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00" value="${esc(cashVal)}" aria-label="Cash added on ${side === "get" ? "You Get" : "You Give"}">
      </label>
    </section>`;
  }

  function resultHtml(row) {
    const price = row.priced ? T().moneyText(row.price) : "";
    const chip = row.priced ? `<b class="trade-money">${esc(price)}</b>` : `<span class="trade-unpriced">Unpriced</span>`;
    const tags = [row.owned ? "Owned" : "", row.wish ? "Wishlist" : ""].filter(Boolean).join(" · ");
    const meta = [row.setName, row.number ? "#" + row.number : "", tags].filter(Boolean).join(" · ");
    return `<button type="button" class="trade-hit" data-trade-add="${esc(row.id)}">
      ${thumbHtml(row.art, row.name, row.id)}
      <span class="trade-line-copy"><b>${esc(row.name)}</b><span class="fine">${esc(meta)}</span></span>
      ${chip}
    </button>`;
  }

  function meterHtml(data) {
    const meter = data.meter;
    const deltaMoney = meter.delta != null && meter.dir && meter.dir !== "flat" ? T().moneyText(Math.abs(meter.delta)) : "";
    const pct = meter.pct >= 0.1 ? meter.pct.toFixed(1) + "%" : "";
    const diff = deltaMoney
      ? `<p class="trade-diff ${esc(meter.dir)}">${esc(deltaMoney)}${pct ? " · " + esc(pct) : ""} ${meter.dir === "up" ? "in your favor" : "overpay"}</p>`
      : `<p class="trade-diff">${meter.kind === "fair" ? "Sides match within 5%." : "Add priced cards to compare."}</p>`;
    return `<div class="trade-meter trade-${esc(meter.kind)}" role="status">
      <div class="trade-meter-pair">
        <div><span>You Give</span><b>${esc(moneyOrDash(data.give.total, data.give.unpriced))}</b></div>
        <div><span>You Get</span><b>${esc(moneyOrDash(data.get.total, data.get.unpriced))}</b></div>
      </div>
      <p class="trade-badge">${esc(meter.badge)}</p>
      ${diff}
    </div>`;
  }

  function markup(data) {
    const hits = T().searchCatalog(cards(), query, {
      filter,
      ownedIds: ownedIds(),
      wishIds: wishIds(),
      setName
    });
    const hint = !ready()
      ? `<p class="trade-wait" role="status">Loading the saved catalog…</p>`
      : (!query && filter === "all"
        ? `<p class="fine">Owned and wishlist cards show first. Type a name, set, or number to search the saved catalog.</p>`
        : "");
    const results = hits.length
      ? hits.map(resultHtml).join("")
      : (ready() ? `<p class="fine">No cards match that search.</p>` : "");
    const presets = T().PRESETS.map(pct => {
      const on = state.tradeIn === pct;
      const label = pct === 100 ? "100% even" : pct + "% vendor";
      return `<button type="button" class="chip trade-preset${on ? " on" : ""}" data-trade-in="${pct}" aria-pressed="${on ? "true" : "false"}">${esc(label)}</button>`;
    }).join("");
    return `<div class="trade-root">
      <header class="trade-head">
        <div class="trade-head-top">
          <div>
            <p class="kicker">Card show & friends</p>
            <h2 id="tradeTitle">Trade Check</h2>
          </div>
          <button class="chip" type="button" id="tradeDone">Done</button>
        </div>
        ${meterHtml(data)}
        <p class="fine trade-mode">${esc(T().tradeInLabel(state.tradeIn))}</p>
      </header>
      <div class="trade-body">
        <div class="trade-presets" role="group" aria-label="Trade-in percent">${presets}</div>
        <div class="trade-pair">
          ${sideHtml("give", data.give, "You Give")}
          ${sideHtml("get", data.get, "You Get")}
        </div>
        <section class="trade-search" aria-labelledby="tradeSearchTitle">
          <h3 id="tradeSearchTitle">Add a card</h3>
          <div class="trade-addto" role="group" aria-label="Add search results to">
            <button type="button" class="chip${addingTo === "give" ? " on" : ""}" data-trade-to="give" aria-pressed="${addingTo === "give" ? "true" : "false"}">You Give</button>
            <button type="button" class="chip${addingTo === "get" ? " on" : ""}" data-trade-to="get" aria-pressed="${addingTo === "get" ? "true" : "false"}">You Get</button>
          </div>
          <label class="field" for="tradeFind">Search catalog
            <input id="tradeFind" type="search" value="${esc(query)}" placeholder="Name, set, or number" autocomplete="off" enterkeyhint="search" aria-label="Search the saved catalog by name, set, or number">
          </label>
          <div class="trade-filters" role="group" aria-label="Catalog filter">
            <button type="button" class="chip${filter === "all" ? " on" : ""}" data-trade-filter="all" aria-pressed="${filter === "all" ? "true" : "false"}">All</button>
            <button type="button" class="chip${filter === "owned" ? " on" : ""}" data-trade-filter="owned" aria-pressed="${filter === "owned" ? "true" : "false"}">Owned</button>
            <button type="button" class="chip${filter === "wish" ? " on" : ""}" data-trade-filter="wish" aria-pressed="${filter === "wish" ? "true" : "false"}">Wishlist</button>
          </div>
          ${hint}
          <div class="trade-hits">${results}</div>
        </section>
      </div>
      <footer class="trade-foot">
        <button type="button" class="chip" id="tradeClear">Clear</button>
        <button type="button" class="chip" id="tradeSwap">Swap</button>
        <button type="button" class="go" id="tradeCopy">Copy summary</button>
      </footer>
    </div>`;
  }

  function bindImages() {
    if (!rootEl) return;
    rootEl.querySelectorAll("img").forEach(img => {
      img.addEventListener("error", () => {
        if (window.BinderArt && BinderArt.step(img)) return;
        const span = document.createElement("span");
        span.className = "trade-art";
        span.setAttribute("aria-hidden", "true");
        img.replaceWith(span);
      });
    });
  }

  function keepFocus(selector) {
    if (!selector || !rootEl) return;
    const el = rootEl.querySelector(selector);
    if (el && el.focus) el.focus();
  }

  function paintSoon(focusSel) {
    setTimeout(() => paint(focusSel), 0);
  }

  function paint(focusSel) {
    if (!rootEl || !T()) return;
    const data = report();
    const find = rootEl.querySelector("#tradeFind");
    const findFocused = find && document.activeElement === find;
    const caret = findFocused ? find.selectionStart : null;
    rootEl.innerHTML = markup(data);
    bind();
    bindImages();
    if (findFocused) {
      const again = rootEl.querySelector("#tradeFind");
      if (again) {
        again.focus();
        if (caret != null && again.setSelectionRange) {
          try { again.setSelectionRange(caret, caret); } catch (e) {}
        }
      }
    } else {
      keepFocus(focusSel);
    }
    const spoken = data.meter.badge + ". You Give " + moneyOrDash(data.give.total, data.give.unpriced) + ". You Get " + moneyOrDash(data.get.total, data.get.unpriced) + ".";
    if (spoken !== lastAnnounce) {
      lastAnnounce = spoken;
      announce(spoken);
    }
  }

  function bind() {
    if (!rootEl) return;
    const done = rootEl.querySelector("#tradeDone");
    if (done) done.onclick = () => { if (hooks && hooks.close) hooks.close(); };
    const clear = rootEl.querySelector("#tradeClear");
    if (clear) clear.onclick = () => {
      state = T().emptyState();
      cashDraft = { give: "", get: "" };
      persist();
      paint("#tradeClear");
      announce("Trade Check cleared.");
    };
    const swap = rootEl.querySelector("#tradeSwap");
    if (swap) swap.onclick = () => {
      state = T().swap(state);
      const cash = cashDraft.give;
      cashDraft.give = cashDraft.get;
      cashDraft.get = cash;
      persist();
      paint("#tradeSwap");
      announce("Sides swapped.");
    };
    const copy = rootEl.querySelector("#tradeCopy");
    if (copy) copy.onclick = async () => {
      const text = T().summaryText(report());
      try {
        await navigator.clipboard.writeText(text);
        announce("Trade summary copied.");
      } catch (e) {
        announce("Trade summary ready.");
      }
    };
    rootEl.querySelectorAll("[data-trade-in]").forEach(btn => {
      btn.onclick = () => {
        state = T().setTradeIn(state, Number(btn.getAttribute("data-trade-in")));
        persist();
        paint("[data-trade-in='" + state.tradeIn + "']");
      };
    });
    rootEl.querySelectorAll("[data-trade-to]").forEach(btn => {
      btn.onclick = () => {
        addingTo = btn.getAttribute("data-trade-to") === "get" ? "get" : "give";
        paint("[data-trade-to='" + addingTo + "']");
      };
    });
    rootEl.querySelectorAll("[data-trade-filter]").forEach(btn => {
      btn.onclick = () => {
        filter = btn.getAttribute("data-trade-filter") || "all";
        paint("[data-trade-filter='" + filter + "']");
      };
    });
    const find = rootEl.querySelector("#tradeFind");
    if (find) {
      find.oninput = () => {
        query = find.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => paint("#tradeFind"), 80);
      };
    }
    rootEl.querySelectorAll("[data-trade-add]").forEach(btn => {
      btn.onclick = () => {
        const hitName = (btn.querySelector("b") || {}).textContent || "";
        state = T().addCard(state, addingTo, btn.getAttribute("data-trade-add"), "raw", hitName);
        persist();
        paint("[data-trade-add='" + btn.getAttribute("data-trade-add") + "']");
      };
    });
    rootEl.querySelectorAll("[data-trade-remove]").forEach(btn => {
      btn.onclick = () => {
        state = T().removeCard(state, btn.getAttribute("data-trade-remove"), Number(btn.getAttribute("data-index")));
        persist();
        paint("#tradeFind");
      };
    });
    rootEl.querySelectorAll("[data-trade-qty]").forEach(btn => {
      btn.onclick = () => {
        const side = btn.getAttribute("data-trade-qty");
        const index = Number(btn.getAttribute("data-index"));
        const delta = Number(btn.getAttribute("data-delta"));
        const line = state[side] && state[side][index];
        if (!line) return;
        const nextQty = line.qty + delta;
        if (nextQty < 1) state = T().removeCard(state, side, index);
        else state = T().setQty(state, side, index, nextQty);
        persist();
        paint("[data-trade-qty='" + side + "'][data-index='" + index + "'][data-delta='" + delta + "']");
      };
    });
    rootEl.querySelectorAll("[data-trade-price]").forEach(sel => {
      sel.onchange = () => {
        state = T().setPrice(state, sel.getAttribute("data-trade-price"), Number(sel.getAttribute("data-index")), sel.value);
        persist();
        paintSoon("[data-trade-price='" + sel.getAttribute("data-trade-price") + "'][data-index='" + sel.getAttribute("data-index") + "']");
      };
    });
    rootEl.querySelectorAll("[data-trade-cash]").forEach(input => {
      input.oninput = () => {
        const side = input.getAttribute("data-trade-cash") === "get" ? "get" : "give";
        cashDraft[side] = input.value;
      };
      input.onchange = () => {
        const side = input.getAttribute("data-trade-cash") === "get" ? "get" : "give";
        cashDraft[side] = input.value;
        state = T().setCash(state, side, input.value);
        persist();
        paintSoon("#" + input.id);
      };
    });
  }

  function cashText(amount) {
    return amount == null ? "" : String(amount);
  }

  function open(el, nextHooks, seed) {
    rootEl = el;
    hooks = nextHooks || hooks;
    const bag = cards();
    state = T().read(storage());
    cashDraft = { give: cashText(state.giveCash), get: cashText(state.getCash) };
    if (seed && seed.id) {
      addingTo = seed.side === "get" ? "get" : "give";
      state = T().addCard(state, addingTo, seed.id, "raw", seed.name);
      persist();
    }
    lastAnnounce = "";
    paint(seed && seed.id ? "#tradeFind" : "#tradeDone");
    if (!ready() && hooks && hooks.load) {
      const pending = hooks.load();
      if (pending && typeof pending.then === "function") {
        pending.then(() => {
          if (!rootEl) return;
          state = T().read(storage());
          persist();
          paint();
        }).catch(() => {});
      }
    }
  }

  function close() {
    rootEl = null;
  }

  window.BinderTradeUI = { open, close, refresh: paint };
})();
