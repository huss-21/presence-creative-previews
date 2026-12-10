/* ═══════════════════════════════════════════════════════════
   SPECTRUM — language layer
   English is the markup as written. On /ar the server sets
   <html lang="ar" dir="rtl"> and injects window.__I18N__ (from
   data/i18n.ar.json); this file swaps the UI strings in. CMS text
   is handled by cms.js, which runs first. Runs before main.js so
   animations split/measure the final text.

   Markup hooks:
     data-i18n="key"        text content
     data-i18n-aria="key"   aria-label
     data-i18n-alt="key"    alt text
     data-i18n-href="key"   link target
     data-i18n-em="key"     re-highlight the listed words (a|b|c) in <em>
     data-lang-switch       the language toggle link
   Scripts read strings through window.__t(key, englishFallback).
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";
  const dict = window.__I18N__;
  const active = !!dict && typeof dict === "object";
  const has = (key) => active && typeof dict[key] === "string" && dict[key] !== "";

  window.__t = (key, fallback) => (has(key) ? dict[key] : fallback);
  if (!active) return;

  const each = (attr, apply) => {
    document.querySelectorAll("[" + attr + "]").forEach((el) => {
      const key = el.getAttribute(attr);
      if (has(key)) apply(el, dict[key]);
    });
  };

  each("data-i18n", (el, v) => { el.textContent = v; });
  each("data-i18n-aria", (el, v) => { el.setAttribute("aria-label", v); });
  each("data-i18n-alt", (el, v) => { el.setAttribute("alt", v); });
  each("data-i18n-href", (el, v) => { if (/^(https?:\/\/|\/(?!\/))/i.test(v)) el.setAttribute("href", v); });

  /* language toggle: on a translated page it points back to English —
     the same page when the server names it (window.__ALT__), else home */
  const english = typeof window.__ALT__ === "string" && /^\/(?!\/)/.test(window.__ALT__) ? window.__ALT__ : "./";
  document.querySelectorAll("[data-lang-switch]").forEach((el) => {
    el.textContent = window.__t("nav.switch", "English");
    el.setAttribute("href", english);
    el.setAttribute("lang", "en");
    el.setAttribute("hreflang", "en");
  });

  /* keep the accent words highlighted after cms.js replaced the text */
  each("data-i18n-em", (el, v) => {
    if (el.querySelector("em")) return;
    const words = v.split("|").map((w) => w.trim()).filter(Boolean)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!words.length) return;
    const parts = el.textContent.split(new RegExp("(" + words.join("|") + ")"));
    if (parts.length < 2) return;
    el.textContent = "";
    parts.forEach((part, i) => {
      if (i % 2) {
        const em = document.createElement("em");
        em.textContent = part;
        el.appendChild(em);
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    });
  });
})();
