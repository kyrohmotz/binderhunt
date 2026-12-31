/* Most Wanted list and gift-list share sheet.
   Loaded after the Wishlist filter is opened or a wanted share link arrives.
   Prices come from the cached headline already in memory. Share reuses the
   binder-share art packing and image fallback. Copy link and Save PNG only.
   BinderHunt never posts, and this sheet has no X composer. */
(function () {
  let hooks = null;
  let sheet = null;
  let opener = null;
  let current = null;
  let filterMode = "wanted";
  let sortMode = "priority";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function lib() {
    return window.BinderMostWanted;
  }

  function storage() {
    return (hooks && hooks.storage) || window.localStorage;
  }

  function announce(text) {
    if (hooks && typeof hooks.announce === "function") hooks.announce(text);
  }

  function haptic() {
    if (hooks && typeof hooks.haptic === "function") hooks.haptic();
  }

  function wishCards() {
    if (hooks && typeof hooks.wish === "function") return hooks.wish() || [];
    return [];
  }

  function priceOf(card) {
    if (hooks && typeof hooks.priceOf === "function") return hooks.priceOf(card);
    return card && card.price;
  }

  function say(text) {
    const status = document.getElementById("wantedStatus");
    if (status) status.textContent = text;
    announce(text);
  }

  function artUrls(card) {
    if (window.BinderArt && typeof BinderArt.chain === "function") return BinderArt.chain(card).filter(Boolean);
    return [card && (card.thumb || card.img || card.art)].filter(Boolean);
  }

  function bindArt(img, card) {
    if (!img) return;
    img.addEventListener("error", () => {
      if (window.BinderArt && typeof BinderArt.step === "function" && BinderArt.step(img)) return;
      const fallback = document.createElement("span");
      fallback.className = "wanted-fallback";
      fallback.textContent = (card && card.name) || "Card";
      if (img.parentNode) img.replaceWith(fallback);
    });
  }

  function artMarkup(card) {
    const urls = artUrls(card);
    if (!urls.length) return `<span class="wanted-fallback">${esc((card && card.name) || "Card")}</span>`;
    return `<img alt="" width="48" height="66" src="${esc(urls[0])}" data-art="${esc(urls.slice(1).join("|"))}" decoding="async" loading="lazy">`;
  }

  function setBackgroundInert(on) {
    const shell = document.getElementById("shell");
    const profile = document.getElementById("profile");
    if (on) {
      if (shell) shell.inert = true;
      if (profile) profile.inert = true;
      return;
    }
    if (profile) profile.inert = false;
    if (typeof syncInert === "function") syncInert();
    else if (shell) shell.inert = false;
  }

  function focusables(root) {
    return [...root.querySelectorAll("button, a[href], input, select, textarea")].filter(el => {
      if (el.disabled || el.hidden || el.tabIndex < 0) return false;
      const style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  function isShareOpen() {
    return !!(sheet && !sheet.hidden);
  }

  function onShareKey(event) {
    if (!isShareOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeShare();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusables(sheet);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const inside = items.indexOf(document.activeElement) !== -1;
    if (!inside) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    event.stopPropagation();
  }

  function pageBase() {
    try {
      const url = new URL(location.href);
      let path = url.pathname || "/";
      if (/\/index\.html$/i.test(path)) path = path.replace(/index\.html$/i, "");
      if (!path.endsWith("/")) path += "/";
      return url.origin + path;
    } catch (e) {
      return lib().CANONICAL;
    }
  }

  function nameFallback(card) {
    const span = document.createElement("span");
    span.className = "wanted-fallback";
    span.textContent = (card && card.name) || "Card";
    return span;
  }

  function fillPoster(root, payload) {
    const L = lib();
    root.replaceChildren();
    const band = document.createElement("div");
    band.className = "wanted-band";
    const kicker = document.createElement("p");
    kicker.className = "wanted-kicker";
    kicker.textContent = "Gift list";
    const title = document.createElement("p");
    title.className = "wanted-title";
    title.textContent = "Most Wanted";
    const line = document.createElement("p");
    line.className = "wanted-count";
    line.textContent = L.countLine(payload) + " · " + (payload.totalText || L.NO_PRICE);
    band.append(kicker, title, line);
    root.append(band);
    if (!payload.cards.length) {
      const empty = document.createElement("p");
      empty.className = "wanted-empty";
      empty.textContent = "Nothing marked Most Wanted yet.";
      root.append(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "wanted-grid";
      grid.dataset.n = payload.cards.length <= 2 ? String(payload.cards.length) : "3";
      payload.cards.forEach((card, index) => {
        const pocket = document.createElement("figure");
        pocket.className = "wanted-pocket";
        const shot = document.createElement("div");
        shot.className = "wanted-shot";
        if (card.art) {
          const img = document.createElement("img");
          img.alt = [card.name || "Card", card.set, card.number ? "#" + card.number : ""].filter(Boolean).join(", ");
          img.width = 245;
          img.height = 342;
          img.decoding = "async";
          img.draggable = false;
          img.addEventListener("error", () => {
            const art = window.BinderArt;
            const next = art && card.art && img.dataset.step !== "next" ? art.ptcgFromTcgdexUrl(card.art) : "";
            if (next && next !== img.src) {
              img.dataset.step = "next";
              art.noteImageResult(card.art, false);
              img.src = next;
              return;
            }
            if (img.parentNode) img.replaceWith(nameFallback(card));
          });
          const art = window.BinderArt;
          const first = art && art.hostDown("assets.tcgdex.net") ? (art.ptcgFromTcgdexUrl(card.art) || card.art) : card.art;
          img.src = first;
          shot.append(img);
        } else shot.append(nameFallback(card));
        const caption = document.createElement("figcaption");
        caption.innerHTML = `<b>${esc((index + 1) + ". " + (card.name || "Card"))}</b><span>${esc([card.set, card.number ? "#" + card.number : ""].filter(Boolean).join(" · "))}</span><span class="wanted-price">${esc(L.priceLabel(card.price))}</span>`;
        pocket.append(shot, caption);
        grid.append(pocket);
      });
      root.append(grid);
    }
    const foot = document.createElement("p");
    foot.className = "wanted-brand";
    foot.textContent = "BinderHunt";
    root.append(foot);
  }

  function ensureSheet() {
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.id = "wantedSheet";
    sheet.className = "sheet wanted-sheet";
    sheet.hidden = true;
    const backdrop = document.createElement("button");
    backdrop.type = "button";
    backdrop.className = "backdrop";
    backdrop.tabIndex = -1;
    backdrop.setAttribute("aria-label", "Close Most Wanted share");
    backdrop.addEventListener("click", closeShare);
    const panel = document.createElement("div");
    panel.className = "wanted-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "wantedShareTitle");
    panel.setAttribute("aria-describedby", "wantedShareNote");
    panel.innerHTML = `<div class="wanted-top"><h2 id="wantedShareTitle">Share my Most Wanted</h2><button class="chip" type="button" id="wantedClose">Close</button></div>
      <div id="wantedPoster" class="wanted-poster"></div>
      <p id="wantedShareNote" class="fine wanted-note"></p>
      <div class="wanted-actions">
        <button class="chip" type="button" id="wantedCopy">Copy link</button>
        <button class="wanted-save" type="button" id="wantedSave">Save PNG</button>
      </div>
      <label class="wanted-link-label">Share link<input id="wantedLink" class="wanted-link" type="text" readonly></label>
      <p id="wantedStatus" class="wanted-status" role="status" aria-live="polite"></p>`;
    sheet.append(backdrop, panel);
    document.body.append(sheet);
    document.getElementById("wantedClose").onclick = closeShare;
    document.getElementById("wantedCopy").onclick = onCopy;
    document.getElementById("wantedSave").onclick = onSave;
    return sheet;
  }

  function present(payload, opts) {
    const L = lib();
    if (!payload || payload.kind !== "wanted" || typeof document === "undefined") return;
    const received = !!(opts && opts.received);
    ensureSheet();
    const url = L.shareUrl(payload, pageBase());
    current = { payload, received, url };
    opener = opts && opts.returnFocus && opts.returnFocus.focus ? opts.returnFocus : document.activeElement;
    document.getElementById("wantedShareTitle").textContent = received ? "Shared Most Wanted" : "Share my Most Wanted";
    document.getElementById("wantedShareNote").textContent = received
      ? "A read-only gift list. Nothing is added to your wishlist."
      : "Copy the link or save a PNG and send them yourself. BinderHunt never posts for you.";
    document.getElementById("wantedLink").value = url;
    document.getElementById("wantedStatus").textContent = "";
    fillPoster(document.getElementById("wantedPoster"), payload);
    sheet.hidden = false;
    setBackgroundInert(true);
    const panel = sheet.querySelector(".wanted-panel");
    if (panel) panel.scrollTop = 0;
    const close = document.getElementById("wantedClose");
    if (close) close.focus();
    document.addEventListener("keydown", onShareKey, true);
  }

  function stripShareQuery() {
    try {
      const url = new URL(location.href);
      if (url.searchParams.get("share") !== "wanted") return;
      ["share", "n", "pocket"].forEach(key => url.searchParams.delete(key));
      const search = url.searchParams.toString();
      history.replaceState(null, "", url.pathname + (search ? "?" + search : "") + url.hash);
    } catch (e) {}
  }

  function closeShare() {
    if (!sheet || sheet.hidden) return;
    const received = current && current.received;
    sheet.hidden = true;
    setBackgroundInert(false);
    document.removeEventListener("keydown", onShareKey, true);
    if (received) stripShareQuery();
    current = null;
    const back = opener;
    opener = null;
    if (back && typeof back.focus === "function" && document.contains(back)) back.focus();
  }

  async function onCopy() {
    if (!current) return;
    const url = current.url;
    const input = document.getElementById("wantedLink");
    if (input) {
      input.value = url;
      input.focus();
      input.select();
    }
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch (e) {}
    if (!ok) {
      try { ok = document.execCommand("copy"); } catch (e) {}
    }
    say(ok ? "Link copied." : "Link ready. Select it if the clipboard was blocked.");
    const close = document.getElementById("wantedClose");
    if (close) close.focus();
  }

  async function loadCorsImage(url) {
    const share = window.BinderShare;
    const candidates = share && typeof share.artCandidates === "function" ? share.artCandidates(url) : [url].filter(Boolean);
    if (window.BinderArt && BinderArt.ptcgFromTcgdexUrl) {
      const extra = BinderArt.ptcgFromTcgdexUrl(url);
      if (extra && candidates.indexOf(extra) === -1) candidates.push(extra);
    }
    for (let i = 0; i < candidates.length; i++) {
      try {
        const response = await fetch(candidates[i], { mode: "cors", credentials: "omit" });
        if (!response.ok) continue;
        const blob = await response.blob();
        if (!blob.size) continue;
        const bitmap = await createImageBitmap(blob);
        if (bitmap.width > 0 && bitmap.height > 0) return bitmap;
      } catch (e) {}
    }
    return null;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(word => {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    });
    if (line) lines.push(line);
    return lines.slice(0, 2);
  }

  function drawCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const ir = iw / ih;
    const box = w / h;
    let sx = 0, sy = 0, sw = iw, sh = ih;
    if (ir > box) {
      sw = sh * box;
      sx = (iw - sw) / 2;
    } else {
      sh = sw / box;
      sy = (ih - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  async function readyFonts() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.all([
        document.fonts.load("800 64px Sniglet"),
        document.fonts.load("800 28px Nunito"),
        document.fonts.load("italic 700 22px Lato")
      ]);
      await document.fonts.ready;
    } catch (e) {}
  }

  function paintPoster(ctx, payload, images) {
    const L = lib();
    const W = 1200;
    const H = 1600;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#F8F7EF";
    ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = "round";
    ctx.textBaseline = "top";
    roundRect(ctx, 36, 36, W - 72, H - 72, 40);
    ctx.strokeStyle = "#1F1F1E";
    ctx.lineWidth = 8;
    ctx.stroke();

    roundRect(ctx, 72, 72, W - 144, 210, 28);
    ctx.fillStyle = "#F6C9C9";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#1F1F1E";
    ctx.stroke();
    ctx.fillStyle = "#1F1F1E";
    ctx.textAlign = "left";
    ctx.font = "italic 700 22px Lato, Nunito, sans-serif";
    ctx.fillText("GIFT LIST", 104, 96);
    ctx.font = "800 56px Sniglet, Nunito, sans-serif";
    ctx.fillText("Most Wanted", 104, 128);
    ctx.font = "800 28px Nunito, sans-serif";
    ctx.fillText(L.countLine(payload) + " · " + (payload.totalText || L.NO_PRICE), 104, 200);

    const cards = payload.cards || [];
    const gridTop = 310;
    if (!cards.length) {
      ctx.fillStyle = "#404241";
      ctx.font = "700 32px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Nothing marked Most Wanted yet.", W / 2, gridTop + 80);
    } else {
      const cols = cards.length === 1 ? 1 : cards.length === 2 ? 2 : 3;
      const rows = Math.ceil(cards.length / cols);
      const gap = 18;
      const gridW = W - 144;
      const gridH = 1120;
      let cardW = (gridW - gap * (cols - 1)) / cols;
      let cardH = cardW * 88 / 63;
      const caption = 54;
      const maxH = (gridH - gap * (rows - 1)) / rows - caption;
      if (cardH > maxH) {
        cardH = maxH;
        cardW = cardH * 63 / 88;
      }
      const rowW = cols * cardW + (cols - 1) * gap;
      const startX = 72 + (gridW - rowW) / 2;
      cards.forEach((card, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = startX + col * (cardW + gap);
        const y = gridTop + row * (cardH + caption + gap);
        ctx.save();
        roundRect(ctx, x, y, cardW, cardH, 16);
        ctx.clip();
        const img = images[i];
        if (img) drawCover(ctx, img, x, y, cardW, cardH);
        else {
          ctx.fillStyle = "#F1F1E4";
          ctx.fillRect(x, y, cardW, cardH);
          ctx.fillStyle = "#1F1F1E";
          ctx.font = "700 26px Nunito, sans-serif";
          ctx.textAlign = "center";
          wrapText(ctx, card.name || "Card", cardW - 28).forEach((line, li) => {
            ctx.fillText(line, x + cardW / 2, y + cardH / 2 - 16 + li * 30);
          });
        }
        ctx.restore();
        ctx.strokeStyle = "#1F1F1E";
        ctx.lineWidth = 5;
        roundRect(ctx, x, y, cardW, cardH, 16);
        ctx.stroke();
        ctx.fillStyle = "#1F1F1E";
        ctx.textAlign = "left";
        ctx.font = "800 20px Nunito, sans-serif";
        const name = (i + 1) + ". " + (card.name || "Card");
        ctx.fillText(wrapText(ctx, name, cardW)[0] || name, x, y + cardH + 8);
        ctx.font = "700 16px Nunito, sans-serif";
        ctx.fillStyle = "#404241";
        const meta = [card.set, card.number ? "#" + card.number : "", L.priceLabel(card.price)].filter(Boolean).join(" · ");
        ctx.fillText(wrapText(ctx, meta, cardW)[0] || meta, x, y + cardH + 30);
      });
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#1F1F1E";
    ctx.font = "800 40px Sniglet, Nunito, sans-serif";
    ctx.fillText("BinderHunt", W / 2, H - 140);
    ctx.fillStyle = "#404241";
    ctx.font = "700 22px Nunito, sans-serif";
    ctx.fillText("A gift list of the cards they want most.", W / 2, H - 88);
  }

  async function renderPng(payload) {
    await readyFonts();
    const images = await Promise.all((payload.cards || []).map(card => loadCorsImage(card.art)));
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    paintPoster(ctx, payload, images);
    return await new Promise(resolve => {
      if (!canvas.toBlob) { resolve(null); return; }
      canvas.toBlob(blob => resolve(blob), "image/png");
    });
  }

  async function onSave() {
    if (!current) return;
    const btn = document.getElementById("wantedSave");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Saving…";
    }
    try {
      const blob = await renderPng(current.payload);
      if (!blob) throw new Error("empty");
      const a = document.createElement("a");
      const href = URL.createObjectURL(blob);
      a.href = href;
      a.download = "binderhunt-" + lib().fileSlug("most-wanted") + ".png";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 2500);
      say("PNG saved.");
    } catch (e) {
      say("Couldn't make the image.");
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Save PNG";
    }
  }

  function openShare(from) {
    const L = lib();
    const cards = L.cardsInOrder(storage(), wishCards());
    const payload = L.buildShare(cards, priceOf);
    present(payload, { received: false, returnFocus: from || document.activeElement });
  }

  function presentReceived(search) {
    const payload = lib().readQuery(search);
    if (!payload) return false;
    present(payload, { received: true });
    return true;
  }

  function keepFocus(root, selector) {
    const active = document.activeElement;
    const key = active && root.contains(active) ? (active.getAttribute("data-focus") || active.id) : "";
    return () => {
      if (!key) return;
      const next = root.querySelector('[data-focus="' + key + '"]') || document.getElementById(key);
      if (next && typeof next.focus === "function") next.focus();
      else if (selector) {
        const fallback = root.querySelector(selector);
        if (fallback) fallback.focus();
      }
    };
  }

  function rowMarkup(card, opts) {
    const L = lib();
    const on = !!opts.on;
    const rank = opts.rank;
    const price = L.priceLabel(priceOf(card));
    const meta = [card.set, card.number ? "#" + card.number : "", rank ? "#" + rank : ""].filter(Boolean).join(" · ");
    const starLabel = on
      ? "Remove " + (card.name || "this card") + " from Most Wanted"
      : "Mark " + (card.name || "this card") + " as Most Wanted";
    const moves = on && sortMode === "priority"
      ? `<div class="wanted-moves"><button class="wanted-move" type="button" data-focus="up-${esc(card.id)}" data-wanted-up="${esc(card.id)}" aria-label="${esc("Move " + (card.name || "this card") + " up")}" ${opts.first ? "disabled" : ""}>↑</button><button class="wanted-move" type="button" data-focus="down-${esc(card.id)}" data-wanted-down="${esc(card.id)}" aria-label="${esc("Move " + (card.name || "this card") + " down")}" ${opts.last ? "disabled" : ""}>↓</button></div>`
      : `<div class="wanted-moves" hidden></div>`;
    return `<li><div class="wanted-row${on ? " on" : ""}">
      <button class="wanted-star" type="button" data-focus="star-${esc(card.id)}" data-wanted-star="${esc(card.id)}" aria-pressed="${on ? "true" : "false"}" aria-label="${esc(starLabel)}">${on ? "★" : "☆"}</button>
      <button class="wanted-art wanted-open" type="button" data-focus="open-${esc(card.id)}" data-wanted-open="${esc(card.id)}" aria-label="${esc("Open " + (card.name || "card"))}">${artMarkup(card)}</button>
      <div class="wanted-copy"><b>${esc(card.name || "Card")}</b><span class="fine">${esc(meta)}</span></div>
      <div class="wanted-side"><span class="wanted-price">${esc(price)}</span>${on && rank ? `<span class="wanted-rank">Priority ${rank}</span>` : ""}</div>
      ${moves}
    </div></li>`;
  }

  function render(root) {
    const L = lib();
    if (!root || !L) return;
    const restore = keepFocus(root, "#mostWanted");
    const wish = wishCards();
    L.prune(storage(), wish);
    const wanted = L.cardsInOrder(storage(), wish);
    const sum = L.summary(wanted, priceOf);
    const shownWanted = L.sortCards(wanted, sortMode, priceOf);
    const rest = wish.filter(card => card && !L.has(storage(), card.id, wish));
    root.classList.add("reading");
    root.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "wanted-wrap";
    wrap.innerHTML = `<div class="booktools">
        <button class="chip" id="backBinders" type="button">All binders</button>
        <button class="chip" id="backWish" type="button">Wishlist</button>
        <button class="chip" id="watchDrops" type="button" aria-pressed="false">Price drops</button>
        <button class="chip" id="mostWanted" type="button" aria-pressed="true">Most Wanted</button>
        <button class="chip" id="shareWanted" type="button" aria-haspopup="dialog">Share my Most Wanted</button>
      </div>
      <h2 id="wantedTitle">Most Wanted</h2>
      <div class="wanted-summary">
        <p class="wanted-total" id="wantedTotal">${esc(sum.totalText)}</p>
        <p class="fine" id="wantedCount">${esc(sum.countText + (sum.missing && sum.priced ? " · " + sum.missing + " with no price yet" : ""))}</p>
      </div>
      <div class="wanted-sorts" role="group" aria-label="Most Wanted filter and sort">
        <button type="button" id="wantedFilterWanted" data-focus="filter-wanted" aria-pressed="${filterMode === "wanted" ? "true" : "false"}">Most Wanted</button>
        <button type="button" id="wantedFilterAll" data-focus="filter-all" aria-pressed="${filterMode === "all" ? "true" : "false"}">All wishlist</button>
        <button type="button" id="wantedSortPriority" data-focus="sort-priority" aria-pressed="${sortMode === "priority" ? "true" : "false"}">Priority</button>
        <button type="button" id="wantedSortPrice" data-focus="sort-price" aria-pressed="${sortMode === "price" ? "true" : "false"}">Price</button>
      </div>`;
    const list = document.createElement("ul");
    list.className = "wanted-list";
    list.id = "wantedList";
    const rows = [];
    if (filterMode === "wanted") {
      shownWanted.forEach((card, index) => {
        const rank = sortMode === "priority" ? index + 1 : wanted.findIndex(item => item.id === card.id) + 1;
        rows.push(rowMarkup(card, { on: true, rank, first: index === 0, last: index === shownWanted.length - 1 }));
      });
    } else {
      shownWanted.forEach((card, index) => {
        const rank = wanted.findIndex(item => item.id === card.id) + 1;
        rows.push(rowMarkup(card, { on: true, rank, first: index === 0, last: index === shownWanted.length - 1 }));
      });
      rest.forEach(card => rows.push(rowMarkup(card, { on: false })));
    }
    if (!wish.length) {
      wrap.insertAdjacentHTML("beforeend", `<p class="wanted-empty empty-state">Nothing saved yet. Right-swipe a card, then star it here.</p>`);
    } else if (!rows.length) {
      wrap.insertAdjacentHTML("beforeend", `<p class="wanted-empty empty-state">No Most Wanted cards yet. Open All wishlist and tap a star.</p>`);
    } else {
      list.innerHTML = rows.join("");
    }
    wrap.append(list);
    root.append(wrap);
    list.querySelectorAll("img").forEach(img => {
      const id = img.closest("[data-wanted-open]") && img.closest("[data-wanted-open]").getAttribute("data-wanted-open");
      const card = wish.find(item => item && item.id === id);
      bindArt(img, card);
    });
    const backBinders = document.getElementById("backBinders");
    if (backBinders) backBinders.onclick = () => { if (hooks && hooks.backShelf) hooks.backShelf(); };
    const backWish = document.getElementById("backWish");
    if (backWish) backWish.onclick = () => { if (hooks && hooks.backWish) hooks.backWish(); };
    const watchDrops = document.getElementById("watchDrops");
    if (watchDrops) watchDrops.onclick = () => { if (hooks && hooks.openWatch) hooks.openWatch(); };
    const shareBtn = document.getElementById("shareWanted");
    if (shareBtn) shareBtn.onclick = () => openShare(shareBtn);
    document.getElementById("wantedFilterWanted").onclick = () => { filterMode = "wanted"; render(root); };
    document.getElementById("wantedFilterAll").onclick = () => { filterMode = "all"; render(root); };
    document.getElementById("wantedSortPriority").onclick = () => { sortMode = "priority"; render(root); };
    document.getElementById("wantedSortPrice").onclick = () => { sortMode = "price"; render(root); };
    list.querySelectorAll("[data-wanted-star]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-wanted-star");
        const card = wish.find(item => item && item.id === id);
        const result = L.toggle(storage(), id, wish);
        haptic();
        announce((result.on ? "Marked " : "Removed ") + ((card && card.name) || "card") + (result.on ? " as Most Wanted." : " from Most Wanted."));
        render(root);
      };
    });
    list.querySelectorAll("[data-wanted-up]").forEach(btn => {
      btn.onclick = () => {
        L.move(storage(), btn.getAttribute("data-wanted-up"), -1, wish);
        haptic();
        render(root);
      };
    });
    list.querySelectorAll("[data-wanted-down]").forEach(btn => {
      btn.onclick = () => {
        L.move(storage(), btn.getAttribute("data-wanted-down"), 1, wish);
        haptic();
        render(root);
      };
    });
    list.querySelectorAll("[data-wanted-open]").forEach(btn => {
      btn.onclick = () => {
        const card = wish.find(item => item && item.id === btn.getAttribute("data-wanted-open"));
        if (card && hooks && typeof hooks.openCard === "function") hooks.openCard(card);
      };
    });
    restore();
    if (hooks && typeof hooks.paintContext === "function") hooks.paintContext();
  }

  function mount(next) {
    hooks = next || hooks || {};
    return api;
  }

  function toggleCard(card) {
    const L = lib();
    const wish = wishCards();
    if (!card || !card.id) return null;
    if (!wish.some(item => item && item.id === card.id)) {
      announce("Save " + (card.name || "this card") + " to the wishlist first.");
      return null;
    }
    const result = L.toggle(storage(), card.id, wish);
    haptic();
    announce((result.on ? "Marked " : "Removed ") + (card.name || "card") + (result.on ? " as Most Wanted." : " from Most Wanted."));
    return result;
  }

  function isOn(id) {
    return lib().has(storage(), id, wishCards());
  }

  const api = { mount, render, openShare, presentReceived, closeShare, toggleCard, isOn, isShareOpen };
  window.BinderMostWantedUI = api;
})();
