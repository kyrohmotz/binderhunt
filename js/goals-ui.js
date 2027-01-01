/* 2027 collector goals card, picker sheet, and January Hunt prompt.
   Loaded after first paint. Classic script (window.BinderGoalsUI).
   The Hunt prompt is a compact banner: it never covers the swipe deck. */
(function () {
  const G = window.BinderGoals;
  if (!G) return;

  let hostEl = null;
  let sheet = null;
  let opener = null;
  let pickerStep = "types";
  let editingId = "";
  let draftType = "";
  let undoTimer = 0;
  let promptDismissedVisit = false;
  let onboardThisVisit = false;
  let lastCelebrate = "";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function storage() {
    try { return window.localStorage; } catch (e) { return null; }
  }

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

  function announce(text) {
    if (typeof window.announce === "function") window.announce(text);
  }

  function cards() {
    return typeof scrydex !== "undefined" && scrydex && scrydex.cards ? scrydex.cards : {};
  }

  function ownedList() {
    if (typeof ownedIds !== "undefined" && ownedIds && typeof ownedIds.forEach === "function") {
      const out = [];
      ownedIds.forEach(id => out.push(id));
      return out;
    }
    return G.ownedIdsFrom(storage());
  }

  function wishList() {
    if (typeof wish !== "undefined" && Array.isArray(wish)) return wish.map(card => card && card.id).filter(Boolean);
    return [];
  }

  function setNames() {
    const names = {};
    if (typeof meta !== "undefined" && meta && Array.isArray(meta.sets)) {
      meta.sets.forEach(set => { if (set && set.id) names[set.id] = set.name || set.id; });
    }
    return names;
  }

  function ctx() {
    return {
      storage: storage(),
      cards: cards(),
      ownedIds: ownedList(),
      wishIds: wishList(),
      setNames: setNames(),
      now: new Date()
    };
  }

  function firstVisit() {
    if (typeof firstVisitHunt === "function") {
      try { return !!firstVisitHunt(); } catch (e) { return false; }
    }
    return false;
  }

  function onboardBusy() {
    if (typeof bhOnboardPending !== "undefined" && bhOnboardPending) return true;
    const onboard = document.getElementById("onboard");
    return !!(onboard && !onboard.hidden);
  }

  function noteOnboardVisit() {
    if (firstVisit() || onboardBusy()) onboardThisVisit = true;
  }

  function ring(model) {
    const pct = model && Number.isFinite(model.pct) ? Math.max(0, Math.min(100, model.pct)) : 0;
    const r = 18;
    const c = 2 * Math.PI * r;
    const dash = Math.round((pct / 100) * c * 100) / 100;
    const label = (model && model.progressLabel) || (pct + "%");
    return `<div class="goals-ring" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(label)}">
      <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
        <circle class="goals-ring-bg" cx="22" cy="22" r="${r}"></circle>
        <circle class="goals-ring-fg" cx="22" cy="22" r="${r}" stroke-dasharray="${dash} ${c}" transform="rotate(-90 22 22)"></circle>
      </svg>
      <span class="goals-ring-pct">${pct}%</span>
    </div>`;
  }

  function nextHtml(model) {
    const next = model && model.next;
    if (!next || !next.id) return "";
    const money = G.moneyText(next.price);
    const price = money || G.NO_PRICE;
    return `<button type="button" class="goals-next" data-goal-card="${esc(next.id)}">
      <span class="goals-next-kicker">Cheapest next card</span>
      <b>${esc(next.name || "Card")}</b>
      <span class="goals-next-price">${esc(price)}</span>
    </button>`;
  }

  function itemHtml(model, celebrated) {
    const remain = G.safeText(model.remainingLine);
    const done = !!model.complete;
    const just = done && celebrated.indexOf(model.id) < 0;
    const budgetLink = model.needsBudget
      ? `<button type="button" class="goals-budget" data-goal-budget>Set a monthly budget</button>`
      : "";
    return `<article class="goals-item${done ? " done" : ""}${just && !reduceMotion() ? " celebrate" : ""}" data-goal-id="${esc(model.id)}">
      ${ring(model)}
      <div class="goals-copy">
        <h3 class="goals-item-title">${esc(model.title)}</h3>
        <p class="goals-progress">${esc(model.progressLabel || "")}</p>
        ${remain ? `<p class="goals-remain">${esc(remain)}</p>` : ""}
        ${done ? `<p class="goals-done-note">Goal complete. Nice collecting.</p>` : ""}
        ${nextHtml(model)}
        ${budgetLink}
        <div class="goals-item-actions">
          <button type="button" class="goals-edit" data-goal-edit="${esc(model.id)}">Edit</button>
          <button type="button" class="goals-remove" data-goal-remove="${esc(model.id)}">Remove</button>
        </div>
      </div>
    </article>`;
  }

  function cardHtml() {
    const state = G.read(storage());
    const models = G.evaluateAll(ctx());
    const slots = G.MAX - state.goals.length;
    const empty = !state.goals.length
      ? `<p class="goals-empty">Pick up to 3 collecting goals for 2027. Progress fills in as you use BinderHunt.</p>`
      : "";
    const add = slots > 0
      ? `<button type="button" class="go goals-add" data-goal-add>${state.goals.length ? "Add a goal" : "Set your 2027 goals"}</button>`
      : `<p class="fine">Three goals is the yearly cap. Edit or remove one to change course.</p>`;
    const undoNote = G.peekUndoNote ? G.peekUndoNote() : "";
    const undo = G.peekUndo()
      ? `<div class="goals-undo" role="status"><span>${esc(undoNote || "Goal updated.")}</span><button type="button" class="goals-undo-btn" data-goal-undo>Undo</button></div>`
      : "";
    return `<section class="goals-card" aria-labelledby="goalsCardTitle">
      <p class="eyebrow">New year</p>
      <h2 class="goals-title" id="goalsCardTitle">Your 2027 goals</h2>
      ${empty}
      <div class="goals-list">${models.map(model => itemHtml(model, state.celebrated)).join("")}</div>
      ${add}
      ${undo}
    </section>`;
  }

  function promptHost() {
    let node = document.getElementById("goalsPrompt");
    if (node) return node;
    const align = document.querySelector("#viewHunt .hunt-align") || document.getElementById("viewHunt");
    if (!align) return null;
    node = document.createElement("aside");
    node.id = "goalsPrompt";
    node.className = "goals-prompt";
    node.hidden = true;
    node.setAttribute("aria-live", "polite");
    const chipbar = document.getElementById("chipbar");
    const welcome = document.getElementById("welcomeBack");
    if (welcome && welcome.parentNode === align) align.insertBefore(node, welcome.nextSibling);
    else if (chipbar && chipbar.parentNode === align) align.insertBefore(node, chipbar);
    else align.insertBefore(node, align.firstChild);
    return node;
  }

  function hidePrompt() {
    const node = document.getElementById("goalsPrompt");
    if (node) node.hidden = true;
  }

  function paintPrompt() {
    noteOnboardVisit();
    const node = promptHost();
    if (!node) return;
    const hunt = document.getElementById("viewHunt");
    if (hunt && hunt.hidden) { hidePrompt(); return; }
    if (promptDismissedVisit) { hidePrompt(); return; }
    const show = G.shouldShowPrompt({
      storage: storage(),
      now: new Date(),
      firstVisit: firstVisit(),
      onboardBusy: onboardBusy(),
      onboardThisVisit: onboardThisVisit
    });
    if (!show) { hidePrompt(); return; }
    const viewW = document.documentElement.clientWidth || window.innerWidth;
    const viewH = document.documentElement.clientHeight || window.innerHeight;
    const filtersOn = typeof filterFacts === "function" && filterFacts().length > 0;
    if (viewH < 760 && filtersOn) { hidePrompt(); return; }
    node.hidden = false;
    const title = viewW <= 360 ? "Your 2027 goals" : "Set your 2027 goals";
    node.innerHTML = `<div class="goals-prompt-card">
      <p class="goals-prompt-copy"><b id="goalsPromptTitle">${esc(title)}</b></p>
      <div class="goals-prompt-actions">
        <button type="button" class="goals-prompt-go" id="goalsPromptGo">Set goals</button>
        <button type="button" class="goals-prompt-dismiss" id="goalsPromptDismiss" aria-label="Dismiss 2027 goals prompt">×</button>
      </div>
    </div>`;
    const go = document.getElementById("goalsPromptGo");
    const dismiss = document.getElementById("goalsPromptDismiss");
    if (go) go.onclick = () => {
      if (typeof showTab === "function") showTab("value");
      openPicker();
    };
    if (dismiss) dismiss.onclick = () => {
      G.dismissPrompt(storage());
      promptDismissedVisit = true;
      hidePrompt();
      announce("2027 goals prompt dismissed.");
      const deck = document.getElementById("deck");
      if (deck && typeof deck.focus === "function") deck.focus();
      if (typeof protectHuntCard === "function") protectHuntCard();
    };
    if (typeof protectHuntCard === "function") protectHuntCard();
  }

  function ensureSheet() {
    if (sheet && sheet.isConnected) return sheet;
    sheet = document.getElementById("goalsSheet");
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.id = "goalsSheet";
    sheet.className = "goals-sheet";
    sheet.hidden = true;
    document.body.appendChild(sheet);
    return sheet;
  }

  function closeSheet(restore) {
    const node = ensureSheet();
    node.hidden = true;
    document.documentElement.classList.remove("goals-open");
    if (typeof syncInert === "function") syncInert();
    if (typeof retryDailyDrop === "function") retryDailyDrop();
    if (restore !== false && opener && typeof opener.focus === "function") {
      try { opener.focus(); } catch (e) {}
    }
    opener = null;
    pickerStep = "types";
    editingId = "";
    draftType = "";
  }

  function typeButtons() {
    const rows = [
      { id: "set", title: "Complete a set", hint: "Watch owned cards fill the set." },
      { id: "chase", title: "Finish a chase", hint: "A pinned species or illustrator, or pick a Pokémon." },
      { id: "owned", title: "Own N cards", hint: "25, 50, 100, or a custom count." },
      { id: "value", title: "Collection value target", hint: "A dollar goal from cached standard-printing prices." },
      { id: "budget", title: "Stay on budget", hint: "Months on or under your monthly budget." }
    ];
    return `<div class="goals-types" role="list">${rows.map(row => `<button type="button" class="goals-type" role="listitem" data-goal-type="${row.id}"><b>${esc(row.title)}</b><span>${esc(row.hint)}</span></button>`).join("")}</div>`;
  }

  function setPicker() {
    const sets = G.listSets(cards(), setNames());
    const options = sets.slice(0, 400).map(set => `<button type="button" class="goals-pick" data-goal-set="${esc(set.id)}" data-goal-set-name="${esc(set.name)}">${esc(set.name)}</button>`).join("");
    return `<label class="goals-search-label" for="goalsSetFind">Find a set</label>
      <input class="goals-search" id="goalsSetFind" type="search" placeholder="e.g. Evolving Skies" autocomplete="off">
      <div class="goals-picks" id="goalsSetList">${options || `<p class="fine">Sets are still loading.</p>`}</div>`;
  }

  function chasePicker() {
    const pins = G.listPins(storage());
    const pinHtml = pins.length
      ? `<p class="goals-lead">Pinned chases</p><div class="goals-picks">${pins.map(pin => `<button type="button" class="goals-pick" data-goal-chase-type="${esc(pin.type)}" data-goal-chase-name="${esc(pin.name)}">${esc(pin.name)} <span>${pin.type === "artist" ? "Illustrator" : "Pokémon"}</span></button>`).join("")}</div>`
      : `<p class="fine">No chase is pinned yet. Pick a Pokémon below.</p>`;
    const species = G.listSpecies(cards()).slice(0, 400);
    const options = species.map(name => `<button type="button" class="goals-pick" data-goal-chase-type="pokemon" data-goal-chase-name="${esc(name)}">${esc(name)}</button>`).join("");
    return `${pinHtml}
      <label class="goals-search-label" for="goalsChaseFind">Find a Pokémon</label>
      <input class="goals-search" id="goalsChaseFind" type="search" placeholder="e.g. Pikachu" autocomplete="off">
      <div class="goals-picks" id="goalsChaseList">${options || `<p class="fine">Pokémon names are still loading.</p>`}</div>`;
  }

  function ownedPicker() {
    const presets = G.OWNED_PRESETS.map(n => `<button type="button" class="goals-preset" data-goal-owned="${n}">${n} cards</button>`).join("");
    return `<div class="goals-presets">${presets}</div>
      <label class="goals-search-label" for="goalsOwnedCustom">Custom count</label>
      <div class="goals-custom">
        <input class="goals-search" id="goalsOwnedCustom" type="number" min="1" max="9999" inputmode="numeric" placeholder="e.g. 75">
        <button type="button" class="go" id="goalsOwnedSave">Save</button>
      </div>`;
  }

  function valuePicker() {
    const presets = G.VALUE_PRESETS.map(n => `<button type="button" class="goals-preset" data-goal-value="${n}">${esc(G.compactMoney(n) || ("$" + n))}</button>`).join("");
    return `<div class="goals-presets">${presets}</div>
      <label class="goals-search-label" for="goalsValueCustom">Custom target</label>
      <div class="goals-custom">
        <input class="goals-search" id="goalsValueCustom" type="text" inputmode="decimal" placeholder="e.g. 750">
        <button type="button" class="go" id="goalsValueSave">Save</button>
      </div>`;
  }

  function budgetPicker() {
    const B = window.BinderBudget;
    let has = false;
    try { has = !!(B && B.read && B.read(storage(), new Date())); } catch (e) { has = false; }
    if (!has) {
      return `<p class="goals-lead">Stay on budget uses the monthly number already in BinderHunt. Nothing is invented here.</p>
        <button type="button" class="go" data-goal-budget>Set a monthly budget</button>`;
    }
    return `<p class="goals-lead">This goal counts months you stay on or under the monthly budget so far in 2027.</p>
      <button type="button" class="go" id="goalsBudgetSave">Save this goal</button>`;
  }

  function sheetBody() {
    if (pickerStep === "types") {
      return `<p class="goals-lead">Pick one goal. You can keep up to 3.</p>${typeButtons()}`;
    }
    if (draftType === "set") return setPicker();
    if (draftType === "chase") return chasePicker();
    if (draftType === "owned") return ownedPicker();
    if (draftType === "value") return valuePicker();
    if (draftType === "budget") return budgetPicker();
    return typeButtons();
  }

  function paintSheet() {
    const node = ensureSheet();
    const title = pickerStep === "types" ? (editingId ? "Edit a 2027 goal" : "Set a 2027 goal") : "Choose the details";
    node.innerHTML = `<button class="goals-backdrop" type="button" tabindex="-1" aria-label="Close goal picker"></button>
      <div class="goals-dialog" role="dialog" aria-modal="true" aria-labelledby="goalsSheetTitle">
        <div class="goals-sheet-top">
          <h2 id="goalsSheetTitle">${esc(title)}</h2>
          <button type="button" class="chip" id="goalsSheetClose">Close</button>
        </div>
        <div class="goals-sheet-body">${sheetBody()}</div>
        ${pickerStep !== "types" ? `<button type="button" class="goals-back" id="goalsSheetBack">Back</button>` : ""}
      </div>`;
    node.hidden = false;
    document.documentElement.classList.add("goals-open");
    bindSheet(node);
    if (typeof syncInert === "function") syncInert();
    const focus = node.querySelector("#goalsSheetClose, .goals-type, .goals-search, .go");
    if (focus) focus.focus();
  }

  function saveDraft(draft) {
    const store = storage();
    let result;
    if (editingId) result = G.updateGoal(store, editingId, draft);
    else result = G.addGoal(store, draft);
    if (!result || !result.ok) {
      announce(result && result.reason === "full" ? "You already have 3 goals." : "That goal didn't save.");
      return;
    }
    G.dismissPrompt(store);
    G.rememberDigest(store, ctx());
    promptDismissedVisit = true;
    hidePrompt();
    closeSheet(true);
    refresh();
    announce("Saved " + G.titleOf(result.goal, setNames()) + ".");
    armUndo();
  }

  function bindFilter(inputId, listId) {
    const input = document.getElementById(inputId);
    const list = document.getElementById(listId);
    if (!input || !list) return;
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      list.querySelectorAll(".goals-pick").forEach(btn => {
        const text = (btn.textContent || "").toLowerCase();
        btn.hidden = !!(q && text.indexOf(q) < 0);
      });
    });
  }

  function bindSheet(node) {
    const close = node.querySelector("#goalsSheetClose");
    const backdrop = node.querySelector(".goals-backdrop");
    const back = node.querySelector("#goalsSheetBack");
    if (close) close.onclick = () => closeSheet(true);
    if (backdrop) backdrop.onclick = () => closeSheet(true);
    if (back) back.onclick = () => { pickerStep = "types"; draftType = ""; paintSheet(); };
    node.querySelectorAll("[data-goal-type]").forEach(btn => {
      btn.onclick = () => {
        draftType = btn.getAttribute("data-goal-type") || "";
        pickerStep = "detail";
        paintSheet();
      };
    });
    node.querySelectorAll("[data-goal-set]").forEach(btn => {
      btn.onclick = () => saveDraft({ type: "set", setId: btn.getAttribute("data-goal-set"), setName: btn.getAttribute("data-goal-set-name") });
    });
    node.querySelectorAll("[data-goal-chase-name]").forEach(btn => {
      btn.onclick = () => saveDraft({
        type: "chase",
        chaseType: btn.getAttribute("data-goal-chase-type") || "pokemon",
        name: btn.getAttribute("data-goal-chase-name"),
        key: String(btn.getAttribute("data-goal-chase-name") || "").toLowerCase()
      });
    });
    node.querySelectorAll("[data-goal-owned]").forEach(btn => {
      btn.onclick = () => saveDraft({ type: "owned", target: Number(btn.getAttribute("data-goal-owned")) });
    });
    node.querySelectorAll("[data-goal-value]").forEach(btn => {
      btn.onclick = () => saveDraft({ type: "value", target: Number(btn.getAttribute("data-goal-value")) });
    });
    const ownedSave = node.querySelector("#goalsOwnedSave");
    if (ownedSave) ownedSave.onclick = () => {
      const field = document.getElementById("goalsOwnedCustom");
      const n = Math.floor(Number(field && field.value));
      if (!Number.isFinite(n) || n < 1) { announce("Enter a card count of 1 or more."); return; }
      saveDraft({ type: "owned", target: n });
    };
    const valueSave = node.querySelector("#goalsValueSave");
    if (valueSave) valueSave.onclick = () => {
      const field = document.getElementById("goalsValueCustom");
      const raw = String(field && field.value || "").replace(/[$,\s]/g, "");
      const n = Number(raw);
      if (!G.cents(n)) { announce("Enter a dollar target of at least one cent."); return; }
      saveDraft({ type: "value", target: n });
    };
    const budgetSave = node.querySelector("#goalsBudgetSave");
    if (budgetSave) budgetSave.onclick = () => saveDraft({ type: "budget" });
    node.querySelectorAll("[data-goal-budget]").forEach(btn => {
      btn.onclick = () => {
        closeSheet(false);
        openBudgetLink();
      };
    });
    bindFilter("goalsSetFind", "goalsSetList");
    bindFilter("goalsChaseFind", "goalsChaseList");
  }

  function openBudgetLink() {
    const start = () => {
      if (typeof openPlan === "function") openPlan();
      else if (typeof showTab === "function") showTab("binders");
    };
    if (window.BinderBudgetUI) { start(); return; }
    if (typeof ensureBudget === "function") ensureBudget().then(start).catch(start);
    else start();
  }

  function openPicker(from, editId) {
    opener = from || document.activeElement;
    editingId = editId || "";
    pickerStep = "types";
    draftType = "";
    const ready = window.BinderBudget
      ? Promise.resolve()
      : (typeof ensureBudget === "function" ? ensureBudget().catch(() => {}) : Promise.resolve());
    const chaseReady = window.BinderChase
      ? Promise.resolve()
      : (typeof ensureChase === "function" ? ensureChase().catch(() => {}) : Promise.resolve());
    Promise.all([ready, chaseReady]).then(() => paintSheet()).catch(() => paintSheet());
  }

  function armUndo() {
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      undoTimer = 0;
      refresh();
    }, 8000);
  }

  function bindHost(host) {
    if (!host) return;
    const add = host.querySelector("[data-goal-add]");
    if (add) add.onclick = () => openPicker(add);
    host.querySelectorAll("[data-goal-edit]").forEach(btn => {
      btn.onclick = () => openPicker(btn, btn.getAttribute("data-goal-edit"));
    });
    host.querySelectorAll("[data-goal-remove]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-goal-remove");
        const result = G.removeGoal(storage(), id);
        if (result && result.ok) {
          refresh();
          announce("Goal removed.");
          armUndo();
        }
      };
    });
    const undo = host.querySelector("[data-goal-undo]");
    if (undo) undo.onclick = () => {
      const result = G.undo(storage());
      if (undoTimer) { clearTimeout(undoTimer); undoTimer = 0; }
      refresh();
      if (result && result.ok) announce(result.note || "Goal restored.");
    };
    host.querySelectorAll("[data-goal-card]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-goal-card");
        if (!id || typeof openProfile !== "function") return;
        const rec = cards()[id] || {};
        openProfile({
          id,
          name: rec.name || btn.querySelector("b") && btn.querySelector("b").textContent || "Card",
          setId: (id.lastIndexOf("-") > 0 ? id.slice(0, id.lastIndexOf("-")) : ""),
          number: (id.lastIndexOf("-") > 0 ? id.slice(id.lastIndexOf("-") + 1) : "")
        });
      };
    });
    host.querySelectorAll("[data-goal-budget]").forEach(btn => {
      btn.onclick = () => openBudgetLink();
    });
  }

  function celebrate(models) {
    const store = storage();
    const state = G.read(store);
    models.forEach(model => {
      if (!model.complete) return;
      if (state.celebrated.indexOf(model.id) >= 0) return;
      G.markCelebrated(store, model.id);
      if (lastCelebrate !== model.id) {
        lastCelebrate = model.id;
        announce(model.title + " is complete.");
      }
    });
  }

  function mount(host) {
    hostEl = host || document.getElementById("goalsHost");
    if (!hostEl) return;
    const models = G.evaluateAll(ctx());
    celebrate(models);
    hostEl.innerHTML = cardHtml();
    bindHost(hostEl);
  }

  function refresh() {
    if (hostEl && hostEl.isConnected) mount(hostEl);
    else {
      const host = document.getElementById("goalsHost");
      if (host) mount(host);
    }
    paintPrompt();
  }

  function onKey(event) {
    const node = document.getElementById("goalsSheet");
    if (!node || node.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeSheet(true);
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...node.querySelectorAll("button, input, [href]")].filter(el => !el.hidden && el.tabIndex !== -1 && el.getAttribute("aria-hidden") !== "true");
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function install() {
    noteOnboardVisit();
    promptHost();
    document.addEventListener("keydown", onKey);
    document.addEventListener("bh-onboard-closed", () => {
      onboardThisVisit = true;
      hidePrompt();
    });
    paintPrompt();
  }

  window.BinderGoalsUI = {
    mount,
    refresh,
    paintPrompt,
    hidePrompt,
    openPicker,
    closeSheet,
    install,
    isOpen: () => {
      const node = document.getElementById("goalsSheet");
      return !!(node && !node.hidden);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
