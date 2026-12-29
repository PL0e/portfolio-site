/* Motion section: curved 3D wall of motion work + accessible lightbox.
   Lazy: nothing heavy runs until the section is near the viewport. */
(() => {
  const section = document.getElementById("motion");
  if (!section) return;
  const wall = section.querySelector("[data-mwall]");
  const ring = wall.querySelector(".mwall__ring");
  const cards = [...ring.querySelectorAll(".mo-card")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 759px)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- Lightbox ---------- */
  const box = section.querySelector("[data-mbox]");
  const media = box.querySelector(".mbox__media");
  const boxTitle = box.querySelector(".mbox__title");
  const boxCap = box.querySelector(".mbox__cap");
  let opener = null;

  const lockScroll = on => {
    const l = window.siteLenis;
    if (l) on ? l.stop() : l.start();
    document.documentElement.style.overflow = on ? "hidden" : "";
  };

  const openBox = card => {
    opener = card;
    media.textContent = "";
    if (card.dataset.full) {
      const v = document.createElement("video");
      v.src = card.dataset.full;
      v.controls = true;
      v.playsInline = true;
      v.preload = "auto";
      v.poster = card.querySelector("img").src;
      v.setAttribute("aria-label", card.dataset.title);
      if (!reduce.matches) v.autoplay = true;
      media.append(v);
    } else {
      const img = document.createElement("img");
      const thumb = card.querySelector("img");
      img.src = card.dataset.still;
      img.alt = thumb.alt;
      media.append(img);
    }
    boxTitle.textContent = card.dataset.title;
    boxCap.textContent = card.dataset.cap;
    pauseAll();
    lockScroll(true);
    box.showModal();
    box.querySelector("[data-mbox-close]").focus();
  };

  const closeBox = () => { if (box.open) box.close(); };
  box.addEventListener("close", () => {
    const v = media.querySelector("video");
    if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
    media.textContent = "";
    lockScroll(false);
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
    kick();
  });
  box.querySelector("[data-mbox-close]").addEventListener("click", closeBox);
  box.addEventListener("click", e => { if (e.target === box) closeBox(); });
  /* Keep Tab inside the dialog (native modal already makes the page inert; this also loops focus). */
  box.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const f = [...box.querySelectorAll("button, video[controls], [href], [tabindex]:not([tabindex='-1'])")];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* Buttons fire click on Enter/Space; a drag on the wall should not open the box. */
  let dragged = false;
  cards.forEach(c => c.addEventListener("click", () => { if (!dragged) openBox(c); }));

  /* ---------- Loop videos ---------- */
  const vids = new Map();
  const ensureVideo = card => {
    if (!card.dataset.loop) return null;
    let v = vids.get(card);
    if (v) return v;
    v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.tabIndex = -1;
    v.poster = card.querySelector("img").getAttribute("src");
    v.src = card.dataset.loop;
    v.addEventListener("playing", () => v.classList.add("is-on"));
    card.querySelector("img").after(v);
    vids.set(card, v);
    return v;
  };
  const play = card => {
    if (reduce.matches || box.open) return;
    const v = ensureVideo(card);
    if (v && v.paused) v.play().catch(() => {});
  };
  const pause = card => { const v = vids.get(card); if (v && !v.paused) v.pause(); };
  const pauseAll = () => cards.forEach(pause);

  /* ---------- Modes ---------- */
  let inView = false, started = false, mode = "";
  let cardIO = null;

  /* Flat modes (mobile strip / reduced-motion grid): play what is on screen. */
  const startFlat = () => {
    if (reduce.matches || !("IntersectionObserver" in window)) return;
    cardIO = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting && inView) play(e.target); else pause(e.target);
    }), { threshold: .55 });
    cards.forEach(c => cardIO.observe(c));
  };
  const stopFlat = () => { if (cardIO) { cardIO.disconnect(); cardIO = null; } };

  /* 3D wall */
  let layout = null, raf = 0, last = 0, t = 0;
  let phi = 0, speed = 0, targetSpeed = 0;
  let px = 0, py = 0, cpx = 0, cpy = 0, scrollP = 0, cScroll = 0;
  let focusCard = null;
  const BASE_SPEED = 2.2; // degrees per second

  const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  const measure = () => {
    const H = wall.clientHeight;
    const wT = Math.round(H * 0.33);
    const gap = Math.round(wT * 0.1);
    const R = wT * 5.4, C = wT * 3.3, P = wT * 5;
    wall.style.perspective = P + "px";
    const cols = new Map();
    cards.forEach(c => {
      const k = c.dataset.col;
      if (!cols.has(k)) cols.set(k, []);
      cols.get(k).push(c);
    });
    const colList = [...cols.values()].map((list, ci) => {
      const wide = list.some(c => c.dataset.shape === "wide");
      const w = wide ? Math.round(wT * 1.75) : wT;
      const items = list.map(c => {
        const [a, b] = c.style.getPropertyValue("--ar").split("/").map(Number);
        const cw = c.dataset.shape === "square" && !wide ? Math.round(w * 0.92) : w;
        return { c, w: cw, h: Math.round(cw * b / a) };
      });
      const total = items.reduce((s, it) => s + it.h, 0) + gap * (items.length - 1);
      const stagger = (ci % 2 ? 1 : -1) * wT * 0.14 + (hash(ci) - .5) * wT * 0.1;
      let y = -total / 2 + stagger;
      items.forEach((it, k) => {
        it.y = y + it.h / 2; y += it.h + gap;
        it.dz = (hash(ci * 7 + k) - .5) * wT * 0.45;
        it.bob = hash(ci * 3 + k + 1) * Math.PI * 2;
        it.c.style.width = it.w + "px";
        it.c.style.height = it.h + "px";
        it.c.style.marginLeft = -it.w / 2 + "px";
        it.c.style.marginTop = -it.h / 2 + "px";
      });
      return { w, items };
    });
    let arc = 0;
    colList.forEach(col => { col.arc = arc + col.w / 2; arc += col.w + gap * 2.2; });
    const span = arc / R * 180 / Math.PI;
    colList.forEach(col => { col.theta = col.arc / R * 180 / Math.PI - span / 2; });
    layout = { cols: colList, R, C, span, wT };
  };

  const wrap = (a, span) => { a = (a + span / 2) % span; if (a < 0) a += span; return a - span / 2; };

  const frame = now => {
    raf = 0;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now; t += dt;
    speed += (targetSpeed - speed) * Math.min(1, dt * 2.5);

    if (focusCard) {
      const col = layout.cols.find(c => c.items.some(it => it.c === focusCard));
      const want = wrap(-col.theta - phi, layout.span);
      phi += want * Math.min(1, dt * 5);
    } else {
      phi += speed * dt;
    }
    phi = wrap(phi, layout.span);

    cpx += (px - cpx) * Math.min(1, dt * 3);
    cpy += (py - cpy) * Math.min(1, dt * 3);
    cScroll += (scrollP - cScroll) * Math.min(1, dt * 4);

    const yaw = phi - cpx * 7 + cScroll * 10;
    ring.style.transform = `rotateX(${(cpy * 4 - cScroll * 3).toFixed(3)}deg)`;

    const { R, C, span, wT } = layout;
    const rad = Math.PI / 180;
    layout.cols.forEach(col => {
      const a = wrap(col.theta + yaw, span);
      const abs = Math.abs(a);
      const op = Math.max(0, Math.min(1, (52 - abs) / 10));
      const x = R * Math.sin(a * rad), z = C - R * Math.cos(a * rad);
      col.items.forEach(it => {
        const s = it.c.style;
        if (op <= 0) {
          if (s.visibility !== "hidden") { s.visibility = "hidden"; pause(it.c); }
          return;
        }
        s.visibility = "";
        s.opacity = op.toFixed(3);
        const y = it.y + Math.sin(t * .6 + it.bob) * wT * 0.025;
        s.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-a).toFixed(2)}deg) translateZ(${it.dz.toFixed(1)}px)`;
        if (abs < 30 && inView) play(it.c); else pause(it.c);
      });
    });
    if (inView) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (mode === "3d" && inView && !raf && !box.open) { last = 0; raf = requestAnimationFrame(frame); } };

  const onMove = e => {
    const r = wall.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - .5;
    py = (e.clientY - r.top) / r.height - .5;
  };
  const onScroll = () => {
    const r = section.getBoundingClientRect();
    const mid = r.top + r.height / 2 - innerHeight / 2;
    scrollP = Math.max(-1, Math.min(1, mid / innerHeight));
  };

  /* Touch / pen drag to spin the wall on tablets and wide touch screens. */
  let dragX = null, dragPhi = 0;
  wall.addEventListener("pointerdown", e => {
    if (mode !== "3d" || e.pointerType === "mouse") return;
    dragX = e.clientX; dragPhi = phi; dragged = false;
  });
  wall.addEventListener("pointermove", e => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    if (Math.abs(dx) > 8) dragged = true;
    phi = dragPhi + dx * 0.06;
  });
  const endDrag = () => { dragX = null; setTimeout(() => { dragged = false; }, 0); };
  wall.addEventListener("pointerup", endDrag);
  wall.addEventListener("pointercancel", endDrag);

  const enter3d = () => {
    wall.classList.add("is-3d");
    measure();
    targetSpeed = BASE_SPEED;
    if (fine.matches) {
      wall.addEventListener("mousemove", onMove, { passive: true });
      wall.addEventListener("mouseenter", () => { targetSpeed = BASE_SPEED * 0.2; });
      wall.addEventListener("mouseleave", () => { targetSpeed = BASE_SPEED; px = 0; py = 0; });
    }
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    kick();
  };
  const leave3d = () => {
    wall.classList.remove("is-3d");
    cancelAnimationFrame(raf); raf = 0;
    removeEventListener("scroll", onScroll);
    ring.style.transform = "";
    cards.forEach(c => { ["transform", "opacity", "visibility", "width", "height", "marginLeft", "marginTop"].forEach(p => { c.style[p] = ""; }); });
  };

  cards.forEach(c => {
    c.addEventListener("focus", () => { if (mode === "3d" && c.matches(":focus-visible")) { focusCard = c; kick(); } });
    c.addEventListener("blur", () => { if (focusCard === c) focusCard = null; });
  });

  const pickMode = () => {
    const next = reduce.matches ? "static" : narrow.matches ? "strip" : "3d";
    if (next === mode) return;
    if (mode === "3d") leave3d(); else stopFlat();
    pauseAll();
    mode = next;
    if (mode === "3d") enter3d(); else startFlat();
  };

  let resizeId = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeId);
    resizeId = setTimeout(() => { pickMode(); if (mode === "3d") measure(); }, 150);
  });
  [reduce, narrow].forEach(mq => mq.addEventListener && mq.addEventListener("change", pickMode));

  const start = () => {
    if (started) return;
    started = true;
    pickMode();
  };

  if (!("IntersectionObserver" in window)) { inView = true; start(); return; }
  /* Lazy init when near the viewport, then track visibility to pause everything offscreen. */
  new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) start();
  }, { rootMargin: "600px 0px" }).observe(section);
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    if (!started) return;
    if (inView) {
      kick();
      if (cardIO) cards.forEach(c => { cardIO.unobserve(c); cardIO.observe(c); });
    } else {
      pauseAll();
    }
  }, { threshold: 0 }).observe(wall);
})();
