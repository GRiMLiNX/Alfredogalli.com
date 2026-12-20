(() => {
  "use strict";

  const d = document;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));

  /* ---------- email: assembled here, so the page source never holds it whole ---------- */

  const user = ["o", "f", "n", "i"].reverse().join("");
  const host = ["alfredogalli", "com"].join(".");
  const address = user + String.fromCharCode(64) + host;

  d.querySelectorAll("[data-mail]").forEach((a) => { a.href = "mailto:" + address; });

  /* ---------- copy email (buttons stay hidden until this runs) ---------- */

  const status = d.querySelector("[data-copy-status]");
  const announce = (msg) => {
    if (!status) return;
    status.textContent = "";
    window.setTimeout(() => { status.textContent = msg; }, 40);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fall back below */ }
    try {
      const ta = d.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      d.body.appendChild(ta);
      ta.select();
      const ok = d.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  };

  d.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.querySelector("[data-copy-label]");
    const labelText = label ? label.textContent : "";
    let timer = 0;
    const reset = () => {
      btn.classList.remove("is-done");
      if (label) { label.textContent = labelText; label.style.minWidth = ""; }
    };
    btn.addEventListener("click", async () => {
      window.clearTimeout(timer);
      if (label) label.style.minWidth = label.getBoundingClientRect().width + "px";
      const ok = await copyText(address);
      if (ok) {
        btn.classList.add("is-done");
        if (label) label.textContent = "Copied";
        announce("Email address copied");
        timer = window.setTimeout(reset, 2000);
      } else {
        if (label) label.textContent = address;
        announce("Copy did not work. The email address is " + address);
        timer = window.setTimeout(reset, 6000);
      }
    });
    btn.hidden = false;
  });

  /* ---------- tables keep their roles when CSS re-lays them as blocks ---------- */

  d.querySelectorAll("table").forEach((t) => {
    t.setAttribute("role", "table");
    t.querySelectorAll("thead, tbody").forEach((g) => g.setAttribute("role", "rowgroup"));
    t.querySelectorAll("tr").forEach((r) => r.setAttribute("role", "row"));
    t.querySelectorAll("th[scope=col]").forEach((c) => c.setAttribute("role", "columnheader"));
    t.querySelectorAll("th[scope=row]").forEach((c) => c.setAttribute("role", "rowheader"));
    t.querySelectorAll("td").forEach((c) => c.setAttribute("role", "cell"));
  });

  /* ---------- the address, shown in the contact section ---------- */

  d.querySelectorAll("[data-mail-text]").forEach((el) => { el.textContent = address; });

  /* ---------- agent panel: plays five messages once, Skip settles everything ---------- */

  const panel = d.querySelector("[data-arrivals]");
  const rows = panel ? Array.from(panel.querySelectorAll("tr[data-step]")) : [];
  const ctrl = panel ? panel.querySelector("[data-replay]") : null;
  const ctrlLabel = ctrl ? ctrl.querySelector("[data-replay-label]") : null;
  let run = 0;
  let playing = false;
  let io = null;
  const setCtrl = (on) => { playing = on; if (ctrlLabel) ctrlLabel.textContent = on ? "Skip" : "Replay"; };
  const finish = () => { rows.forEach((r) => r.classList.remove("is-now", "is-wait")); setCtrl(false); };
  const play = async () => {
    if (io) { io.disconnect(); io = null; } // a manual start ends the wait for the scroll trigger
    const id = ++run;
    const live = () => id === run;
    setCtrl(true);
    rows.forEach((r) => { r.classList.add("is-wait"); r.classList.remove("is-now"); });
    for (const row of rows) {
      if (!live()) return;
      row.classList.add("is-now");
      await wait(900);
      if (!live()) return;
      row.classList.remove("is-wait");
      await wait(700);
      if (!live()) return;
      row.classList.remove("is-now");
    }
    if (live()) setCtrl(false);
  };
  if (ctrl && !reduce) {
    ctrl.hidden = false;
    ctrl.addEventListener("click", () => { if (playing) { run += 1; finish(); } else { play(); } });
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.4)) play();
      }, { threshold: 0.4 });
      io.observe(panel);
    }
  }

  /* ---------- nav: mark the section in view ---------- */

  const links = Array.from(d.querySelectorAll(".nav__list a"));
  const sections = Array.from(d.querySelectorAll("main > section[id]"));
  if (links.length && sections.length) {
    let queued = false;
    const update = () => {
      queued = false;
      const line = window.innerHeight * 0.4;
      let current = null;
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s; });
      const href = current ? "#" + current.id : "";
      links.forEach((a) => { if (a.getAttribute("href") === href) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    const onScroll = () => { if (!queued) { queued = true; window.requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }
})();
