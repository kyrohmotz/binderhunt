/* Since you were here card on the Hunt view.
   Loaded after first paint. Classic script (window.BinderWelcomeBackUI).
   Collapsed: one headline plus at most two short lines. The rest opens
   in a sheet so the swipe deck stays on screen. */
(function () {
  const W = window.BinderWelcomeBack;
  if (!W) return;

  let dismissed = false;
  let sheetOpen = false;
  let lastReport = null;
  let sheetOpener = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function storage() {
    try { return window.localStorage; } catch (e) { return null; }
  }

  function onboardBusy() {
    if (typeof firstVisitHunt === "function" && firstVisitHunt()) return true;
    if (typeof bhOnboardPending !== "undefined" && bhOnboardPending) return true;
    const onboard = document.getElementById("onboard");
    return !!(onboard && !onboard.hidden);
  }

  function firstVisit() {
    if (typeof firstVisitHunt === "function" && firstVisitHunt()) return true;
    return !W.readSnapshot(storage());
  }

  function cards() {
    return typeof scrydex !== "undefined" && scrydex && scrydex.cards ? scrydex.cards : {};
  }

  function wishList() {
    if (typeof wish !== "undefined" && Array.isArray(wish)) return wish.map(card => card && card.id).filter(Boolean);
    return [];
  }

  function ownedList() {
    if (typeof ownedIds !== "undefined" && ownedIds && typeof ownedIds.forEach === "function") {
      const out = [];
      ownedIds.forEach(id => out.push(id));
      return out;
    }
    return [];
  }

  function host() {
    let node = document.getElementById("welcomeBack");
    if (node) return node;
    const align = document.querySelector("#viewHunt .hunt-align") || document.getElementById("viewHunt");
    if (!align) return null;
    node = document.createElement("aside");
    node.id = "welcomeBack";
    node.className = "welcome-back";
    node.hidden = true;
    node.setAttribute("aria-live", "polite");
    node.setAttribute("aria-atomic", "true");
    const chipbar = document.getElementById("chipbar");
    if (chipbar && chipbar.parentNode === align) align.insertBefore(node, chipbar);
    else align.insertBefore(node, align.firstChild);
    return node;
  }

  function sheetHost() {
    let node = document.getElementById("welcomeBackSheet");
    if (node) return node;
    node = document.createElement("div");
    node.id = "welcomeBackSheet";
    node.className = "welcome-back-sheet";
    node.hidden = true;
    document.body.appendChild(node);
    return node;
  }

  function hide() {
    closeSheet(false);
    const node = document.getElementById("welcomeBack");
    if (!node) return;
    node.hidden = true;
    node.innerHTML = "";
  }

  function openLine(line) {
    if (!line) return;
    closeSheet(false);
    if (line.href === "card" && line.id && typeof openProfile === "function") {
      const stub = { id: line.id, name: line.name || line.id };
      const cached = typeof cardCache !== "undefined" && cardCache && cardCache.get ? cardCache.get(line.id) : null;
      openProfile(cached || stub);
      if (!cached && typeof hydrate === "function") {
        hydrate(stub).then(full => {
          if (!full || typeof profilePinned === "undefined" || !profilePinned || !profileCard || profileCard.id !== stub.id) return;
          if (typeof renderProfile === "function") renderProfile(full);
        }).catch(() => {});
      }
      return;
    }
    if (line.href === "value" && typeof showTab === "function") { showTab("value"); return; }
    if (line.href === "daily" && typeof showTab === "function") { showTab("daily"); return; }
    if (line.href === "sets" && typeof showTab === "function") { showTab("sets"); return; }
    if (line.href === "look" && typeof openSecondLook === "function") { openSecondLook(); return; }
    if (line.href === "watch") {
      if (typeof showTab === "function") showTab("binders");
      try {
        if (typeof binderView !== "undefined") binderView = { kind: "wish" };
        if (typeof wishWatch !== "undefined") wishWatch = true;
        if (typeof renderBinders === "function") renderBinders();
      } catch (e) {}
      return;
    }
    if (line.href === "binders" && typeof showTab === "function") showTab("binders");
  }

  function lineButton(line, index, short) {
    const label = short ? (W.shortText ? W.shortText(line) : (line.short || line.text)) : line.text;
    const detail = !short && line.detail ? `<span class="welcome-back-detail">${esc(line.detail)}</span>` : "";
    return `<button type="button" class="welcome-back-line${short ? " short" : ""}" data-welcome-line="${index}">${esc(label)}${detail}</button>`;
  }

  function markup(report) {
    const pack = report.compact || (W.compact ? W.compact(report.lines) : { headline: report.lines[0], extras: report.lines.slice(1, 3), rest: report.lines.slice(3), total: report.lines.length, ordered: report.lines });
    const ordered = pack.ordered || report.lines;
    const headline = pack.headline;
    const extras = pack.extras || [];
    const more = ordered.length > 1 + extras.length;
    const headIndex = headline ? ordered.indexOf(headline) : -1;
    const extraText = extras.map(line => W.shortText ? W.shortText(line) : (line.short || line.text)).filter(Boolean).join(" · ");
    return `<div class="welcome-back-card">
      <div class="welcome-back-top">
        <p class="eyebrow" id="welcomeBackTitle">Since you were here</p>
        ${ordered.length > 1 ? `<button type="button" class="welcome-back-more" id="welcomeBackMore" aria-haspopup="dialog" aria-controls="welcomeBackSheet">See all ${ordered.length}</button>` : ""}
        <button type="button" class="welcome-back-dismiss" id="welcomeBackDismiss" aria-label="Dismiss welcome back digest">Dismiss</button>
      </div>
      ${headline ? `<div class="welcome-back-head">${lineButton(headline, headIndex, true)}</div>` : ""}
      ${extraText ? `<p class="welcome-back-extra">${esc(extraText)}</p>` : ""}
    </div>`;
  }

  function sheetMarkup(report) {
    const pack = report.compact || (W.compact ? W.compact(report.lines) : { ordered: report.lines });
    const ordered = pack.ordered || report.lines;
    return `<button class="welcome-back-backdrop" type="button" tabindex="-1" aria-label="Close welcome back list"></button>
      <div class="welcome-back-dialog" role="dialog" aria-modal="true" aria-labelledby="welcomeBackSheetTitle">
        <div class="welcome-back-top">
          <h2 class="welcome-back-sheet-title" id="welcomeBackSheetTitle">Since you were here</h2>
          <button type="button" class="welcome-back-dismiss" id="welcomeBackSheetClose">Close</button>
        </div>
        <ul class="welcome-back-sheet-list">${ordered.map((line, index) => `<li>${lineButton(line, index, false)}</li>`).join("")}</ul>
      </div>`;
  }

  function bindLines(root, report) {
    if (!root) return;
    root.querySelectorAll("[data-welcome-line]").forEach(btn => {
      btn.onclick = () => {
        const pack = report.compact || (W.compact ? W.compact(report.lines) : { ordered: report.lines });
        const ordered = pack.ordered || report.lines;
        openLine(ordered[Number(btn.getAttribute("data-welcome-line"))]);
      };
    });
  }

  function focusables(root) {
    return [...root.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
      .filter(node => !node.disabled && node.offsetParent !== null);
  }

  function closeSheet(restore) {
    const sheet = document.getElementById("welcomeBackSheet");
    if (sheet) {
      sheet.hidden = true;
      sheet.innerHTML = "";
    }
    sheetOpen = false;
    const back = sheetOpener;
    sheetOpener = null;
    if (restore !== false && back && back.isConnected && typeof back.focus === "function") back.focus();
  }

  function openSheet(report) {
    const sheet = sheetHost();
    sheetOpener = document.activeElement;
    sheet.hidden = false;
    sheet.innerHTML = sheetMarkup(report);
    sheetOpen = true;
    const close = document.getElementById("welcomeBackSheetClose");
    const backdrop = sheet.querySelector(".welcome-back-backdrop");
    if (close) close.onclick = () => closeSheet(true);
    if (backdrop) backdrop.onclick = () => closeSheet(true);
    bindLines(sheet, report);
    if (close) close.focus();
  }

  function bind(report) {
    const node = host();
    if (!node) return;
    const dismiss = document.getElementById("welcomeBackDismiss");
    if (dismiss) dismiss.onclick = () => {
      dismissed = true;
      hide();
      if (typeof announce === "function") announce("Welcome back digest dismissed.");
      const deck = document.getElementById("deck");
      if (deck && typeof deck.focus === "function") deck.focus();
    };
    const more = document.getElementById("welcomeBackMore");
    if (more) more.onclick = () => openSheet(report);
    bindLines(node, report);
  }

  function paint(report) {
    const node = host();
    if (!node) return;
    if (!report || !report.show || dismissed) {
      hide();
      return;
    }
    if (!(report.lines && report.lines.length)) {
      hide();
      return;
    }
    const blob = JSON.stringify(report);
    if (/NaN|undefined/.test(blob) || /\$0(?:\.00)?/.test(blob)) {
      hide();
      return;
    }
    lastReport = report;
    node.hidden = false;
    node.innerHTML = markup(report);
    bind(report);
  }

  function readyForPrices() {
    return typeof scrydex !== "undefined" && scrydex && scrydex.ready;
  }

  function run() {
    if (dismissed) return;
    if (onboardBusy() && firstVisit()) {
      hide();
      return;
    }
    if (!readyForPrices()) return;
    const report = W.plan({
      storage: storage(),
      now: Date.now(),
      cards: cards(),
      wishIds: wishList(),
      ownedIds: ownedList(),
      firstVisit: firstVisit(),
      onboardBusy: onboardBusy()
    });
    if (report && report.reason === "onboard") {
      hide();
      return;
    }
    paint(report);
  }

  function onKey(event) {
    if (!sheetOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeSheet(true);
      return;
    }
    if (event.key !== "Tab") return;
    const sheet = document.getElementById("welcomeBackSheet");
    if (!sheet || sheet.hidden) return;
    const items = focusables(sheet);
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
    host();
    document.addEventListener("bh-onboard-closed", () => { run(); });
    document.addEventListener("keydown", onKey);
    run();
  }

  window.BinderWelcomeBackUI = { install, run, hide, paint, closeSheet };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
