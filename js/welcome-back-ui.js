/* Since you were here card on the Hunt view.
   Loaded after first paint. Classic script (window.BinderWelcomeBackUI). */
(function () {
  const W = window.BinderWelcomeBack;
  if (!W) return;

  let painted = false;
  let dismissed = false;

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

  function hide() {
    const node = document.getElementById("welcomeBack");
    if (!node) return;
    node.hidden = true;
    node.innerHTML = "";
  }

  function openLine(line) {
    if (!line) return;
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

  function markup(report) {
    const quiet = report.reason === "quiet";
    const title = quiet ? "Since you were here" : "Since you were here";
    const lines = quiet
      ? `<p class="welcome-back-quiet">${esc(report.quiet)}</p>`
      : `<ul class="welcome-back-list">${report.lines.map((line, index) => {
          const detail = line.detail ? `<span class="welcome-back-detail">${esc(line.detail)}</span>` : "";
          return `<li><button type="button" class="welcome-back-line" data-welcome-line="${index}">${esc(line.text)}${detail}</button></li>`;
        }).join("")}</ul>`;
    return `<div class="welcome-back-card${quiet ? " quiet" : ""}">
      <div class="welcome-back-top">
        <p class="eyebrow" id="welcomeBackTitle">${esc(title)}</p>
        <button type="button" class="welcome-back-dismiss" id="welcomeBackDismiss" aria-label="Dismiss welcome back digest">Dismiss</button>
      </div>
      ${lines}
    </div>`;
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
    node.querySelectorAll("[data-welcome-line]").forEach(btn => {
      btn.onclick = () => {
        const index = Number(btn.getAttribute("data-welcome-line"));
        openLine(report.lines[index]);
      };
    });
  }

  function paint(report) {
    const node = host();
    if (!node) return;
    if (!report || !report.show || dismissed) {
      hide();
      return;
    }
    if (report.reason === "quiet" && !report.quiet) {
      hide();
      return;
    }
    if (report.reason !== "quiet" && !(report.lines && report.lines.length)) {
      hide();
      return;
    }
    const blob = JSON.stringify(report);
    if (/NaN|undefined/.test(blob) || /\$0(?:\.00)?/.test(blob)) {
      hide();
      return;
    }
    node.hidden = false;
    node.innerHTML = markup(report);
    bind(report);
    painted = true;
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

  function install() {
    host();
    document.addEventListener("bh-onboard-closed", () => { run(); });
    run();
  }

  window.BinderWelcomeBackUI = { install, run, hide, paint };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
