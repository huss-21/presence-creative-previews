/* ═══════════════════════════════════════════════════════════
   VOG — motion choreography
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
     and every scroll-driven animation then starts in the wrong place. Lenis supplies
     the smooth scrolling, so the native kind stays off: set here in case a stylesheet
     ever turns it back on, and re-asserted before every re-measure. Reading the
     computed value makes the browser apply it at once. */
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

    /* the arch: its strands are drawn on one after another (each is one unit long,
       pathLength="1", so one dash hides or shows it whole), then the tags pop in */
    const strands = document.querySelectorAll(".arch__lines path");
    if (strands.length) {
      tl.fromTo(strands,
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.9, stagger: 0.12, ease: "power2.inOut" }, 0.85);
    }
    if (document.querySelector(".arch__chip")) {
      tl.from(".arch__chip", {
        scale: 0.5,
        opacity: 0,
        duration: 0.8,
        stagger: 0.13,
        ease: "back.out(2)",
      }, 1.25);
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

  /* The mark is an ordinary image, so any logo file can stand in the loader. It is
     wiped in as soon as it is ready; the exit starts once BOTH the intro has
     finished and the page has loaded. If the page is still loading after the
     intro, the line beneath the mark keeps time.
       0.00  the mark rises into view from behind its baseline    expo.out
       0.35  the line is drawn outwards from its centre           power2.inOut
       1.15  intro done → exit: mark lifts away, cream curtain rises,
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
    const mark = preloader.querySelector(".preloader__mark");
    const logo = preloader.querySelector(".preloader__logo");
    const line = preloader.querySelector(".preloader__line");

    introTl = gsap.timeline({ paused: true, onComplete: onPreloaderIntroDone });
    introTl
      .fromTo(mark,
        { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.0, ease: "expo.out" }, 0)
      .fromTo(logo, { yPercent: 30 }, { yPercent: 0, duration: 1.0, ease: "expo.out" }, 0)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power2.inOut" }, 0.35);

    /* start once the image can be shown — or anyway, shortly, if it cannot */
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      introTl.play();
    };
    if (!logo || logo.complete) start();
    else {
      logo.addEventListener("load", start, { once: true });
      logo.addEventListener("error", start, { once: true });
      setTimeout(start, 900);
    }
  }

  function onPreloaderIntroDone() {
    introDone = true;
    if (exiting) return;
    if (pageLoaded) { exitPreloader(); return; }
    /* still loading: the line breathes in and out, quiet but alive */
    holdTl = gsap.timeline({ repeat: -1, repeatDelay: 0.2 });
    holdTl.to(preloader.querySelector(".preloader__line"), {
      scaleX: 0.3, duration: 0.8, yoyo: true, repeat: 1, ease: "sine.inOut",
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
    tl.to(".preloader__line", { scaleX: 1, duration: 0.25, ease: "sine.out" }, 0);
    tl.to(".preloader__stage", { y: -16, opacity: 0, duration: 0.45, ease: "power2.in" }, 0);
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

    /* everything that answers the pointer (the menu's tabs are already on the page: js/menu.js ran first) */
    document.querySelectorAll("a, button, .who, .member, .fan__card").forEach((el) => {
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
    const greeting = t("bk.msg", "Hello VOG, I'd like to book an appointment at the {branch} branch.");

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

  /* ══════════ HERO parallax (mouse) — the dots, and the tags around the arch ══════════ */
  if (finePointer && hasGSAP && !prefersReduced && document.getElementById("hero")) {
    const hero = document.getElementById("hero");
    const floaters = hero.querySelectorAll("[data-depth]");
    hero.addEventListener("pointermove", (e) => {
      const cx = e.clientX / window.innerWidth - 0.5;
      const cy = e.clientY / window.innerHeight - 0.5;
      floaters.forEach((d) => {
        const depth = parseFloat(d.dataset.depth || 20);
        gsap.to(d, { x: cx * depth, y: cy * depth, duration: 1.2, ease: "power2.out", overwrite: "auto" });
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

  /* ══════════ TEAM — a portrait and its name light each other up (no GSAP required) ══════════
     Tiles and names are paired by data-member. Pointing at either one, or focusing
     a name, marks both .is-active, and the wrapper's .has-active quietens the rest.
     On a touch screen a tap holds the choice until the next tap. Left alone, the
     light moves from one to the next by itself, so the section is never all grey. */
  (function () {
    const wrap = document.querySelector("[data-team]");
    if (!wrap) return;
    const nodes = Array.from(wrap.querySelectorAll("[data-member]"));
    const ids = Array.from(new Set(nodes.map((node) => node.dataset.member)));
    if (!ids.length) return;
    let held = null;       /* chosen by a tap: stays until the next one */
    let busy = false;      /* the visitor is pointing at, or focused in, the section */
    let inView = false;
    let turn = -1;

    const show = (id) => {
      nodes.forEach((node) => node.classList.toggle("is-active", id != null && node.dataset.member === id));
      wrap.classList.toggle("has-active", id != null);
      if (id != null) turn = ids.indexOf(id);
    };

    nodes.forEach((node) => {
      const id = node.dataset.member;
      if (finePointer) {
        node.addEventListener("pointerenter", () => show(id));
      } else {
        node.addEventListener("click", () => { held = held === id ? null : id; show(held); });
      }
      node.addEventListener("focus", () => show(id));
    });
    wrap.addEventListener("pointerenter", () => { busy = true; });
    wrap.addEventListener("pointerleave", () => { busy = false; if (finePointer) show(held); });
    wrap.addEventListener("focusin", () => { busy = true; });
    wrap.addEventListener("focusout", () => { busy = false; show(held); });

    if (prefersReduced || !("IntersectionObserver" in window)) return;
    new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (!inView && !busy && held == null) show(null);
    }, { threshold: 0.35 }).observe(wrap);
    setInterval(() => {
      if (document.hidden || !inView || busy || held != null) return;
      show(ids[(turn + 1) % ids.length]);
    }, 2400);
  })();

  /* ══════════ LOOKBOOK — the fan opens as it comes into view (no GSAP required) ══════════
     The stylesheet does the moving; this only says when. .is-armed stacks the cards
     out of sight, .is-in lets them fan out from the middle, and .is-settled drops the
     entrance's stagger so a card answers the pointer at once. A tap brings a look
     forward on a touch screen (.is-front); the keyboard does it by focus. */
  (function () {
    const fan = document.querySelector("[data-fan]");
    if (!fan) return;
    const cards = Array.from(fan.querySelectorAll(".fan__card"));

    if (!finePointer) {
      cards.forEach((card) => {
        card.addEventListener("click", () => {
          const was = card.classList.contains("is-front");
          cards.forEach((other) => other.classList.remove("is-front"));
          if (!was) card.classList.add("is-front");
        });
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".fan__card")) cards.forEach((card) => card.classList.remove("is-front"));
      });
    }

    if (prefersReduced || !("IntersectionObserver" in window)) return;
    fan.classList.add("is-armed");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      fan.classList.add("is-in");
      setTimeout(() => fan.classList.add("is-settled"), 1300);
    }, { threshold: 0.3 });
    io.observe(fan);
  })();

  /* ══════════ REVIEWS — one at a time, the words arriving in turn (no GSAP required) ══════════
     Filled from the review fields in the admin (Content → Reviews); a review counts
     once it has both its words and a name. With none, the section stays hidden.
     Reviews are shown as they were written, in either language. */
  (function () {
    const section = document.querySelector("[data-reviews]");
    if (!section) return;
    const cms = window.__CMS__ && typeof window.__CMS__ === "object" ? window.__CMS__ : {};
    const text = (key) => (typeof cms[key] === "string" ? cms[key].trim() : "");
    const reviews = [];
    for (let i = 1; i <= 5; i++) {
      const quote = text("rv.q" + i);
      const name = text("rv.n" + i);
      if (quote && name) reviews.push({ quote, name });
    }
    const box = section.querySelector(".quote__text");
    const by = section.querySelector(".quote__name");
    if (!reviews.length || !box || !by) return;

    const count = section.querySelector(".quote__count");
    const nav = section.querySelector(".quote__nav");
    const card = section.querySelector(".quote");
    const two = (n) => String(n).padStart(2, "0");
    let current = 0;

    const show = (i) => {
      current = (i + reviews.length) % reviews.length;
      const review = reviews[current];
      box.textContent = "";
      /* each word is its own block, so it can arrive on its own (--w is its turn) */
      review.quote.split(/\s+/).forEach((word, n) => {
        if (n) box.append(document.createTextNode(" "));
        const span = document.createElement("span");
        span.className = "quote__word";
        span.style.setProperty("--w", n);
        span.textContent = word;
        box.append(span);
      });
      by.textContent = review.name;
      if (count) count.textContent = two(current + 1) + " / " + two(reviews.length);
    };

    /* the pane is as tall as its longest review, so nothing below it moves when they change */
    const fit = () => {
      if (!box.clientWidth) return;
      const ghost = box.cloneNode(false);
      ghost.removeAttribute("aria-live");
      ghost.setAttribute("aria-hidden", "true");
      ghost.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;min-height:0;width:" + box.clientWidth + "px";
      box.parentNode.append(ghost);
      let tallest = 0;
      reviews.forEach((review) => {
        ghost.textContent = review.quote;
        tallest = Math.max(tallest, ghost.offsetHeight);
      });
      ghost.remove();
      if (tallest) box.style.minHeight = tallest + "px";
    };

    section.hidden = false;
    show(0);
    fit();
    let fitTimer = 0;
    window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

    if (reviews.length < 2) { if (nav) nav.hidden = true; return; }

    /* moves on by itself while it is on screen and nobody is reading closely or steering */
    const HOLD_MS = 7000;
    let timer = 0;
    let paused = false;
    let inView = !("IntersectionObserver" in window);
    const restart = () => {
      clearInterval(timer);
      if (prefersReduced) return;
      timer = setInterval(() => {
        if (!document.hidden && inView && !paused) show(current + 1);
      }, HOLD_MS);
    };
    /* a step taken by hand starts the wait over, so the next one does not follow at once */
    const step = (move) => { show(current + move); restart(); };
    const prev = section.querySelector("[data-quote-prev]");
    const next = section.querySelector("[data-quote-next]");
    if (prev) prev.addEventListener("click", () => step(-1));
    if (next) next.addEventListener("click", () => step(1));
    if (card) {
      card.addEventListener("pointerenter", () => { paused = true; });
      card.addEventListener("pointerleave", () => { paused = false; });
      card.addEventListener("focusin", () => { paused = true; });
      card.addEventListener("focusout", () => { paused = false; });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
      }, { threshold: 0.4 }).observe(section);
    }
    restart();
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
    if (el.closest("[hidden]")) return; /* a section that is not shown has nothing to reveal */
    gsap.from(el, {
      opacity: 0, y: 36, duration: 0.9, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
    });
  });

  document.querySelectorAll(".pillars, .bento, .locations__grid").forEach((parent) => {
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
     Each icon has a move of its own: the scissors snip twice, the polish bottle's
     cap is lifted and set back, the lipstick is wound down and up. The reveal pops
     the glass tile in, draws the strokes, then plays the move once (so touch
     screens see it too); hovering or focusing the card plays it again, always
     through to the end. */
  (function () {
    const tiles = gsap.utils.toArray(".pillar__icon[data-icon]");
    if (!tiles.length || typeof ScrollTrigger === "undefined") return;

    /* a sparkle pops in, turns, and goes */
    const sparkle = (tl, sparks, at) => {
      if (!sparks.length) return;
      tl.fromTo(sparks,
        { scale: 0, opacity: 0, rotation: -45, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, rotation: 0, duration: 0.34, ease: "back.out(3)", stagger: 0.14 }, at)
        .to(sparks, { scale: 0, opacity: 0, rotation: 45, duration: 0.4, ease: "power2.in", stagger: 0.14 }, at + 0.46);
    };

    const MOVES = {
      hair(svg, tl) {
        const a = svg.querySelector(".ico__blade--a");
        const b = svg.querySelector(".ico__blade--b");
        const pivot = "16 16.1"; /* where the two blades cross */
        /* snip, snip: the blades close about their pivot and spring open again */
        tl.to(a, { rotation: -16, svgOrigin: pivot, duration: 0.17, ease: "power2.in" }, 0)
          .to(b, { rotation: 16, svgOrigin: pivot, duration: 0.17, ease: "power2.in" }, 0)
          .to([a, b], { rotation: 0, svgOrigin: pivot, duration: 0.22, ease: "power2.out" }, 0.17)
          .to(a, { rotation: -16, svgOrigin: pivot, duration: 0.17, ease: "power2.in" }, 0.45)
          .to(b, { rotation: 16, svgOrigin: pivot, duration: 0.17, ease: "power2.in" }, 0.45)
          .to([a, b], { rotation: 0, svgOrigin: pivot, duration: 0.7, ease: "elastic.out(1, 0.5)" }, 0.62);
        sparkle(tl, svg.querySelectorAll(".ico__spark"), 0.17);
      },
      nails(svg, tl) {
        const cap = svg.querySelector(".ico__cap");
        const seat = "16 14.4"; /* the middle of the bottle's neck, where the cap sits */
        /* the cap is lifted off, tips, and settles back on */
        tl.to(cap, { y: -3.2, rotation: 13, svgOrigin: seat, duration: 0.32, ease: "power2.out" }, 0)
          .to(cap, { y: 0, rotation: 0, svgOrigin: seat, duration: 1.0, ease: "elastic.out(1, 0.42)" }, 0.46);
        sparkle(tl, svg.querySelectorAll(".ico__spark"), 0.2);
      },
      makeup(svg, tl) {
        const bullet = svg.querySelector(".ico__bullet");
        const base = "16 14.4"; /* the collar the lipstick rises from */
        /* wound down into its case, and up again */
        tl.to(bullet, { scaleY: 0.3, svgOrigin: base, duration: 0.28, ease: "power2.in" }, 0)
          .to(bullet, { scaleY: 1, svgOrigin: base, duration: 0.8, ease: "back.out(2.4)" }, 0.34);
        sparkle(tl, svg.querySelectorAll(".ico__spark"), 0.4);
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

  /* ══════════ GLASS DISCS beside the About heading ══════════ */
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
      scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: 0.6 },
    });
  })();

  /* ══════════ TEAM — the columns of portraits rise in, the names follow ══════════
     The columns move, not the tiles: a tile keeps its own transform for the lift
     it gets when it is lit (css/style.css). */
  (function () {
    const wrap = document.querySelector("[data-team]");
    if (!wrap || typeof ScrollTrigger === "undefined") return;
    gsap.from(wrap.querySelectorAll(".team__col"), {
      opacity: 0, y: 70, duration: 1.0, ease: "power3.out", stagger: 0.13,
      scrollTrigger: { trigger: wrap, start: "top 80%", toggleActions: "play none none none" },
    });
    gsap.from(wrap.querySelectorAll(".who"), {
      opacity: 0, x: isRTL ? -34 : 34, duration: 0.75, ease: "power2.out", stagger: 0.07,
      clearProps: "transform",
      scrollTrigger: { trigger: wrap, start: "top 76%", toggleActions: "play none none none" },
    });
  })();

  /* ══════════ KEEPING THE SCROLL POSITIONS HONEST ══════════
     ScrollTrigger works from positions it measured earlier. Whenever the page's
     height changes after the last measure (late fonts or images, another service
     chosen in the menu, edited content, a resized window) everything is re-measured,
     so a stale position is corrected instead of shown. */
  (function () {
    if (typeof ScrollTrigger === "undefined") return;
    let measuredHeight = 0;
    let heightTimer = 0;
    ScrollTrigger.addEventListener("refresh", () => { measuredHeight = root.scrollHeight; });
    const audit = () => {
      if (ScrollTrigger.isRefreshing) return;
      if (Math.abs(root.scrollHeight - measuredHeight) > 2) { instantScroll(); ScrollTrigger.refresh(); }
    };
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        clearTimeout(heightTimer);
        heightTimer = setTimeout(audit, 250);
      }).observe(document.body);
    }
    /* backstop: ResizeObserver only reports while the page is being drawn */
    setInterval(audit, 1500);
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

  /* the arch leaves a little faster than the page: a touch of depth */
  if (document.getElementById("heroArch")) {
    gsap.to("#heroArch", {
      y: -46,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 },
    });
  }

  /* ══════════ CTA band parallax (inner pages) ══════════ */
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
