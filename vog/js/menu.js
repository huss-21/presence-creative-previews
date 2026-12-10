/* ═══════════════════════════════════════════════════════════
   VOG — service menu
   Draws the home page's menu section from window.__MENU__ (the
   treatments saved in the admin, injected by server.js): a row
   of services, and the treatments of the chosen one. The rows
   are the same ones pages.js prints on each service's own page.
   Runs after i18n.js (labels) and before main.js, so the section
   has its real height when the scroll animations measure the page.
   Motion is CSS (css/style.css: .treat, .smenu__pill).
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";

  const t = typeof window.__t === "function" ? window.__t : (key, fallback) => fallback;
  const arabic = document.documentElement.lang === "ar";

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  /* ── every list of treatments on the page (this section's, or the one a service
        page prints) holds its rows back until it has scrolled into view ── */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-live");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    document.querySelectorAll(".smenu__list").forEach((list) => {
      list.classList.add("is-armed");
      io.observe(list);
    });
  }

  const root = document.querySelector("[data-menu]");
  if (!root) return;
  const tabs = root.querySelector(".smenu__tabs");
  const list = root.querySelector(".smenu__list");
  if (!tabs || !list) return;

  /* the six services, in the order of the cards above; a treatment's "cat" is one of these */
  const SERVICES = ["hair-styling", "hair-colour", "hair-care", "nails", "makeup", "bridal"];
  const NAMES = ["Hair Styling", "Hair Colour", "Hair Care", "Nails", "Makeup & Lashes", "Bridal"];
  const cms = window.__CMS__ && typeof window.__CMS__ === "object" ? window.__CMS__ : {};
  const label = (slug) => {
    const i = SERVICES.indexOf(slug);
    const named = cms["sv.t" + (i + 1)];       // the service's title, as edited in the admin
    return (typeof named === "string" && named.trim()) || NAMES[i];
  };

  const data = window.__MENU__;
  const items = (data && Array.isArray(data.items) ? data.items : [])
    .filter((item) => item && typeof item.name === "string" && SERVICES.includes(item.cat));
  const of = (slug) => items.filter((item) => item.cat === slug);
  const cats = SERVICES.filter((slug) => of(slug).length);

  /* nothing saved yet: say so, and leave the row of services out */
  if (!cats.length) {
    tabs.hidden = true;
    list.classList.add("is-live");
    list.append(el("p", "smenu__empty", t("mn.soon", "Our service menu will be posted here soon.")));
    return;
  }

  /* "5 treatments": Arabic counts two, a few and many differently */
  const count = (n) => {
    if (n === 1) return t("mn.one", "1 treatment");
    const key = !arabic ? "mn.many" : n === 2 ? "mn.two" : n <= 10 ? "mn.many" : "mn.lots";
    return t(key, "{n} treatments").replace("{n}", n);
  };

  const state = { cat: cats[0] };

  /* ── the sliding pill ── */
  const placePill = () => {
    const pill = tabs.querySelector(".smenu__pill");
    const active = tabs.querySelector(".smenu__tab.is-active");
    if (!pill || !active) return;
    pill.style.setProperty("--x", active.offsetLeft + "px");
    pill.style.setProperty("--w", active.offsetWidth + "px");
    /* from the second placement on, the pill slides */
    requestAnimationFrame(() => tabs.classList.add("is-ready"));
  };

  const drawTabs = () => {
    tabs.textContent = "";
    tabs.append(el("span", "smenu__pill"));
    cats.forEach((slug) => {
      const btn = el("button", "smenu__tab");
      btn.type = "button";
      btn.append(el("span", "", label(slug)), el("span", "smenu__count", count(of(slug).length)));
      const active = slug === state.cat;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      btn.addEventListener("click", () => {
        if (slug === state.cat) return;
        state.cat = slug;
        tabs.querySelectorAll(".smenu__tab").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        placePill();
        /* a row too long for the screen swipes: bring the chosen service into view */
        if (tabs.scrollWidth > tabs.clientWidth) {
          const left = btn.offsetLeft - (tabs.clientWidth - btn.offsetWidth) / 2;
          if (tabs.scrollTo) tabs.scrollTo({ left, behavior: "smooth" });
          else tabs.scrollLeft = left;
        }
        drawList(true);
      });
      tabs.append(btn);
    });
  };

  /* ── the list ── */
  const row = (item, i) => {
    const node = el("article", "treat");
    node.style.setProperty("--i", i);

    const num = el("span", "treat__num", String(i + 1).padStart(2, "0"));
    num.setAttribute("aria-hidden", "true");

    const body = el("div", "treat__body");
    body.append(el("h3", "treat__name", (arabic && item.nameAr) || item.name));
    const note = (arabic && item.noteAr) || item.note;
    if (note) body.append(el("p", "treat__note", note));
    node.append(num, body);

    /* a price shows only once one has been entered; "from" marks a starting price */
    let price = "";
    if (Number.isInteger(item.price)) {
      price = t("mn.price", "SAR {n}").replace("{n}", item.price);
      if (item.from) price = t("mn.from", "from {price}").replace("{price}", price);
    }
    const mins = Number.isInteger(item.mins) ? t("mn.min", "{n} min").replace("{n}", item.mins) : "";
    if (price || mins) {
      const side = el("div", "treat__side");
      if (price) side.append(el("span", "treat__price", price));
      if (mins) side.append(el("span", "treat__len", mins));
      node.append(side);
    }
    return node;
  };

  const fill = () => {
    list.textContent = "";
    const rows = of(state.cat);
    if (!rows.length) {
      list.append(el("p", "smenu__empty", t("mn.none", "Nothing listed here yet.")));
      return;
    }
    rows.forEach((item, i) => list.append(row(item, i)));
  };

  let swap = 0;
  const drawList = (animate) => {
    clearTimeout(swap);
    if (!animate) { fill(); return; }
    /* the old rows fade out, then the new ones arrive one after another */
    list.classList.add("is-swapping");
    swap = setTimeout(() => { fill(); list.classList.remove("is-swapping"); }, 180);
  };

  drawTabs();
  drawList(false);
  placePill();

  /* the pill is placed in pixels, so it follows anything that moves the tabs */
  window.addEventListener("resize", placePill);
  if ("ResizeObserver" in window) new ResizeObserver(placePill).observe(tabs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);
})();
