/* ═══════════════════════════════════════════════════════════
   VOG — CMS hydration
   Applies window.__CMS__ (injected by server.js) to elements
   tagged with data-cms* attributes. Runs before main.js so
   animations split/measure the final text. Without the server
   (static hosting), the baked-in HTML remains as fallback.
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";
  const data = window.__CMS__;
  if (!data || typeof data !== "object") return;

  const get = (key) => (typeof data[key] === "string" ? data[key] : null);
  const norm = (s) => s.replace(/\s+/g, " ").trim();

  /* Only touch the DOM when the stored value differs from the baked-in
     text, so default inline markup (e.g. styled <em>) survives untouched. */
  document.querySelectorAll("[data-cms]").forEach((el) => {
    const v = get(el.getAttribute("data-cms"));
    if (v !== null && norm(el.textContent) !== norm(v)) el.textContent = v;
  });

  document.querySelectorAll("[data-cms-src]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-src"));
    if (v !== null && /^(https?:\/\/|\/uploads\/|(?:\.\.\/)*uploads\/|assets\/)/i.test(v)) el.src = v;
  });

  document.querySelectorAll("[data-cms-href]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-href"));
    if (v !== null && /^(https?:\/\/|\/uploads\/|(?:\.\.\/)*uploads\/|#|mailto:)/i.test(v)) el.href = v;
  });

  /* something that only belongs on the page once its field is filled in
     (the Instagram link): hidden while the field is empty */
  document.querySelectorAll("[data-cms-show]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-show"));
    if (v !== null) el.hidden = v.trim() === "";
  });

  /* "Book now" buttons: the booking link set in the admin, opened in a new tab.
     While that field is empty they keep the address in the markup (the Contact page). */
  const booking = get("bk.url");
  if (booking && /^https?:\/\//i.test(booking)) {
    document.querySelectorAll("[data-book]").forEach((el) => {
      el.href = booking;
      el.target = "_blank";
      el.rel = "noopener";
    });
  }

  document.querySelectorAll("[data-cms-tel]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-tel"));
    if (v !== null) {
      el.textContent = v;
      el.href = "tel:" + v.replace(/[^+\d]/g, "");
      el.hidden = v.trim() === ""; /* a location without a number yet shows no phone link */
    }
  });

  /* an email address as a mail link (the footer's Join us link): hidden while the field is empty */
  document.querySelectorAll("[data-cms-mailto]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-mailto"));
    if (v === null) return;
    const address = v.trim();
    const ok = /^[^\s@<>"',;:]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address);
    if (ok) el.setAttribute("href", "mailto:" + address);
    el.hidden = !ok;
  });

  /* comma-separated list → the words a [data-flip] element cycles through */
  document.querySelectorAll("[data-cms-list]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-list"));
    if (v === null) return;
    const items = v.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    el.textContent = "";
    const all = document.createElement("span");
    all.className = "u-sr-only";
    all.textContent = items.join(v.includes("،") ? "، " : ", ");
    el.appendChild(all);
    items.forEach((item, i) => {
      const word = document.createElement("span");
      word.className = "flip__word" + (i === 0 ? " is-active" : "");
      word.setAttribute("aria-hidden", "true");
      word.textContent = item;
      el.appendChild(word);
    });
  });

  /* an optional photo: the image stays hidden, and its placeholder visible, until one is uploaded */
  document.querySelectorAll("[data-cms-photo]").forEach((el) => {
    const v = get(el.getAttribute("data-cms-photo"));
    if (v && /^(https?:\/\/|\/uploads\/|(?:\.\.\/)*uploads\/|assets\/)/i.test(v)) {
      el.src = v;
      el.hidden = false;
    }
  });

  /* a team tile without a photo shows an initial: the first letter of the name
     listed beside it, in whichever script that name is written */
  document.querySelectorAll(".member[data-member]").forEach((tile) => {
    const name = document.querySelector('.who[data-member="' + tile.dataset.member + '"] .who__name');
    const initial = tile.querySelector(".member__initial");
    const first = name ? Array.from(name.textContent.trim())[0] : null;
    if (initial && first) initial.textContent = first.toUpperCase();
  });
})();
