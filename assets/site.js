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

  /* ---------- demo panel: three systems as tabs; each plays its rows once ---------- */

  const demo = d.querySelector("[data-demo]");
  if (demo) {
    const panels = Array.from(demo.querySelectorAll('[role="tabpanel"]'));
    const tabs = Array.from(demo.querySelectorAll('[role="tab"]'));
    const tablist = demo.querySelector("[data-tabs]");
    let io = null;

    // one player per panel; starting one cancels the others
    const players = new Map();
    let token = 0;
    panels.forEach((panel) => {
      const rows = Array.from(panel.querySelectorAll("tr[data-step]"));
      const ctrl = panel.querySelector("[data-replay]");
      const label = ctrl ? ctrl.querySelector("[data-replay-label]") : null;
      const state = { playing: false, played: false };
      const setCtrl = (on) => { state.playing = on; if (label) label.textContent = on ? "Skip" : "Replay"; };
      const finish = () => { rows.forEach((r) => r.classList.remove("is-now", "is-wait")); setCtrl(false); };
      const play = async () => {
        if (io) { io.disconnect(); io = null; } // any start ends the wait for the scroll trigger
        const id = ++token;
        const live = () => id === token;
        players.forEach((p) => { if (p !== player) p.finish(); });
        state.played = true;
        setCtrl(true);
        rows.forEach((r) => { r.classList.add("is-wait"); r.classList.remove("is-now"); });
        for (const row of rows) {
          if (!live()) return;
          row.classList.add("is-now");
          await wait(420);
          if (!live()) return;
          row.classList.remove("is-wait");
          await wait(320);
          if (!live()) return;
          row.classList.remove("is-now");
        }
        if (live()) setCtrl(false);
      };
      const player = { play, finish, state };
      players.set(panel, player);
      if (ctrl && !reduce) {
        ctrl.hidden = false;
        ctrl.addEventListener("click", () => { if (state.playing) { token += 1; finish(); } else { play(); } });
      }
    });

    // tabs (arrow keys move between them, as the ARIA tabs pattern expects)
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        const panel = d.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      // switching tabs stops whatever was playing, then plays the new tab once
      token += 1;
      players.forEach((pl) => pl.finish());
      const p = players.get(d.getElementById(tab.getAttribute("aria-controls")));
      if (p && !reduce && !p.state.played) p.play();
    };
    if (tablist && tabs.length) {
      tablist.hidden = false;
      tabs.forEach((t, i) => {
        t.addEventListener("click", () => select(t, false));
        t.addEventListener("keydown", (e) => {
          let n = null;
          if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
          else if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
          else if (e.key === "Home") n = tabs[0];
          else if (e.key === "End") n = tabs[tabs.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
      // show only the first panel until the visitor picks another
      tabs.forEach((t, i) => { const p = d.getElementById(t.getAttribute("aria-controls")); if (p) p.hidden = i !== 0; });
    }

    // the first panel plays once when the demo scrolls into view
    if (!reduce && "IntersectionObserver" in window && panels[0]) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          const visible = panels.find((p) => !p.hidden) || panels[0];
          io.disconnect(); io = null;
          players.get(visible).play();
        }
      }, { rootMargin: "0px 0px -35% 0px" }); // starts once the panel's top reaches the upper part of the screen
      io.observe(demo);
    }
  }

  /* ---------- phone menu: close after a choice, on Escape and on a tap outside ---------- */

  const menu = d.querySelector("[data-menu]");
  if (menu) {
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
    d.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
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
