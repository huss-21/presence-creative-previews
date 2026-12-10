/* ═══════════════════════════════════════════════════════════
   SPECTRUM — contact page enquiry form
   Posts to /api/enquiries; messages land in the admin inbox.
   Status wording comes from the form's data-* attributes, which
   the server writes in the page's language.
   ═══════════════════════════════════════════════════════════ */

(() => {
  "use strict";
  const form = document.getElementById("enquiryForm");
  const status = document.getElementById("enquiryStatus");
  if (!form || !status) return;

  /* a program page links here with ?interest=<program> */
  const wanted = new URLSearchParams(location.search).get("interest");
  if (wanted && [...form.elements.interest.options].some((o) => o.value === wanted)) {
    form.elements.interest.value = wanted;
  }

  const say = (key, state) => {
    status.textContent = form.dataset[key] || "";
    status.dataset.state = state;
  };
  const mark = (fields) => {
    form.querySelectorAll("[data-field]").forEach((wrap) => {
      const bad = Object.prototype.hasOwnProperty.call(fields, wrap.dataset.field);
      wrap.classList.toggle("is-invalid", bad);
      const input = wrap.querySelector("input, select, textarea");
      if (input) input.setAttribute("aria-invalid", String(bad));
    });
  };

  /* same rules as the server, so most mistakes are caught before sending */
  function check(data) {
    const fields = {};
    if (data.name.length < 2) fields.name = 1;
    if (!/^[+\d][\d\s\-()]{5,24}$/.test(data.phone)) fields.phone = 1;
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) fields.email = 1;
    if (data.message.length < 5) fields.message = 1;
    return fields;
  }

  let sending = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    const data = { lang: form.dataset.lang };
    for (const name of ["name", "phone", "email", "branch", "interest", "message", "website"]) {
      data[name] = form.elements[name].value.trim();
    }

    const problems = check(data);
    mark(problems);
    if (Object.keys(problems).length) {
      say("invalid", "error");
      const first = form.querySelector(".is-invalid input, .is-invalid select, .is-invalid textarea");
      if (first) first.focus();
      return;
    }

    sending = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say("sending", "busy");
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        form.reset();
        mark({});
        say("ok", "ok");
      } else if (res.status === 400) {
        const body = await res.json().catch(() => ({}));
        mark(body.fields || {});
        say("invalid", "error");
      } else {
        say(res.status === 429 ? "busy" : "err", "error");
      }
    } catch {
      say("err", "error");
    } finally {
      sending = false;
      button.disabled = false;
    }
  });
})();
