(() => {
  "use strict";

  const d = document;
  const root = d.documentElement;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = mqReduce.matches;
  const STOP = Symbol("stop");

  root.setAttribute("data-ready", "");

  /* ---------- email: assembled here, so the page source never holds it whole ---------- */

  const user = ["o", "f", "n", "i"].reverse().join("");
  const host = ["alfredogalli", "com"].join(".");
  const address = user + String.fromCharCode(64) + host;

  d.querySelectorAll("[data-mail]").forEach((a) => {
    a.href = "mailto:" + address;
  });
  d.querySelectorAll("[data-mail-text]").forEach((el) => {
    el.textContent = address;
  });

  /* ---------- copy email ---------- */

  const status = d.querySelector("[data-copy-status]");
  const announce = (msg) => {
    if (!status) return;
    status.textContent = "";
    window.setTimeout(() => {
      status.textContent = msg;
    }, 40);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      /* fall back below */
    }
    try {
      const ta = d.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "0";
      ta.style.opacity = "0";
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
    const tip = btn.getAttribute("data-tip");
    const labelText = label ? label.textContent : "";
    let timer = 0;

    const reset = () => {
      btn.classList.remove("is-done");
      if (label) {
        label.textContent = labelText;
        label.style.minWidth = "";
      }
      if (tip) btn.setAttribute("data-tip", tip);
    };

    btn.addEventListener("click", async () => {
      window.clearTimeout(timer);
      if (label) {
        label.style.minWidth = "";
        label.style.minWidth = label.getBoundingClientRect().width + "px";
      }
      const ok = await copyText(address);
      if (ok) {
        btn.classList.add("is-done");
        if (label) label.textContent = "Copied";
        if (tip) btn.setAttribute("data-tip", "Copied");
        announce("Email address copied");
        timer = window.setTimeout(reset, 2000);
      } else {
        if (label) label.textContent = address;
        if (tip) btn.setAttribute("data-tip", address);
        announce("Copy did not work. The email address is " + address);
        timer = window.setTimeout(reset, 6000);
      }
    });
  });

  /* ---------- masthead: stuck state, scrollspy, ink ---------- */

  const mast = d.querySelector("[data-mast]");
  const navList = d.querySelector("[data-nav]");
  const ink = d.querySelector("[data-nav-ink]");
  const pairs = navList
    ? Array.from(navList.querySelectorAll("a"))
        .map((a) => [a, d.getElementById((a.getAttribute("href") || "").slice(1))])
        .filter((p) => p[1])
    : [];
  let active = null;
  let inkShown = false;

  const placeInk = (a) => {
    if (!ink) return;
    if (!a || !navList.offsetParent) {
      ink.style.opacity = "0";
      inkShown = false;
      return;
    }
    const nr = ink.parentElement.getBoundingClientRect();
    const r = a.getBoundingClientRect();
    const x = r.left - nr.left + 10;
    const w = Math.max(1, r.width - 20);
    const t = "translateX(" + x.toFixed(2) + "px) scaleX(" + w.toFixed(2) + ")";
    if (!inkShown) {
      ink.classList.add("is-still");
      ink.style.transform = t;
      void ink.offsetWidth;
      ink.classList.remove("is-still");
      inkShown = true;
    } else {
      ink.style.transform = t;
    }
    ink.style.opacity = "1";
  };

  const pickActive = () => {
    if (!pairs.length) return null;
    const line = (mast ? mast.offsetHeight : 64) + window.innerHeight * 0.35;
    const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 4;
    if (atBottom) return pairs[pairs.length - 1][0];
    let current = null;
    for (const [a, s] of pairs) {
      if (s.getBoundingClientRect().top <= line) current = a;
    }
    return current;
  };

  /* ---------- experience rail ---------- */

  const xp = d.querySelector("[data-xp]");
  const xpItems = xp ? Array.from(xp.querySelectorAll(".xp__item")) : [];

  const updateRail = () => {
    if (!xp) return;
    const line = window.innerHeight * 0.55;
    const r = xp.getBoundingClientRect();
    if (r.bottom < -200 || r.top > window.innerHeight + 200) {
      xp.style.setProperty("--p", r.bottom < 0 ? "1" : "0");
      xpItems.forEach((it) => it.classList.toggle("is-past", r.bottom < 0));
      return;
    }
    const p = Math.min(1, Math.max(0, (line - r.top) / r.height));
    xp.style.setProperty("--p", p.toFixed(4));
    xpItems.forEach((it) => {
      it.classList.toggle("is-past", it.getBoundingClientRect().top + 6 <= line);
    });
  };

  let ticking = false;
  const update = () => {
    ticking = false;
    if (mast) mast.classList.toggle("is-stuck", window.scrollY > 4);
    const next = pickActive();
    if (next !== active) {
      if (active) {
        active.classList.remove("is-active");
        active.removeAttribute("aria-current");
      }
      if (next) {
        next.classList.add("is-active");
        next.setAttribute("aria-current", "true");
      }
      active = next;
      placeInk(active);
    }
    updateRail();
  };
  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    inkShown = false;
    placeInk(active);
    requestUpdate();
  });
  if (d.fonts && d.fonts.ready) {
    d.fonts.ready.then(() => {
      inkShown = false;
      placeInk(active);
    });
  }
  update();

  /* ---------- menu sheet (below 1100px) ---------- */

  const menuBtn = d.querySelector("[data-menu]");
  const sheet = d.querySelector("[data-sheet]");
  let hideTimer = 0;
  const isOpen = () => !!menuBtn && menuBtn.getAttribute("aria-expanded") === "true";

  const openMenu = () => {
    window.clearTimeout(hideTimer);
    sheet.hidden = false;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => sheet.classList.add("is-open"));
    });
    if (mast) mast.classList.add("is-open");
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "Close menu");
    const first = sheet.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  };

  const closeMenu = (returnFocus) => {
    if (!isOpen()) return;
    sheet.classList.remove("is-open");
    if (mast) mast.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Menu");
    hideTimer = window.setTimeout(() => {
      sheet.hidden = true;
    }, reduce ? 0 : 220);
    if (returnFocus) menuBtn.focus();
  };

  if (menuBtn && sheet) {
    menuBtn.addEventListener("click", () => (isOpen() ? closeMenu(false) : openMenu()));
    sheet.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeMenu(false)));
    d.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) {
        e.preventDefault();
        closeMenu(true);
      }
    });
    d.addEventListener("click", (e) => {
      if (isOpen() && !sheet.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(false);
    });
    const wide = window.matchMedia("(min-width: 68.75em)");
    const onWide = () => {
      if (wide.matches) closeMenu(false);
      inkShown = false;
      placeInk(active);
    };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
  }

  /* ---------- reveal on scroll ---------- */

  const revealEls = Array.from(d.querySelectorAll("[data-reveal]"));
  if ("IntersectionObserver" in window && !reduce && revealEls.length) {
    root.classList.add("js-reveal");
    let batch = [];
    let queued = false;
    const flush = () => {
      queued = false;
      const rects = new Map(batch.map((el) => [el, el.getBoundingClientRect()]));
      batch.sort((a, b) => rects.get(a).top - rects.get(b).top || rects.get(a).left - rects.get(b).left);
      batch.forEach((el, i) => {
        el.style.setProperty("--rd", i * 70 + "ms");
        el.classList.add("is-in");
      });
      batch = [];
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            batch.push(e.target);
            io.unobserve(e.target);
          }
        });
        if (batch.length && !queued) {
          queued = true;
          window.requestAnimationFrame(flush);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    root.classList.remove("js-reveal");
  }

  /* ---------- Fig. 1: draw-in, then a message travels the path ---------- */

  const fig = d.querySelector("[data-fig]");
  if (!fig) return;

  const arts = Array.from(fig.querySelectorAll("[data-art]"));
  const readout = fig.querySelector("[data-readout]");
  const restingText = readout ? readout.textContent : "";
  const visibleArt = () => arts.find((a) => a.getBoundingClientRect().width > 0) || null;
  let drawEnds = 0;

  const drawIn = (art) => {
    if (!art || reduce) return;
    const wide = art.classList.contains("fig__art--wide");
    const draws = Array.from(
      art.querySelectorAll(".fig-box:not(.fig-box--dash), .fig-wire path:not(.fig-head), .fig-tier rect")
    );
    const fades = Array.from(
      art.querySelectorAll("text, .fig-head, .fig-tie, .fig-dash, .fig-box--dash, .fig-chip, .fig-call")
    ).filter((el) => !(el.tagName.toLowerCase() === "text" && el.closest(".fig-call")));
    const all = draws.concat(fades);
    const keys = all.map((el) => {
      try {
        const b = el.getBBox();
        return wide ? b.x : b.y;
      } catch (e) {
        return 0;
      }
    });
    const min = Math.min.apply(null, keys);
    const max = Math.max.apply(null, keys);
    const span = Math.max(1, max - min);

    all.forEach((el, i) => {
      const isDraw = i < draws.length;
      const t = (keys[i] - min) / span;
      el.style.setProperty("--delay", Math.round(300 + 900 * t + (isDraw ? 0 : 250)) + "ms");
      if (isDraw) {
        let len = 0;
        try {
          len = el.getTotalLength();
        } catch (e) {
          len = 0;
        }
        if (len > 0) {
          el.style.setProperty("--len", (len * 1.05).toFixed(1));
          el.classList.add("fig-draw");
        }
      } else {
        el.classList.add("fig-fade");
      }
    });

    fig.classList.add("is-drawing");
    void fig.getBoundingClientRect();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => fig.classList.add("is-drawn"));
    });
    drawEnds = performance.now() + 2600;
    window.setTimeout(() => {
      fig.classList.remove("is-drawing", "is-drawn");
      all.forEach((el) => {
        el.classList.remove("fig-draw", "fig-fade");
        el.style.removeProperty("--len");
        el.style.removeProperty("--delay");
      });
    }, 2600);
  };

  drawIn(visibleArt());

  /* the travelling message */

  const OUTCOMES = ["act", "review", "act", "closed", "act", "review"];
  const LANE = { act: 1, review: 2, closed: 3 };
  const SAY = {
    act: "Handled automatically",
    review: "Sent to a person, evidence attached",
    closed: "Stopped safely, nothing sent",
  };

  let gen = 0;
  let looping = false;
  let inView = false;
  let cycle = 0;

  const shouldRun = () => inView && !d.hidden && !reduce;
  const alive = (g) => g === gen && shouldRun();

  const wait = (ms, g) =>
    new Promise((res, rej) => {
      window.setTimeout(() => (alive(g) ? res() : rej(STOP)), ms);
    });

  const say = (text) => {
    if (readout) readout.textContent = text;
  };

  const mark = (sel, cls, on) => {
    arts.forEach((a) => a.querySelectorAll(sel).forEach((el) => el.classList.toggle(cls, on)));
  };
  const node = (id) => mark('[data-node="' + id + '"]', "is-hot", true);
  const tier = (n, cls) => mark('[data-tier="' + n + '"]', cls, true);
  const wire = (id) => mark('[data-wire="' + id + '"]', "is-hot", true);

  const resetFig = () => {
    arts.forEach((a) => {
      a.querySelectorAll(".is-hot, .is-fail").forEach((el) => el.classList.remove("is-hot", "is-fail"));
      const tk = a.querySelector("[data-token]");
      if (tk) tk.classList.remove("is-on");
    });
    say(restingText);
  };

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const travel = (art, ids, g) =>
    new Promise((res, rej) => {
      const paths = ids
        .map((id) => art.querySelector('[data-wire="' + id + '"] path:not(.fig-head)'))
        .filter(Boolean);
      const token = art.querySelector("[data-token]");
      if (!paths.length || !token) return res();
      ids.forEach(wire);
      const lens = paths.map((p) => p.getTotalLength());
      const total = lens.reduce((s, l) => s + l, 0);
      const dur = Math.max(300, total * 2.6);
      const t0 = performance.now();
      const step = (now) => {
        if (!alive(g)) return rej(STOP);
        const t = Math.min(1, Math.max(0, (now - t0) / dur));
        let dist = easeInOut(t) * total;
        let i = 0;
        while (i < paths.length - 1 && dist > lens[i]) {
          dist -= lens[i];
          i += 1;
        }
        const pt = paths[i].getPointAtLength(Math.min(dist, lens[i]));
        token.setAttribute("cx", pt.x.toFixed(2));
        token.setAttribute("cy", pt.y.toFixed(2));
        if (t < 1) window.requestAnimationFrame(step);
        else res();
      };
      window.requestAnimationFrame(step);
    });

  const placeToken = (art, id) => {
    const p = art.querySelector('[data-wire="' + id + '"] path:not(.fig-head)');
    const token = art.querySelector("[data-token]");
    if (!p || !token) return;
    const pt = p.getPointAtLength(0);
    token.setAttribute("cx", pt.x.toFixed(2));
    token.setAttribute("cy", pt.y.toFixed(2));
    token.classList.add("is-on");
  };

  const route = (art, lane) => {
    if (art.classList.contains("fig__art--wide")) return ["t", "b" + lane];
    const r = ["t"];
    if (lane >= 2) r.push("t2");
    if (lane >= 3) r.push("t3");
    r.push("b" + lane);
    return r;
  };

  const runCycle = async (g) => {
    const k = cycle % OUTCOMES.length;
    cycle += 1;
    const outcome = OUTCOMES[k];
    const fallback = k === 2;
    const art = visibleArt();
    if (!art) throw STOP;

    placeToken(art, "c1");
    node("n1");
    say("Message received");
    await wait(450, g);

    await travel(art, ["c1"], g);
    node("n2");
    say("Reading the whole conversation");
    await wait(650, g);

    await travel(art, ["c2"], g);
    node("n3");
    tier(1, "is-hot");
    say("Asking the main model");
    await wait(750, g);

    if (fallback) {
      mark('[data-tier="1"]', "is-hot", false);
      tier(1, "is-fail");
      say("No answer, trying the backup");
      await wait(750, g);
      tier(2, "is-hot");
      say("Backup model answered");
      await wait(750, g);
    }

    await travel(art, ["c3"], g);
    node("n4");
    say("Checking the guardrails");
    await wait(650, g);

    await travel(art, route(art, LANE[outcome]), g);
    node(outcome);
    say(SAY[outcome]);
    await wait(1800, g);

    resetFig();
    await wait(900, g);
  };

  const loop = async () => {
    const g = ++gen;
    looping = true;
    fig.classList.add("is-live");
    try {
      await wait(Math.max(400, drawEnds - performance.now()), g);
      for (;;) await runCycle(g);
    } catch (e) {
      if (g === gen) {
        looping = false;
        fig.classList.remove("is-live");
        resetFig();
      }
    }
  };

  const sync = () => {
    if (shouldRun()) {
      if (!looping) loop();
    } else if (looping) {
      gen += 1;
      looping = false;
      fig.classList.remove("is-live");
      resetFig();
    }
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        sync();
      },
      { threshold: 0.3 }
    ).observe(fig);
  }
  d.addEventListener("visibilitychange", sync);
  const onReduce = () => {
    reduce = mqReduce.matches;
    sync();
  };
  if (mqReduce.addEventListener) mqReduce.addEventListener("change", onReduce);
})();
