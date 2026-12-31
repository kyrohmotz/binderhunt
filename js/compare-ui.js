/* Compare sheet. Loaded only after Compare is opened or a card is added.
   Prices come from the cached files already in memory. No network price calls. */
(function () {
  let hooks = null;
  let sheet = null;
  let opener = null;
  let pending = null;
  let lastClear = null;
  let token = 0;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function lib() {
    return window.BinderCompare;
  }

  function storage() {
    return (hooks && hooks.storage) || window.localStorage;
  }

  function announce(text) {
    if (hooks && typeof hooks.announce === "function") hooks.announce(text);
  }

  function factsOf(card) {
    if (hooks && typeof hooks.facts === "function") return hooks.facts(card) || {};
    return {};
  }

  function artMarkup(card) {
    const urls = window.BinderArt && BinderArt.chain
      ? BinderArt.chain(card)
      : [card.thumb || card.img].filter(Boolean);
    if (!urls.length) return `<span class="compare-ph" aria-hidden="true"></span>`;
    return `<img alt="" width="120" height="168" src="${esc(urls[0])}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async" loading="lazy">`;
  }

  function badge(show, label) {
    if (!show) return "";
    return `<span class="compare-badge">${esc(label)}</span>`;
  }

  function cell(text, best, badgeLabel) {
    const L = lib();
    const shown = L.safeCell(text);
    return `<td class="compare-cell${best ? " best" : ""}">${esc(shown)}${badge(best, badgeLabel)}</td>`;
  }

  function ensureSheet() {
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.id = "compareSheet";
    sheet.className = "compare-sheet";
    sheet.hidden = true;
    sheet.innerHTML = `<button class="backdrop" type="button" tabindex="-1" aria-label="Close compare"></button>
      <div class="compare-card" role="dialog" aria-modal="true" aria-labelledby="compareTitle">
        <div class="compare-top">
          <h2 id="compareTitle">Compare</h2>
          <button class="chip" type="button" id="compareDone">Done</button>
        </div>
        <p class="fine compare-lead" id="compareLead">Side-by-side prices from the cached files. Up to 3 cards.</p>
        <div class="compare-tools">
          <button class="chip" type="button" id="compareClear">Clear all</button>
        </div>
        <div id="compareReplace" hidden></div>
        <div id="compareBody"></div>
      </div>`;
    document.body.appendChild(sheet);
    sheet.querySelector(".backdrop").onclick = close;
    document.getElementById("compareDone").onclick = close;
    document.getElementById("compareClear").onclick = onClear;
    return sheet;
  }

  function rowsFromState(state) {
    const L = lib();
    return (state.cards || []).map(card => {
      const facts = factsOf(card);
      const price = L.cents(facts.price);
      const psa10 = L.cents(facts.psa10);
      const psa9 = L.cents(facts.psa9);
      const target = L.cents(facts.target);
      return {
        card,
        facts,
        id: card.id,
        price,
        psa10,
        psa9,
        target,
        drop: L.dropOf(facts.moves)
      };
    });
  }

  function tableHtml(rows, picks) {
    const L = lib();
    const cols = rows.length;
    const heads = rows.map(row => {
      const card = row.card;
      const label = [card.name, card.set, card.number ? "#" + card.number : ""].filter(Boolean).join(", ");
      return `<th class="compare-head" scope="col">
        <button type="button" class="compare-open" data-compare-open="${esc(card.id)}" aria-label="${esc("Open " + label)}">
          <span class="compare-art">${artMarkup(card)}</span>
          <b class="compare-name">${esc(card.name)}</b>
        </button>
        <button type="button" class="chip" data-compare-remove="${esc(card.id)}" aria-label="${esc("Remove " + card.name + " from compare")}">Remove</button>
      </th>`;
    }).join("");
    const line = (label, render) => `<tr><th class="compare-label" scope="row">${esc(label)}</th>` + rows.map(render).join("") + `</tr>`;
    return `<div class="compare-scroll"><table class="compare-table" data-cols="${cols}">
      <caption class="sr-only">Card comparison</caption>
      <thead><tr><th class="compare-label" scope="col">Card</th>${heads}</tr></thead>
      <tbody>
      ${line("Raw market", row => cell(L.shownMoney(row.price), picks.cheapest === row.id, "Cheapest"))}
      ${line("Updated", row => cell(L.updatedLine(row.facts.updated), false, ""))}
      ${line("7 day", row => cell(L.moveLine(row.facts.moves && row.facts.moves["7d"]), picks.drop === row.id && row.drop && row.drop.window === "7d", "Biggest drop"))}
      ${line("30 day", row => cell(L.moveLine(row.facts.moves && row.facts.moves["30d"]), picks.drop === row.id && row.drop && row.drop.window === "30d", "Biggest drop"))}
      ${line("90 day", row => cell(L.moveLine(row.facts.moves && row.facts.moves["90d"]), picks.drop === row.id && row.drop && row.drop.window === "90d", "Biggest drop"))}
      ${line("PSA 10", row => cell(L.shownMoney(row.psa10), picks.grade === row.id, "Best spread"))}
      ${line("PSA 9", row => cell(L.shownMoney(row.psa9), false, ""))}
      ${line("Target", row => cell(row.target ? L.shownMoney(row.target) : L.DASH, false, ""))}
      ${line("Target gap", row => cell(L.gapLine(row.price, row.target), picks.target === row.id, "Closest"))}
      ${line("Status", row => cell(L.statusLine(!!row.facts.owned, !!row.facts.wish), false, ""))}
      ${line("Set", row => cell(row.facts.set || row.card.set || L.DASH, false, ""))}
      ${line("Rarity", row => cell(row.facts.rarity || row.card.rarity || L.DASH, false, ""))}
      ${line("Illustrator", row => cell(row.facts.artist || row.card.artist || L.NO_DATA, false, ""))}
      </tbody>
    </table></div>`;
  }

  function replaceHtml(state) {
    if (!pending) return "";
    const buttons = (state.cards || []).map(card => `<button type="button" class="chip" data-compare-replace="${esc(card.id)}">Replace ${esc(card.name)}</button>`).join("");
    return `<div class="compare-replace" role="group" aria-labelledby="compareReplaceTitle">
      <h3 id="compareReplaceTitle">Compare holds 3 cards</h3>
      <p class="fine">Replace one to add ${esc(pending.name || "this card")}.</p>
      <div class="compare-replace-list">${buttons}<button type="button" class="chip" id="compareReplaceCancel">Keep these 3</button></div>
    </div>`;
  }

  function bindBody(rows) {
    const body = document.getElementById("compareBody");
    if (!body) return;
    body.querySelectorAll("[data-compare-open]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-compare-open");
        const row = rows.find(item => item.id === id);
        close();
        if (row && hooks && typeof hooks.openProfile === "function") hooks.openProfile(row.card);
      };
    });
    body.querySelectorAll("[data-compare-remove]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-compare-remove");
        lib().remove(storage(), id);
        pending = null;
        paint();
        paintPill();
        announce("Removed from compare.");
        const next = document.getElementById("compareDone");
        if (next) next.focus();
      };
    });
    body.querySelectorAll("img").forEach(img => {
      img.addEventListener("error", () => {
        if (window.BinderArt && BinderArt.step(img)) return;
        const span = document.createElement("span");
        span.className = "compare-ph";
        span.setAttribute("aria-hidden", "true");
        img.replaceWith(span);
      });
    });
  }

  function bindReplace() {
    const host = document.getElementById("compareReplace");
    if (!host) return;
    host.querySelectorAll("[data-compare-replace]").forEach(btn => {
      btn.onclick = () => {
        if (!pending) return;
        lib().replace(storage(), btn.getAttribute("data-compare-replace"), pending);
        pending = null;
        paint();
        paintPill();
        announce("Compare updated.");
      };
    });
    const cancel = document.getElementById("compareReplaceCancel");
    if (cancel) cancel.onclick = () => { pending = null; paint(); };
  }

  function paint() {
    const L = lib();
    if (!L) return;
    ensureSheet();
    const state = L.read(storage());
    const body = document.getElementById("compareBody");
    const replace = document.getElementById("compareReplace");
    const clearBtn = document.getElementById("compareClear");
    if (clearBtn) clearBtn.hidden = !state.cards.length;
    if (!state.cards.length) {
      body.innerHTML = `<div class="compare-empty"><p>Add up to 3 cards from a card profile. Then come back here to compare prices.</p></div>`;
    } else {
      const rows = rowsFromState(state);
      const picks = L.bestPicks(rows);
      body.innerHTML = tableHtml(rows, picks);
      bindBody(rows);
    }
    if (replace) {
      replace.hidden = !pending;
      replace.innerHTML = pending ? replaceHtml(state) : "";
      if (pending) bindReplace();
    }
    paintLead(state.cards.length);
    if (state.cards.length) {
      requestAnimationFrame(() => paintLead(state.cards.length));
    }
  }

  function paintLead(n) {
    const lead = document.getElementById("compareLead");
    if (!lead) return;
    if (!n) {
      lead.textContent = "Side-by-side prices from the cached files. Up to 3 cards.";
      return;
    }
    const count = n === 1 ? "1 card" : n + " cards";
    const scroll = document.querySelector(".compare-scroll");
    const needsSwipe = !!(scroll && scroll.scrollWidth > scroll.clientWidth + 2);
    lead.textContent = needsSwipe ? count + ". Swipe sideways to see more." : count + ".";
  }

  function paintPill() {
    const L = lib();
    let pill = document.getElementById("comparePill");
    if (!pill) {
      pill = document.createElement("button");
      pill.id = "comparePill";
      pill.className = "compare-pill";
      pill.type = "button";
      pill.hidden = true;
      pill.onclick = () => open(pill);
      const top = document.querySelector(".stage .top");
      const gear = top && top.querySelector("[data-gear]");
      if (top && gear) top.insertBefore(pill, gear);
      else if (top) top.appendChild(pill);
      else document.body.appendChild(pill);
    }
    const n = L ? L.count(storage()) : 0;
    pill.hidden = n < 1;
    pill.setAttribute("aria-label", n === 1 ? "Compare, 1 card" : "Compare, " + n + " cards");
    if (n < 1) return;
    paintPillFace(pill, n, false);
    if (!fullPillFits(pill)) paintPillFace(pill, n, true);
  }

  function paintPillFace(pill, n, compact) {
    pill.classList.toggle("compact", !!compact);
    if (compact) {
      pill.innerHTML = `<span class="compare-pill-icon" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" focusable="false"><rect x="2" y="3" width="7" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="11" y="3" width="7" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></span><span class="compare-pill-count" aria-hidden="true">${n}</span>`;
    } else {
      pill.textContent = "Compare (" + n + ")";
    }
  }

  function fullPillFits(pill) {
    const top = pill.closest(".stage .top");
    if (!top) return window.innerWidth > 640;
    const context = document.getElementById("context");
    const word = top.querySelector(".word");
    if (top.scrollWidth > top.clientWidth + 1) return false;
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) return false;
    if (context && context.scrollWidth > context.clientWidth + 1) return false;
    if (word && getComputedStyle(word).display !== "none" && word.scrollWidth > word.clientWidth + 1) return false;
    if (pill.scrollWidth > pill.clientWidth + 1) return false;
    const pillBox = pill.getBoundingClientRect();
    if (pillBox.right > window.innerWidth + 1 || pillBox.left < -1) return false;
    if (pillBox.width <= 48 && /Compare/.test(pill.textContent || "")) return false;
    const range = document.createRange();
    range.selectNodeContents(pill);
    const textBoxes = [...range.getClientRects()];
    if (textBoxes.some(box => box.left < pillBox.left - 1 || box.right > pillBox.right + 1 || box.top < pillBox.top - 1 || box.bottom > pillBox.bottom + 1)) return false;
    return true;
  }

  function watchPillFit() {
    if (window.__bhComparePillResize) return;
    window.__bhComparePillResize = true;
    const repaint = () => {
      if (window.BinderCompareUI && typeof BinderCompareUI.paintPill === "function") BinderCompareUI.paintPill();
    };
    const onViewport = () => {
      repaint();
      if (sheet && !sheet.hidden && window.BinderCompare) paintLead(BinderCompare.count(storage()));
    };
    window.addEventListener("resize", onViewport);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onViewport).catch(() => {});
    const top = document.querySelector(".stage .top");
    if (top && window.ResizeObserver) new ResizeObserver(onViewport).observe(top);
  }
  watchPillFit();

  function focusables() {
    if (!sheet) return [];
    return [...sheet.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(el => !el.hidden && el.getClientRects().length);
  }

  function onKey(event) {
    if (!sheet || sheet.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusables();
    if (!items.length) { event.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  }

  function open(from) {
    ensureSheet();
    opener = from || document.activeElement;
    sheet.hidden = false;
    const shell = document.getElementById("shell");
    if (shell) shell.inert = true;
    paint();
    paintPill();
    const done = document.getElementById("compareDone");
    if (done) done.focus();
    document.addEventListener("keydown", onKey, true);
  }

  function close() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    pending = null;
    document.removeEventListener("keydown", onKey, true);
    const shell = document.getElementById("shell");
    if (shell) shell.inert = false;
    const back = opener;
    opener = null;
    if (back && back.isConnected && typeof back.focus === "function") back.focus();
    paintPill();
  }

  function onClear() {
    const L = lib();
    lastClear = L.clear(storage());
    pending = null;
    paint();
    paintPill();
    announce("Compare cleared.");
    if (hooks && typeof hooks.toast === "function") {
      hooks.toast("Compare cleared.", () => {
        if (!lastClear) return;
        L.restore(storage(), lastClear);
        lastClear = null;
        paint();
        paintPill();
        announce("Compare restored.");
      });
    }
  }

  function addCard(card) {
    const L = lib();
    const result = L.add(storage(), card);
    if (result.needReplace) {
      pending = result.pending;
      open(document.activeElement);
      announce("Compare holds 3 cards. Replace one to add this card.");
      return result;
    }
    paintPill();
    if (result.already) announce((card && card.name ? card.name : "Card") + " is already in compare.");
    else announce((card && card.name ? card.name : "Card") + " added to compare.");
    if (sheet && !sheet.hidden) paint();
    return result;
  }

  function isOpen() {
    return !!(sheet && !sheet.hidden);
  }

  function mount(nextHooks) {
    hooks = nextHooks || hooks || {};
    paintPill();
    return api;
  }

  const api = { mount, open, close, addCard, paint, paintPill, isOpen };
  window.BinderCompareUI = api;
})();
