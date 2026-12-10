/* ═══════════════════════════════════════════════════════════
   SPECTRUM — motion choreography
   GSAP + ScrollTrigger + Lenis
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof gsap !== "undefined";

  /* language: js/i18n.js provides __t(); English strings are the fallbacks */
  const t = typeof window.__t === "function" ? window.__t : (key, fallback) => fallback;
  const isRTL = document.documentElement.dir === "rtl";

  /* Programmatic scrolling must be instant. ScrollTrigger measures every section by
     jumping to the top of the page and back; if the browser animates that jump
     (CSS scroll-behavior: smooth) it measures from wherever the page happens to be,
     and the pinned coaches row then engages thousands of pixels early, on top of the
     sections above it. Lenis supplies the smooth scrolling, so the native kind stays
     off: set here in case a stylesheet ever turns it back on, and re-asserted before
     every re-measure. Reading the computed value makes the browser apply it at once. */
  const root = document.documentElement;
  const instantScroll = () => {
    root.style.scrollBehavior = "auto";
    void getComputedStyle(root).scrollBehavior;
  };
  instantScroll();

  if (hasGSAP && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.addEventListener("refreshInit", instantScroll);
  }

  /* ── Phones ──
     Apps' built-in browsers (Instagram, TikTok, Snapchat, Facebook…): some of them
     do nothing at all when a link asks for a new tab, which would leave the
     WhatsApp, map and Instagram links dead there. Inside one, every link opens in
     place instead, and the app's Back button returns to the site. */
  const ua = navigator.userAgent || "";
  const inAppBrowser =
    /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Messenger|Snapchat|musical_ly|Bytedance|TikTok|Twitter|LinkedInApp|Pinterest|Line\/|MicroMessenger|GSA\/|; wv\)/i.test(ua) ||
    (/iP(hone|ad|od)/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua)); /* any other app's iPhone browser */
  if (inAppBrowser) {
    document.addEventListener("click", (e) => {
      const link = e.target.closest ? e.target.closest('a[target="_blank"]') : null;
      if (link) link.removeAttribute("target");
    }, true);
  }
  /* iPhones show a button's pressed (:active) look only on a page that listens for touches */
  document.addEventListener("touchstart", () => {}, { passive: true });

  /* ── Lenis smooth scroll ── */
  let lenis = null;
  if (!prefersReduced && typeof Lenis !== "undefined" && hasGSAP && typeof ScrollTrigger !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ── Helper: split text into chars, grouped by word so lines
        only break at word boundaries. Joined scripts (Arabic) can't be
        split per letter without breaking the letterforms, so those
        words animate whole. ── */
  const JOINED_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿ]/;
  function splitChars(el) {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    const frag = document.createDocumentFragment();
    const chars = [];
    const words = text.split(" ");
    words.forEach((word, i) => {
      const w = document.createElement("span");
      w.className = "word";
      w.setAttribute("aria-hidden", "true");
      for (const ch of (JOINED_SCRIPT.test(word) ? [word] : word)) {
        const span = document.createElement("span");
        span.className = "char";
        span.textContent = ch;
        w.appendChild(span);
        chars.push(span);
      }
      frag.appendChild(w);
      if (i < words.length - 1) frag.appendChild(document.createTextNode(" "));
    });
    el.appendChild(frag);
    return chars;
  }


  /* ══════════ PRELOADER → HERO INTRO ══════════ */
  const preloader = document.getElementById("preloader");

  let introStarted = false;
  function heroIntro() {
    if (!hasGSAP || introStarted) return;
    introStarted = true;
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

    document.querySelectorAll("[data-split]").forEach((el) => {
      /* Gradient text can't be char-split: background-clip:text breaks when
         descendants are transformed. Mask-reveal the whole line instead. */
      if (el.classList.contains("u-gradient")) {
        tl.from(el, {
          yPercent: 115,
          opacity: 0,
          duration: 1.15,
          display: "inline-block",
        }, 0.25);
        return;
      }
      const chars = splitChars(el);
      tl.from(chars, {
        yPercent: 110,
        rotateX: -50,
        opacity: 0,
        duration: 1.1,
        /* whole-word units (Arabic) need a wider stagger to read as a cascade */
        stagger: JOINED_SCRIPT.test(el.getAttribute("aria-label")) ? 0.12 : 0.028,
      }, 0.1);
    });

    /* inner pages have no headline split or preloader to wait for, so they start sooner */
    const home = !!document.getElementById("hero");
    if (document.querySelector("[data-hero-fade]")) {
      tl.from("[data-hero-fade]", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
      }, home ? 0.65 : 0.1);
    }

    if (document.querySelector(".hero-dot")) {
      tl.from(".hero-dot", {
        scale: 0,
        opacity: 0,
        duration: 0.8,
        stagger: 0.07,
        ease: "back.out(2.2)",
      }, 0.8);
    }
  }

  /* The Spectrum mark assembles as soon as this script runs; the exit starts
     once BOTH the intro has finished and the page has loaded. If the page is
     still loading after the intro, the dots breathe until it is.
       0.00  dots bloom top→bottom (amber, orange-red, crimson)   back.out
       0.20  swoosh line drawn top→bottom through the S            power2.inOut
       0.40  S written along its stroke, upper bowl then lower     power2.inOut
       0.80  "pectrum" rises letter by letter as the S lands       power3.out
       1.51  intro done → exit: mark lifts away, cream curtain rises,
             overlay fades; heroIntro() overlaps the end (~1.05s)           */
  const FORCE_EXIT_MS = 5000; /* stop waiting for slow assets; the page is usable */
  const EXIT_GUARD_MS = 2000; /* the exit takes ~1.05s; hard-remove if frames stall */
  let pageLoaded = document.readyState === "complete";
  let introDone = false;
  let exiting = false;
  let introTl = null;
  let holdTl = null;
  let forceTimer = 0;
  let exitGuard = 0;

  /* Safety net: whatever happens to the animation loop, content is never trapped. */
  function hardRemovePreloader() {
    clearTimeout(forceTimer);
    clearTimeout(exitGuard);
    const p = document.getElementById("preloader");
    if (p) p.remove();
    heroIntro();
  }

  function playPreloaderIntro() {
    const dots = preloader.querySelectorAll(".preloader__dot");
    const letters = preloader.querySelectorAll(".preloader__letter");
    const swooshPen = preloader.querySelector(".preloader__pen--swoosh");
    const sPen = preloader.querySelector(".preloader__pen--s");

    /* one dash exactly as long as the pen, pushed fully off the path */
    [swooshPen, sPen].forEach((pen) => {
      const len = Math.ceil(pen.getTotalLength()) + 2;
      gsap.set(pen, { strokeDasharray: `${len} ${len + 10}`, strokeDashoffset: len });
    });

    introTl = gsap.timeline({ onComplete: onPreloaderIntroDone });
    introTl
      .fromTo(dots,
        { opacity: 0, scale: 0, transformOrigin: "50% 50%" },
        { opacity: 1, scale: 1, duration: 0.55, stagger: 0.1, ease: "back.out(1.6)" }, 0)
      .to(swooshPen, { strokeDashoffset: 0, duration: 1.0, ease: "power2.inOut" }, 0.2)
      .to(sPen, { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut" }, 0.4)
      .fromTo(letters,
        { opacity: 0, y: 36 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.035, ease: "power3.out" }, 0.8);
  }

  function onPreloaderIntroDone() {
    introDone = true;
    /* the pens have covered everything: drop the masks so the mark is exactly the logo */
    preloader.querySelectorAll("[mask]").forEach((g) => g.removeAttribute("mask"));
    if (exiting) return;
    if (pageLoaded) { exitPreloader(); return; }
    /* still loading: a slow wave down the dots, quiet but alive */
    holdTl = gsap.timeline({ repeat: -1, repeatDelay: 0.35 });
    holdTl.to(preloader.querySelectorAll(".preloader__dot"), {
      scale: 1.12, duration: 0.75, stagger: 0.18, yoyo: true, repeat: 1, ease: "sine.inOut",
    });
  }

  function exitPreloader() {
    if (exiting) return;
    exiting = true;
    clearTimeout(forceTimer);
    if (!document.getElementById("preloader")) { heroIntro(); return; }
    if (!hasGSAP || prefersReduced) { hardRemovePreloader(); return; }

    exitGuard = setTimeout(hardRemovePreloader, EXIT_GUARD_MS);
    if (holdTl) holdTl.kill();
    /* only when forced before the intro could finish (stalled frames) */
    if (introTl && introTl.progress() < 1) introTl.progress(1);

    const tl = gsap.timeline({
      onComplete: () => { clearTimeout(exitGuard); preloader.remove(); },
    });
    tl.to(".preloader__dot", { scale: 1, duration: 0.3, ease: "sine.out" }, 0);
    tl.to(".preloader__logo", { y: -16, opacity: 0, duration: 0.45, ease: "power2.in" }, 0);
    tl.to(".preloader__curtain", { scaleY: 1, duration: 0.7, ease: "expo.inOut" }, 0.15);
    tl.to(preloader, { opacity: 0, duration: 0.3 }, 0.75);
    tl.add(heroIntro, 0.55);
  }

  function onPageLoad() {
    pageLoaded = true;
    /* with the animated intro running, its onComplete decides when to leave */
    if (introDone || !introTl) exitPreloader();
  }

  if (preloader) {
    if (hasGSAP && !prefersReduced) {
      playPreloaderIntro();
    } else {
      preloader.classList.add("is-static");
    }
    forceTimer = setTimeout(exitPreloader, FORCE_EXIT_MS);
  }

  if (pageLoaded) {
    onPageLoad();
  } else {
    window.addEventListener("load", onPageLoad);
  }

  /* ══════════ CUSTOM CURSOR ══════════ */
  const cursor = document.getElementById("cursor");
  const ring = document.getElementById("cursorRing");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (finePointer && cursor && ring && hasGSAP && !prefersReduced) {
    const setX = gsap.quickTo(cursor, "x", { duration: 0.08, ease: "power2.out" });
    const setY = gsap.quickTo(cursor, "y", { duration: 0.08, ease: "power2.out" });
    const setRX = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power2.out" });
    const setRY = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power2.out" });

    let cursorShown = false;
    window.addEventListener("pointermove", (e) => {
      if (!cursorShown) {
        cursorShown = true;
        gsap.set([cursor, ring], { x: e.clientX, y: e.clientY });
        cursor.classList.add("is-active");
        ring.classList.add("is-active");
      }
      setX(e.clientX); setY(e.clientY);
      setRX(e.clientX); setRY(e.clientY);
    }, { passive: true });

    document.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("pointerenter", () => ring.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => ring.classList.remove("is-hover"));
    });
  }

  /* ══════════ MAGNETIC BUTTONS ══════════ */
  if (finePointer && hasGSAP && !prefersReduced) {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* ══════════ GLASS CARDS — the light under the pane follows the pointer ══════════ */
  if (finePointer) {
    document.querySelectorAll(".pillar").forEach((card) => {
      const glow = card.querySelector(".pillar__glow");
      if (!glow) return;
      let frame = 0, px = 0, py = 0;
      const place = () => {
        frame = 0;
        const r = card.getBoundingClientRect();
        glow.style.setProperty("--gx", (px - r.left).toFixed(1) + "px");
        glow.style.setProperty("--gy", (py - r.top).toFixed(1) + "px");
      };
      const follow = (e) => {
        px = e.clientX; py = e.clientY;
        if (!frame) frame = requestAnimationFrame(place);
      };
      card.addEventListener("pointerenter", follow, { passive: true });
      card.addEventListener("pointermove", follow, { passive: true });
    });
  }

  /* ══════════ LEAD COACH CARD — opens on hover or click ══════════
     Hovering opens it and leaving closes it; a click (or tap, or the + button
     from the keyboard) holds it open until the next click. Its panel slides out
     sideways, which makes the row longer, so the pinned row is told to re-fit
     itself as the card's width changes (coachRow.sync, set by the coaches code). */
  const coachRow = { sync: () => {} };
  (function () {
    const card = document.getElementById("coachLead");
    if (!card) return;
    const toggle = card.querySelector(".coach__toggle");
    const count = card.querySelector("[data-lead-count]");
    const years = count ? parseInt(count.textContent, 10) : NaN;
    let held = false;      /* opened by a click: stays open when the pointer leaves */
    let intent = 0;

    /* the row follows the card's width frame by frame, whatever changes it, and
       once more when the slide has finished */
    if ("ResizeObserver" in window) new ResizeObserver(() => coachRow.sync()).observe(card);
    card.addEventListener("transitionend", (e) => { if (e.propertyName === "width") coachRow.sync(); });

    const countUp = () => {
      if (!count || !(years > 0) || !hasGSAP || prefersReduced) return;
      const n = { v: 0 };
      gsap.killTweensOf(count);
      count.textContent = "0";
      gsap.to(n, {
        v: years, duration: 1.4, delay: 0.45, ease: "power2.out",
        onUpdate: () => { count.textContent = Math.round(n.v); },
      });
    };

    const setOpen = (open) => {
      if (card.classList.contains("is-open") === open) return;
      card.classList.toggle("is-open", open);
      if (toggle) toggle.setAttribute("aria-expanded", String(open));
      if (open) countUp();
    };

    if (finePointer) {
      /* a short wait, so the pointer merely crossing the card does not open it */
      card.addEventListener("pointerenter", () => {
        clearTimeout(intent);
        intent = setTimeout(() => setOpen(true), 110);
      });
      card.addEventListener("pointerleave", () => {
        clearTimeout(intent);
        if (!held) setOpen(false);
      });
    }
    card.addEventListener("click", (e) => {
      if (e.target.closest("a")) return; /* the link in the panel is a link, not a toggle */
      clearTimeout(intent);
      held = !held;
      setOpen(held);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !card.classList.contains("is-open")) return;
      held = false;
      setOpen(false);
      if (toggle) toggle.focus();
    });
  })();

  /* ══════════ NAV behavior ══════════ */
  const nav = document.getElementById("nav");
  const burger = document.getElementById("burger");
  const mmenu = document.getElementById("mobileMenu");
  const menuOpen = () => !!mmenu && mmenu.classList.contains("is-open");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    /* the bar slides away on the way down — never while the menu, and its close button, is open */
    if (y > 300 && y > lastY + 6 && !menuOpen()) nav.classList.add("is-hidden");
    else if (y < lastY - 6 || y < 300) nav.classList.remove("is-hidden");
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Lenis holds the page still while the menu or the branch chooser is open, and
     every swipe with it. One taller than the screen (a phone on its side) gets
     its own scrolling back; one that fits keeps the page behind it still. */
  const fitScroll = (el) => el.toggleAttribute("data-lenis-prevent", el.scrollHeight > el.clientHeight + 1);

  /* Mobile menu */
  if (burger && mmenu) {
    const setMenu = (open) => {
      burger.classList.toggle("is-open", open);
      mmenu.classList.toggle("is-open", open);
      nav.classList.toggle("is-menu", open); /* the bar turns light-on-dark over the menu (css) */
      burger.setAttribute("aria-expanded", String(open));
      mmenu.setAttribute("aria-hidden", String(!open));
      if (open) {
        nav.classList.remove("is-hidden");
        mmenu.scrollTop = 0;
        fitScroll(mmenu);
      }
      if (lenis) open ? lenis.stop() : lenis.start();
    };
    burger.addEventListener("click", () => setMenu(!menuOpen()));
    mmenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    window.addEventListener("resize", () => {
      if (!menuOpen()) return;
      if (window.innerWidth > 768) setMenu(false); /* wide enough for the full bar: the burger is gone, so close */
      else fitScroll(mmenu);
    });
  }

  /* ══════════ BOOK NOW — choose a branch, chat on WhatsApp ══════════
     Every [data-book] button opens the branch chooser. Each row is a WhatsApp chat
     link built from that branch's phone number as it stands on the page (cms.js has
     already written in the numbers staff set under Locations), with a first message
     ready to send. Once the admin has a booking link, cms.js points the buttons at
     it and this leaves them alone. */
  const bookDialog = document.getElementById("bookDialog");
  const hasBookingLink = /^https?:\/\//i.test((window.__CMS__ || {})["bk.url"] || "");
  if (bookDialog && typeof bookDialog.showModal === "function" && !hasBookingLink) {
    const panel = bookDialog.querySelector(".book__panel");
    const greeting = t("bk.msg", "Hello Spectrum, I'd like to book a class at the {branch} branch.");

    const rows = Array.from(bookDialog.querySelectorAll("[data-wa]")).filter((row) => {
      const number = row.querySelector(".book__num").textContent.replace(/\D/g, "");
      const branch = row.querySelector(".book__name").textContent.trim();
      if (number.length < 8) { row.closest("li").hidden = true; return false; } /* a branch without a number has no chat */
      row.href = "https://wa.me/" + number + "?text=" + encodeURIComponent(greeting.replace("{branch}", branch));
      return true;
    });

    /* with no numbers at all there is nothing to choose: the buttons keep going to the Contact page */
    if (rows.length) {
      const lockPage = (lock) => {
        if (lenis) { if (lock) lenis.stop(); else if (!menuOpen()) lenis.start(); }
        else root.style.overflow = lock ? "hidden" : "";
      };

      const open = (e) => {
        e.preventDefault();
        if (bookDialog.open) return;
        bookDialog.classList.remove("is-closing");
        bookDialog.showModal();
        fitScroll(panel);
        lockPage(true);
      };

      let closing = 0;
      const close = () => {
        if (!bookDialog.open || closing) return;
        if (prefersReduced) { bookDialog.close(); return; }
        bookDialog.classList.add("is-closing"); /* css plays the way out, then the dialog really closes */
        closing = setTimeout(() => { closing = 0; bookDialog.close(); }, 200);
      };

      document.querySelectorAll("[data-book]").forEach((el) => {
        el.setAttribute("aria-haspopup", "dialog");
        el.addEventListener("click", open);
      });
      bookDialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); }); /* Escape */
      bookDialog.addEventListener("close", () => {
        bookDialog.classList.remove("is-closing");
        lockPage(false);
      });
      bookDialog.addEventListener("click", (e) => {
        if (e.target === bookDialog || e.target.closest("[data-book-close]")) close(); /* the dimmed area, or × */
        else if (e.target.closest("[data-wa]")) setTimeout(close, 0); /* after the chat has opened */
      });
      /* turned sideways while open: the panel may have grown taller than the screen, or shrunk back */
      window.addEventListener("resize", () => { if (bookDialog.open) fitScroll(panel); });
    }
  }

  /* Smooth anchor scroll through Lenis */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4 });
      else target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
    });
  });

  /* ══════════ HERO parallax dots (mouse) ══════════ */
  if (finePointer && hasGSAP && !prefersReduced && document.getElementById("hero")) {
    const hero = document.getElementById("hero");
    const dots = document.querySelectorAll(".hero-dot");
    hero.addEventListener("pointermove", (e) => {
      const cx = e.clientX / window.innerWidth - 0.5;
      const cy = e.clientY / window.innerHeight - 0.5;
      dots.forEach((d) => {
        const depth = parseFloat(d.dataset.depth || 20);
        gsap.to(d, { x: cx * depth, y: cy * depth, duration: 1.2, ease: "power2.out" });
      });
    });
  }

  /* ══════════ FLIP WORDS — the city in the hero line (no GSAP required) ══════════
     Words are stacked in one grid cell; CSS does the flip. The outgoing word
     tips up and away, the next rises from below, then the old one is parked
     back underneath without animating so it can come round again. */
  document.querySelectorAll("[data-flip]").forEach((flip) => {
    const words = Array.from(flip.querySelectorAll(".flip__word"));
    if (words.length < 2) return;
    const HOLD_MS = 3200;
    let current = 0;
    setInterval(() => {
      if (document.hidden) return;
      const leaving = words[current];
      current = (current + 1) % words.length;
      const arriving = words[current];
      leaving.classList.remove("is-active");
      leaving.classList.add("is-leaving");
      arriving.classList.add("is-active");
      setTimeout(() => {
        leaving.style.transition = "none";
        leaving.classList.remove("is-leaving");
        leaving.getBoundingClientRect(); /* flush so the reset isn't animated */
        leaving.style.transition = "";
      }, 800);
    }, HOLD_MS);
  });

  /* ══════════ HERO SHUFFLE DECK (no GSAP required) ══════════ */
  (function () {
    const deck = document.getElementById("deck");
    if (!deck) return;
    const btn = document.getElementById("deckShuffle");
    const cards = Array.from(deck.querySelectorAll(".deck__card"));
    let order = cards.map((_, i) => i);
    let busy = false;

    function apply(snapCard) {
      order.forEach((cardIdx, slot) => {
        const c = cards[cardIdx];
        if (c === snapCard) c.style.transition = "none";
        c.classList.remove("is-0", "is-1", "is-2", "is-3", "is-leaving");
        c.classList.add("is-" + slot);
      });
      if (snapCard) {
        snapCard.getBoundingClientRect(); /* flush so the snap isn't animated */
        snapCard.style.transition = "";
      }
    }

    function shuffle() {
      if (busy || cards.length < 2) return;
      busy = true;
      const front = cards[order[0]];
      if (prefersReduced) {
        order.push(order.shift());
        apply(front);
        busy = false;
        return;
      }
      front.classList.add("is-leaving");
      setTimeout(() => {
        order.push(order.shift());
        apply(front);
        busy = false;
      }, 430);
    }

    apply();
    deck.addEventListener("click", shuffle);
    deck.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); shuffle(); }
    });
    if (btn) btn.addEventListener("click", (e) => { e.stopPropagation(); shuffle(); });

    /* Gentle auto-cycle; pauses on hover, hidden tabs and reduced motion */
    const AUTO_MS = 4200;
    let auto = null;
    function startAuto() {
      if (auto || prefersReduced) return;
      auto = setInterval(() => { if (!document.hidden) shuffle(); }, AUTO_MS);
    }
    function stopAuto() { clearInterval(auto); auto = null; }
    startAuto();
    deck.addEventListener("pointerenter", stopAuto);
    deck.addEventListener("pointerleave", startAuto);
    deck.addEventListener("focusin", stopAuto);
    deck.addEventListener("focusout", startAuto);
  })();

  /* ══════════ BREATHING ORB (no GSAP required) ══════════ */
  (function () {
    const breath = document.getElementById("breath");
    const cue = document.getElementById("breathCue");
    const btn = document.getElementById("breathBtn");
    if (!breath || !cue || !btn) return;

    const PHASES = [
      { cls: "is-inhale", label: t("breath.inhale", "Inhale…"), ms: 4000 },
      { cls: "is-hold",   label: t("breath.hold", "Hold…"),     ms: 4000 },
      { cls: "is-exhale", label: t("breath.exhale", "Exhale…"), ms: 6000 },
    ];
    let timer = null;
    let idx = 0;

    function step() {
      const phase = PHASES[idx];
      breath.classList.remove("is-inhale", "is-hold", "is-exhale");
      breath.classList.add(phase.cls);
      cue.textContent = phase.label;
      idx = (idx + 1) % PHASES.length;
      timer = setTimeout(step, phase.ms);
    }
    function stop() {
      clearTimeout(timer);
      timer = null;
      idx = 0;
      breath.classList.remove("is-inhale", "is-hold", "is-exhale");
      cue.textContent = t("breath.ready", "Ready?");
      btn.querySelector(".btn__label").textContent = t("breath.begin", "Begin Breathing");
    }
    btn.addEventListener("click", () => {
      if (timer) { stop(); return; }
      btn.querySelector(".btn__label").textContent = t("breath.pause", "Pause");
      step();
    });
  })();

  /* ══════════ WELLNESS CHECK / BMI (no GSAP required) ══════════ */
  (function () {
    const h = document.getElementById("bmiHeight");
    const w = document.getElementById("bmiWeight");
    if (!h || !w) return;
    const hOut = document.getElementById("bmiHeightOut");
    const wOut = document.getElementById("bmiWeightOut");
    const num = document.getElementById("bmiNumber");
    const cat = document.getElementById("bmiCat");
    const marker = document.getElementById("bmiMarker");

    function category(bmi) {
      if (bmi < 18.5) return t("bmi.under", "Underweight");
      if (bmi < 25) return t("bmi.healthy", "Healthy range");
      if (bmi < 30) return t("bmi.over", "Overweight");
      return t("bmi.obese", "Obese");
    }
    function update() {
      const height = parseInt(h.value, 10);
      const weight = parseInt(w.value, 10);
      const bmi = weight / Math.pow(height / 100, 2);
      hOut.textContent = height + " " + t("bmi.cm", "cm");
      wOut.textContent = weight + " " + t("bmi.kg", "kg");
      num.textContent = bmi.toFixed(1);
      cat.textContent = category(bmi);
      const pct = Math.min(98, Math.max(2, ((bmi - 15) / 25) * 100));
      marker.style.left = pct.toFixed(1) + "%";
    }
    h.addEventListener("input", update);
    w.addEventListener("input", update);
    update();
  })();

  if (!hasGSAP || prefersReduced) return; /* content is fully visible without JS motion */

  /* ══════════ MARQUEES ══════════ */
  function marquee(selector, dir = 1, speed = 60) {
    const track = document.querySelector(selector);
    if (!track) return;
    const group = track.querySelector(":scope > *");
    const w = group.offsetWidth;
    gsap.to(track, {
      x: dir * -w,
      duration: w / speed,
      ease: "none",
      repeat: -1,
      modifiers: {
        x: (x) => (parseFloat(x) % w) + "px",
      },
    });
  }
  marquee("[data-marquee]", 1, 55);

  /* reverse ticker */
  (function () {
    const track = document.querySelector("[data-marquee-reverse]");
    if (!track) return;
    const w = track.querySelector(":scope > *").offsetWidth;
    gsap.fromTo(track, { x: -w }, {
      x: 0,
      duration: w / 45,
      ease: "none",
      repeat: -1,
      modifiers: { x: (x) => (parseFloat(x) % w) - 0 + "px" },
    });
  })();

  /* ══════════ SECTION REVEALS ══════════ */
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    gsap.from(el, {
      opacity: 0, y: 36, duration: 0.9, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
    });
  });

  document.querySelectorAll(".pillars, .bento, .stats__grid, .locations__grid").forEach((parent) => {
    const children = parent.querySelectorAll("[data-reveal-child]");
    if (!children.length) return;
    gsap.from(children, {
      opacity: 0, y: 44, duration: 0.85, stagger: 0.1, ease: "power2.out",
      /* hand the transform back when done: a leftover inline one would outrank
         the stylesheet and switch off every card's hover lift */
      clearProps: "transform",
      scrollTrigger: { trigger: parent, start: "top 82%", toggleActions: "play none none none" },
    });
  });

  /* ══════════ PILLAR ICONS — drawn in on reveal, played again on hover ══════════
     Each icon has a move of its own: the dumbbell is lifted, the apple lands and
     its leaf flutters, the star turns and sparkles. The reveal pops the glass tile
     in, draws the strokes, then plays the move once (so touch screens see it too);
     hovering or focusing the card plays it again, always through to the end. */
  (function () {
    const tiles = gsap.utils.toArray(".pillar__icon[data-icon]");
    if (!tiles.length || typeof ScrollTrigger === "undefined") return;

    const MOVES = {
      fitness(svg, tl) {
        const bell = svg.querySelector(".ico__bell");
        const a = svg.querySelector(".ico__plate--a");
        const b = svg.querySelector(".ico__plate--b");
        tl.to(bell, { rotation: -24, y: -1.2, svgOrigin: "16 16", duration: 0.26, ease: "power2.out" })
          .to(bell, { rotation: 0, y: 0, svgOrigin: "16 16", duration: 1.1, ease: "elastic.out(1, 0.34)" })
          /* the outer plates slide out and clamp back */
          .to(a, { x: -1.6, duration: 0.16, ease: "power2.out" }, 0)
          .to(b, { x: 1.6, duration: 0.16, ease: "power2.out" }, 0)
          .to([a, b], { x: 0, duration: 0.5, ease: "back.out(3)" }, 0.22);
      },
      nutrition(svg, tl) {
        const fruit = svg.querySelector(".ico__fruit");
        const top = svg.querySelector(".ico__top");
        const leaf = svg.querySelector(".ico__leaf");
        /* a soft landing: the fruit squashes on its base and springs back, the stalk rides it */
        tl.to(fruit, { scaleY: 0.9, scaleX: 1.07, svgOrigin: "16 27", duration: 0.16, ease: "power2.in" })
          .to(fruit, { scaleY: 1, scaleX: 1, svgOrigin: "16 27", duration: 0.95, ease: "elastic.out(1.1, 0.36)" })
          .to(top, { y: 1.9, duration: 0.16, ease: "power2.in" }, 0)
          .to(top, { y: 0, duration: 0.95, ease: "elastic.out(1.1, 0.36)" }, 0.16)
          .to(leaf, { rotation: 30, svgOrigin: "16 5.2", duration: 0.2, ease: "power2.out" }, 0.1)
          .to(leaf, { rotation: 0, svgOrigin: "16 5.2", duration: 1.2, ease: "elastic.out(1.3, 0.28)" }, 0.3);
      },
      beauty(svg, tl) {
        const star = svg.querySelector(".ico__star");
        const sparks = svg.querySelectorAll(".ico__spark");
        /* a fifth of a turn brings a five-point star back onto itself, so it can
           snap to 0 afterwards without a visible jump */
        tl.to(star, { rotation: 72, scale: 1.14, svgOrigin: "16 13.4", duration: 0.75, ease: "back.out(1.5)" })
          .to(star, { scale: 1, svgOrigin: "16 13.4", duration: 0.45, ease: "power2.out" }, 0.55)
          .set(star, { rotation: 0, svgOrigin: "16 13.4" })
          .fromTo(sparks,
            { scale: 0, opacity: 0, rotation: -45, transformOrigin: "50% 50%" },
            { scale: 1, opacity: 1, rotation: 0, duration: 0.34, ease: "back.out(3)", stagger: 0.14 }, 0.18)
          .to(sparks, { scale: 0, opacity: 0, rotation: 45, duration: 0.4, ease: "power2.in", stagger: 0.14 }, 0.62);
      },
    };

    tiles.forEach((tile, i) => {
      const svg = tile.querySelector("svg");
      const build = MOVES[tile.dataset.icon];
      const card = tile.closest(".pillar");
      if (!svg || !build || !card) return;

      const move = gsap.timeline({ paused: true });
      build(svg, move);

      /* every stroke is one unit long, so one dash can hide or show it whole */
      const strokes = svg.querySelectorAll(".ico__draw");
      strokes.forEach((p) => p.setAttribute("pathLength", "1"));
      gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 });
      gsap.set(tile, { scale: 0.4, rotation: isRTL ? 16 : -16, opacity: 0 });

      let drawn = false;
      const intro = gsap.timeline({ paused: true, delay: 0.3 + i * 0.14 })
        .to(tile, { scale: 1, rotation: 0, opacity: 1, duration: 0.7, ease: "back.out(1.9)", clearProps: "transform,opacity" })
        .set(strokes, { opacity: 1 }, 0.22)
        .to(strokes, { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.11 }, 0.22)
        .add(() => {
          /* back to plain strokes: crisp joins, nothing left behind inline */
          gsap.set(strokes, { clearProps: "strokeDasharray,strokeDashoffset,opacity" });
          drawn = true;
          move.restart();
        });

      ScrollTrigger.create({
        trigger: card.parentElement, start: "top 82%", once: true,
        onEnter: () => intro.play(),
      });

      const replay = () => { if (drawn && !move.isActive()) move.restart(); };
      card.addEventListener("pointerenter", replay);
      card.addEventListener("focusin", replay);
    });
  })();

  /* ══════════ GLASS DISCS beside the philosophy heading ══════════ */
  (function () {
    const trio = document.querySelector(".trio");
    if (!trio || typeof ScrollTrigger === "undefined") return;
    /* the slot grows, the disc inside fades: fading the slot would cut the
       disc's backdrop blur off from the page behind it for the whole entrance */
    gsap.from(trio.querySelectorAll(".trio__slot"), {
      scale: 0.55, duration: 1.2, ease: "back.out(1.6)", stagger: 0.14,
      scrollTrigger: { trigger: trio, start: "top 85%", toggleActions: "play none none none" },
    });
    gsap.from(trio.querySelectorAll(".trio__disc"), {
      opacity: 0, duration: 0.9, ease: "power2.out", stagger: 0.14,
      scrollTrigger: { trigger: trio, start: "top 85%", toggleActions: "play none none none" },
    });
    gsap.from(trio.querySelector(".trio__core"), {
      scale: 0, opacity: 0, duration: 1.1, ease: "back.out(1.8)", delay: 0.25,
      scrollTrigger: { trigger: trio, start: "top 85%", toggleActions: "play none none none" },
    });
    /* and the group drifts a little slower than the page */
    gsap.fromTo(trio, { y: 46 }, {
      y: -46, ease: "none",
      scrollTrigger: { trigger: ".philosophy", start: "top bottom", end: "bottom top", scrub: 0.6 },
    });
  })();

  /* ══════════ COUNTERS ══════════ */
  document.querySelectorAll("[data-counter]").forEach((el) => {
    const target = parseInt(el.dataset.counter, 10);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target,
      duration: 1.8,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
      onUpdate: () => { el.textContent = Math.round(obj.v); },
    });
  });

  /* ══════════ COACHES — pinned horizontal scroll ══════════ */
  const track = document.getElementById("coachesTrack");
  const pin = document.getElementById("coachesPin");
  const bar = document.getElementById("coachesBar");

  let checkPin = () => {}; /* set below, once the pin exists */

  function setupCoaches() {
    if (!track || !pin) return;
    const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    /* a phone — upright, or on its side, where a pinned screen could not show the
       whole row — swipes through it instead of having it pinned */
    if (window.innerWidth < 768 || (window.innerHeight < 600 && window.matchMedia("(pointer: coarse)").matches)) {
      pin.style.overflow = "auto";
      track.style.width = "max-content";
      return;
    }

    pin.style.overflow = "hidden";
    /* The scroll drives a 0→1 "how far along" value, and the row is placed from
       that and its current length. So when the lead coach's card opens and the
       row grows, the row re-fits (coachRow.sync) instead of ending short of its
       last card. RTL: the row starts at the right edge and travels the other way. */
    const travel = { p: 0 };
    const setX = gsap.quickSetter(track, "x", "px");
    let distance = getDistance();
    const place = () => setX((isRTL ? 1 : -1) * travel.p * distance);
    coachRow.sync = () => { distance = getDistance(); place(); };
    gsap.to(travel, {
      p: 1,
      ease: "none",
      onUpdate: place,
      scrollTrigger: {
        trigger: pin,
        start: "top top",
        end: () => "+=" + getDistance(),
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => coachRow.sync(),
        onUpdate: (self) => {
          if (bar) bar.style.width = (self.progress * 100).toFixed(1) + "%";
        },
        /* about to pin: make sure it is pinning in the right place (deferred, never mid-update) */
        onToggle: (self) => { if (self.isActive) setTimeout(() => checkPin(), 0); },
      },
    });
  }
  setupCoaches();

  /* ══════════ KEEPING THE SCROLL POSITIONS HONEST ══════════
     ScrollTrigger works from positions it measured earlier. Two guards make
     sure a stale measurement is noticed and corrected instead of shown:
       1. whenever the page's height changes after the last measure (late fonts
          or images, edited content, a resized window) everything is re-measured;
       2. the pinned row's trigger point is compared with where the row really
          is — when scrolling stops, when the row is about to pin, when the tab
          comes back into view — and re-measured if the two disagree. */
  (function () {
    if (typeof ScrollTrigger === "undefined") return;
    const pinTrigger = pin ? ScrollTrigger.getAll().find((st) => st.pin === pin) : null;
    let measuredHeight = 0;
    let repairs = 0;
    let heightTimer = 0;
    const remeasure = () => { instantScroll(); ScrollTrigger.refresh(); };
    ScrollTrigger.addEventListener("refresh", () => { measuredHeight = root.scrollHeight; });

    checkPin = () => {
      if (!pinTrigger || !pinTrigger.spacer || ScrollTrigger.isRefreshing) return;
      const realTop = pinTrigger.spacer.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(pinTrigger.start - realTop) <= 2) { repairs = 0; return; }
      if (repairs++ < 3) remeasure(); /* bounded, so a mismatch it cannot fix never loops */
    };
    const audit = () => {
      if (ScrollTrigger.isRefreshing) return;
      if (Math.abs(root.scrollHeight - measuredHeight) > 2) remeasure();
      else checkPin();
    };

    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        clearTimeout(heightTimer);
        heightTimer = setTimeout(audit, 250);
      }).observe(document.body);
    }
    /* backstop: ResizeObserver only reports while the page is being drawn */
    setInterval(audit, 1500);
    ScrollTrigger.addEventListener("scrollEnd", checkPin);
    window.addEventListener("pageshow", checkPin);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkPin(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkPin);
  })();

  /* ══════════ HERO aurora scroll drift (home hero, or an inner page's) ══════════ */
  [[".hero__aurora", ".hero"], [".phero__aurora", ".phero"]].forEach(([target, trigger]) => {
    if (!document.querySelector(target)) return;
    gsap.to(target, {
      yPercent: 18,
      ease: "none",
      scrollTrigger: { trigger, start: "top top", end: "bottom top", scrub: 0.6 },
    });
  });

  /* ══════════ ACADEMY / CTA band parallax ══════════ */
  [[".pcta__aurora", ".pcta"]].forEach(([target, trigger]) => {
    if (!document.querySelector(target)) return;
    gsap.from(target, {
      yPercent: -14,
      ease: "none",
      scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: 0.6 },
    });
  });

  /* ══════════ FOOTER watermark rise ══════════ */
  gsap.from(".footer__watermark", {
    yPercent: 40,
    opacity: 0,
    ease: "power1.out",
    scrollTrigger: { trigger: ".footer", start: "top 90%", end: "top 40%", scrub: 0.8 },
  });

})();
