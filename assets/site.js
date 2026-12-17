(() => {
  "use strict";
  const d = document;
  const root = d.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Email: assembled here so the address never sits in the HTML */
  const user = ["o", "n", "i", "l", "m", "e", "r", "g"].reverse().join("");
  const host = ["gmail", "com"].join(".");
  const address = user + String.fromCharCode(64) + host;
  d.querySelectorAll("[data-mail]").forEach((link) => {
    link.setAttribute("href", "mailto:" + address);
  });
  d.querySelectorAll("[data-mail-text]").forEach((link) => {
    link.textContent = address;
  });

  /* Small-screen menu: a plain disclosure */
  const toggle = d.querySelector(".menu-toggle");
  const nav = d.getElementById("site-nav");
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      root.classList.toggle("menu-open", open);
    };
    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    d.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* The badge turns over */
  const turn = d.querySelector("[data-turn]");
  const badge = d.querySelector("[data-badge]");
  if (turn && badge) {
    const flip = () => {
      const on = turn.getAttribute("aria-pressed") !== "true";
      turn.setAttribute("aria-pressed", String(on));
      badge.classList.toggle("is-turned", on);
    };
    turn.addEventListener("click", flip);
    badge.addEventListener("click", flip);
  }

  /* The badge sways toward the pointer, a few degrees at most */
  const lanyard = d.querySelector("[data-lanyard]");
  const hero = d.querySelector(".hero");
  const finePointer = window.matchMedia("(pointer: fine)");
  if (lanyard && hero && finePointer.matches) {
    let target = 0;
    let angle = 0;
    let frame = 0;
    const step = () => {
      angle += (target - angle) * 0.07;
      if (Math.abs(target - angle) < 0.01) angle = target;
      lanyard.style.setProperty("--sway", angle.toFixed(3) + "deg");
      frame = angle === target ? 0 : requestAnimationFrame(step);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    hero.addEventListener("pointermove", (event) => {
      if (reduceMotion.matches) return;
      const column = lanyard.parentElement.getBoundingClientRect();
      const anchor = column.left + column.width / 2;
      const offset = (event.clientX - anchor) / (hero.clientWidth / 2);
      target = Math.max(-1, Math.min(1, offset)) * -2.5;
      kick();
    });
    hero.addEventListener("pointerleave", () => {
      target = 0;
      kick();
    });
  }

  /* Agenda: the row in the middle of the screen prints its track band */
  const rows = d.querySelectorAll(".agenda__row");
  if (rows.length && "IntersectionObserver" in window) {
    const watcher = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => entry.target.classList.toggle("is-live", entry.isIntersecting));
      },
      { rootMargin: "-42% 0px -48% 0px" }
    );
    rows.forEach((row) => watcher.observe(row));
  }
})();
