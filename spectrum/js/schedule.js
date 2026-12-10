/* ═══════════════════════════════════════════════════════════
   SPECTRUM — weekly class schedule
   Draws the home page's schedule section from window.__SCHEDULE__
   (the classes saved in the admin, injected by server.js):
   a branch switch, a strip of seven days, and the classes for the
   chosen branch and day. Opens on today (Riyadh time), marks the
   class that is on now and the one up next.
   Runs after i18n.js (labels) and before main.js, so the section
   has its real height when the scroll animations measure the page.
   Motion is CSS (css/style.css: .klass, .sched__pill).
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";

  const root = document.querySelector("[data-schedule]");
  if (!root) return;

  const t = typeof window.__t === "function" ? window.__t : (key, fallback) => fallback;
  const arabic = document.documentElement.lang === "ar";
  const data = window.__SCHEDULE__;
  const classes = (data && Array.isArray(data.classes) ? data.classes : [])
    .filter((c) => c && typeof c.start === "string" && typeof c.end === "string");

  const BRANCHES = [
    ["qurtoba", t("lo.qurtoba", "Qurtoba")],
    ["olaya", t("lo.olaya", "Olaya")],
    ["khobar", t("lo.khobar", "Khobar")],
  ];
  const DAYS = [
    t("sd.d0", "Sunday"), t("sd.d1", "Monday"), t("sd.d2", "Tuesday"), t("sd.d3", "Wednesday"),
    t("sd.d4", "Thursday"), t("sd.d5", "Friday"), t("sd.d6", "Saturday"),
  ];
  /* Arabic has no customary short forms; English tabs use three letters */
  const SHORT = arabic ? DAYS : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const branchBox = root.querySelector(".sched__branches");
  const dayBox = root.querySelector(".sched__days");
  const list = root.querySelector(".sched__list");
  if (!branchBox || !dayBox || !list) return;

  /* nothing saved yet: say so, and leave the controls out */
  if (!classes.length) {
    branchBox.hidden = true;
    dayBox.hidden = true;
    list.classList.add("is-live");
    list.append(el("p", "sched__empty", t("sd.soon", "The timetable will be posted here soon.")));
    return;
  }

  /* ── time ── */
  const minutes = (hhmm) => parseInt(hhmm.slice(0, 2), 10) * 60 + parseInt(hhmm.slice(3, 5), 10);
  const clock = (hhmm) => {
    const h = parseInt(hhmm.slice(0, 2), 10);
    return {
      text: (h % 12 || 12) + ":" + hhmm.slice(3, 5),
      period: h < 12 ? t("sd.am", "AM") : t("sd.pm", "PM"),
    };
  };
  /* the centre's own clock, wherever the visitor is */
  const riyadhNow = () => {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Riyadh", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
      const mins = parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10);
      if (day >= 0 && !isNaN(mins)) return { day, mins };
    } catch (e) { /* no time-zone data: fall back to the visitor's clock */ }
    const d = new Date();
    return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() };
  };

  /* ── what is chosen ── */
  const on = (branch, day) => classes
    .filter((c) => c.branch === branch && c.day === day)
    .sort((a, b) => a.start.localeCompare(b.start));
  const firstBranch = (BRANCHES.find(([id]) => classes.some((c) => c.branch === id)) || BRANCHES[0])[0];
  /* today if it has classes, otherwise the next day that does */
  const bestDay = (branch) => {
    const today = riyadhNow().day;
    for (let i = 0; i < 7; i++) {
      const day = (today + i) % 7;
      if (on(branch, day).length) return day;
    }
    return today;
  };
  const state = { branch: firstBranch, day: bestDay(firstBranch) };

  /* ── the sliding pill ── */
  const placePill = (box) => {
    const pill = box.querySelector(".sched__pill");
    const active = box.querySelector(".sched__tab.is-active");
    if (!pill || !active) return;
    pill.style.setProperty("--x", active.offsetLeft + "px");
    pill.style.setProperty("--w", active.offsetWidth + "px");
    /* from the second placement on, the pill slides */
    requestAnimationFrame(() => box.classList.add("is-ready"));
  };
  const placePills = () => { placePill(branchBox); placePill(dayBox); };

  const makeTabs = (box, items, isActive, onPick) => {
    box.textContent = "";
    box.append(el("span", "sched__pill"));
    items.forEach((item) => {
      const btn = el("button", "sched__tab" + (item.cls ? " " + item.cls : ""));
      btn.type = "button";
      btn.append(el("span", "", item.label));
      if (item.note != null) btn.append(el("span", "sched__count", item.note));
      if (item.title) btn.setAttribute("aria-label", item.title);
      const active = isActive(item.id);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      btn.addEventListener("click", () => onPick(item.id, btn));
      box.append(btn);
    });
  };

  const drawBranches = () => makeTabs(branchBox,
    BRANCHES.map(([id, label]) => ({ id, label })),
    (id) => id === state.branch,
    (id) => {
      if (id === state.branch) return;
      state.branch = id;
      /* keep the day if this branch has classes on it, else move to its next busy day */
      if (!on(id, state.day).length) state.day = bestDay(id);
      drawBranches(); drawDays(); placePills(); drawList(true);
    });

  const drawDays = () => {
    const today = riyadhNow().day;
    makeTabs(dayBox,
      DAYS.map((name, day) => {
        const n = on(state.branch, day).length;
        const count = n === 1 ? t("sd.one", "1 class") : t("sd.many", "{n} classes").replace("{n}", n);
        return {
          id: day,
          label: SHORT[day],
          note: n ? count : t("sd.closed", "—"),
          title: name + (day === today ? " · " + t("sd.today", "Today") : "") + " · " + (n ? count : t("sd.none", "No classes on this day.")),
          cls: (day === today ? "is-today " : "") + (n ? "" : "is-empty"),
        };
      }),
      (day) => day === state.day,
      (day, btn) => {
        if (day === state.day) return;
        state.day = day;
        dayBox.querySelectorAll(".sched__tab").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        placePill(dayBox);
        if (btn.scrollIntoView && dayBox.scrollWidth > dayBox.clientWidth) btn.scrollIntoView({ block: "nearest", inline: "center" });
        drawList(true);
      });
  };

  /* ── the list ── */
  const flag = (row, text) => {
    const side = row.querySelector(".klass__side");
    let node = side.querySelector(".klass__flag");
    if (!text) { if (node) node.remove(); return; }
    if (!node) { node = el("span", "klass__flag"); side.prepend(node); }
    node.textContent = text;
  };
  /* "on now" and "up next" only mean something on today's list */
  const markLive = () => {
    const now = riyadhNow();
    let nextGiven = false;
    list.querySelectorAll(".klass").forEach((row) => {
      const today = state.day === now.day;
      const start = Number(row.dataset.start);
      const end = Number(row.dataset.end);
      const live = today && now.mins >= start && now.mins < end;
      const next = today && !live && !nextGiven && start > now.mins;
      if (next) nextGiven = true;
      row.classList.toggle("is-now", live);
      flag(row, live ? t("sd.now", "On now") : next ? t("sd.next", "Up next") : "");
    });
  };

  const fill = () => {
    list.textContent = "";
    const rows = on(state.branch, state.day);
    if (!rows.length) {
      list.append(el("p", "sched__empty", t("sd.none", "No classes on this day.")));
      return;
    }
    rows.forEach((c, i) => {
      const row = el("article", "klass");
      row.style.setProperty("--i", i);
      row.dataset.start = minutes(c.start);
      row.dataset.end = minutes(c.end);

      const start = clock(c.start);
      const time = el("div", "klass__time");
      time.append(el("span", "klass__clock", start.text), el("span", "klass__period", start.period));

      const name = (arabic && c.nameAr) || c.name;
      const coach = (arabic && c.coachAr) || c.coach;
      const body = el("div", "klass__body");
      body.append(el("h3", "klass__name", name));
      if (coach) body.append(el("p", "klass__meta", t("sd.with", "with {coach}").replace("{coach}", coach)));

      const side = el("div", "klass__side");
      side.append(el("span", "klass__len", t("sd.min", "{n} min").replace("{n}", minutes(c.end) - minutes(c.start))));

      row.append(time, body, side);
      list.append(row);
    });
    markLive();
  };

  let swap = 0;
  const drawList = (animate) => {
    clearTimeout(swap);
    if (!animate) { fill(); return; }
    /* the old rows fade out, then the new ones arrive one after another */
    list.classList.add("is-swapping");
    swap = setTimeout(() => { fill(); list.classList.remove("is-swapping"); }, 180);
  };

  drawBranches();
  drawDays();
  drawList(false);
  placePills();

  /* the pill is placed in pixels, so it follows anything that moves the tabs */
  window.addEventListener("resize", placePills);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(placePills);
    ro.observe(branchBox); ro.observe(dayBox);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePills);

  /* the first rows wait for the section to scroll into view before they arrive */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      list.classList.add("is-live");
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(list);
  } else {
    list.classList.add("is-live");
  }

  setInterval(markLive, 60 * 1000);
})();
