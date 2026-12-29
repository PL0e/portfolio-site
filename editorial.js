(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Manila" });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.siteLenis = lenis;
    const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      const target = id === "#top" ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      const inArticle = target !== 0 && target.closest(".post__body");
      const hdr = document.querySelector(".hdr");
      lenis.scrollTo(target, { offset: id === "#top" ? 0 : inArticle ? -((hdr ? hdr.offsetHeight : 0) + 24) : -20 });
      history.pushState(null, "", id);
    });
  }

  const splitWords = root => {
    let wi = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "w";
            const inner = document.createElement("span"); inner.textContent = part;
            inner.style.setProperty("--wi", wi++);
            w.append(inner); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && !child.classList.contains("count")) {
          walk(child);
        }
      });
    };
    walk(root);
  };
  const splits = document.querySelectorAll("[data-split]");
  if (!reduce) splits.forEach(splitWords);

  const items = document.querySelectorAll(".reveal, [data-split], .hero__title");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(el => io.observe(el));
  }

  const counters = document.querySelectorAll("[data-count]");
  if (!reduce && "IntersectionObserver" in window) {
    const co = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, end = +el.dataset.count, t0 = performance.now();
        const step = now => {
          const p = Math.min((now - t0) / 1100, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        co.unobserve(el);
      });
    }, { threshold: .6 });
    counters.forEach(el => co.observe(el));
  }

  const peek = document.querySelector(".peek");
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (peek && canHover && !reduce) {
    const img = peek.querySelector("img");
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (x - cx) * .18; cy += (y - cy) * .18;
      peek.style.transform = `translate(${cx + 24}px, ${cy - 100}px)`;
      raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll(".work").forEach(li => {
      if (!li.dataset.img) return;
      li.addEventListener("mouseenter", () => {
        img.src = li.dataset.img;
        peek.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(loop);
      });
      li.addEventListener("mouseleave", () => {
        peek.classList.remove("is-on");
        cancelAnimationFrame(raf); raf = 0;
      });
    });
    addEventListener("mousemove", e => { x = e.clientX; y = e.clientY; }, { passive: true });
  }

  const stack = document.querySelector(".stack__inner");
  if (stack && canHover && !reduce) {
    addEventListener("mousemove", e => {
      if (scrollY > innerHeight) return;
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      stack.style.setProperty("--rx", `${24 - ny * 10}deg`);
      stack.style.setProperty("--rz", `${-30 + nx * 10}deg`);
    }, { passive: true });
  }

  if (!reduce && canHover) {
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/[]_";
    document.querySelectorAll(".hdr__nav a, .bracket, .stage__scroll").forEach(el => {
      const original = el.textContent;
      let frame = 0, id = 0;
      el.addEventListener("mouseenter", () => {
        cancelAnimationFrame(id); frame = 0;
        const run = () => {
          const done = Math.floor(frame / 2);
          el.textContent = [...original].map((ch, i) =>
            i < done || ch === " " ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]).join("");
          frame++;
          if (done < original.length) id = requestAnimationFrame(run);
          else el.textContent = original;
        };
        run();
      });
    });
  }

  const form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const subject = `Portfolio inquiry from ${d.get("name")}`;
      const body = `${d.get("message")}\n\n— ${d.get("name")} (${d.get("email")})`;
      location.href = `mailto:glendellsara@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();

(() => {
  const tabs = [...document.querySelectorAll('.auto__tabs [role="tab"]')];
  if (!tabs.length) return;
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", e => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
      if (e.key === "Home") { e.preventDefault(); select(tabs[0], true); }
      if (e.key === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  document.querySelectorAll(".ap__gallery").forEach(g => {
    const main = g.querySelector(".ap__main img");
    g.querySelectorAll(".ap__thumbs button").forEach(b => b.addEventListener("click", () => {
      g.querySelectorAll(".ap__thumbs button").forEach(x => x.classList.toggle("is-on", x === b));
      main.classList.add("is-swapping");
      setTimeout(() => { main.src = b.dataset.src; main.alt = b.dataset.alt; main.closest("a").href = b.dataset.src; main.classList.remove("is-swapping"); }, 180);
    }));
  });
})();

(() => {
  const vids = document.querySelectorAll(".ap__video video");
  if (!vids.length) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sync = () => vids.forEach(v => {
    const shown = !v.closest(".ap").hidden;
    if (shown && !reduce) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    if (reduce) v.controls = true;
  });
  document.querySelectorAll('.auto__tabs [role="tab"]').forEach(t => t.addEventListener("click", () => setTimeout(sync, 0)));
  document.querySelector(".auto__tabs").addEventListener("keydown", () => setTimeout(sync, 0));
  sync();
})();
