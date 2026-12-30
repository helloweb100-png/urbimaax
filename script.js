/* ==========================================================================
   URBIMAAX · motor de animación (vanilla + anime.js 3.2.2 opcional)
   Principio: el contenido es visible por defecto; la animación solo lo mejora.
   ========================================================================== */
"use strict";

/* Número de WhatsApp: único lugar donde vive (formato internacional sin +). */
const WHATSAPP_NUMERO = "522299502770";

const root = document.documentElement;
root.classList.add("js");

const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = window.matchMedia("(pointer: fine)").matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const safe = (fn) => { try { fn(); } catch (e) { console.warn("[urbimaax]", e); } };
const waUrl = (t) => "https://wa.me/" + WHATSAPP_NUMERO + "?text=" + encodeURIComponent(t);

/* Lista de tareas que se ejecutan en cada cuadro de scroll/resize */
const onFrame = [];
let ticking = false;
function requestTick() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    onFrame.forEach((fn) => safe(fn));
  });
}
addEventListener("scroll", requestTick, { passive: true });
addEventListener("resize", requestTick);

/* ---------- WhatsApp ---------- */
safe(() => {
  const els = $$("[data-wa]");
  if (!WHATSAPP_NUMERO) {
    els.forEach((e) => (e.hidden = true));
    const f = $("#form"); if (f) f.hidden = true;
    return;
  }
  els.forEach((e) => {
    e.href = waUrl(e.dataset.wa);
    e.target = "_blank";
    e.rel = "noopener";
  });
});

/* ---------- Cargador ---------- */
safe(() => {
  const cg = $("#cargador");
  if (!cg) { root.classList.add("listo"); return; }
  const num = $("#cg-num");
  const dur = REDUCE ? 450 : 1500;
  const setN = (v) => { if (num) num.textContent = String(Math.round(v)); };
  if (window.anime) {
    const o = { v: 0 };
    window.anime({ targets: o, v: 100, duration: dur, easing: "linear", update: () => setN(o.v) });
  } else {
    const t0 = performance.now();
    (function step(t) {
      const p = clamp((t - t0) / dur);
      setN(p * 100);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  let done = false;
  const salir = () => {
    if (done) return; done = true;
    cg.classList.add("salir");
    root.classList.add("listo");
    setTimeout(() => cg.remove(), 800);
  };
  setTimeout(salir, REDUCE ? 600 : 1600);
  addEventListener("load", () => setTimeout(salir, REDUCE ? 100 : 1700));
});

/* ---------- Encabezado, menú, progreso ---------- */
safe(() => {
  const hd = $("#hd"), burger = $("#burger"), menu = $("#menu");
  const bar = $(".bar-prog");
  const side = $$(".side svg");
  let lastY = scrollY, open = false;
  const setMenu = (v) => {
    open = v;
    menu.classList.toggle("open", v);
    menu.setAttribute("aria-hidden", String(!v));
    burger.setAttribute("aria-expanded", String(v));
    burger.setAttribute("aria-label", v ? "Cerrar menú" : "Abrir menú");
    document.body.style.overflow = v ? "hidden" : "";
    if (v) hd.classList.remove("oculto");
  };
  burger.addEventListener("click", () => setMenu(!open));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && open) setMenu(false); });
  addEventListener("resize", () => { if (innerWidth >= 1024 && open) setMenu(false); });

  onFrame.push(() => {
    const y = scrollY;
    hd.classList.toggle("peq", y > 80);
    if (!open) {
      if (y > lastY + 6 && y > 400) hd.classList.add("oculto");
      else if (y < lastY - 4 || y <= 400) hd.classList.remove("oculto");
    }
    lastY = y;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const p = clamp(y / max);
    root.style.setProperty("--p", p.toFixed(4));
    side.forEach((s, i) => s.style.setProperty("--f", clamp(p * 3 - i).toFixed(3)));
  });
});

/* ---------- Revelado de elementos (con respaldo por geometría) ---------- */
let revealGeo = () => {};
safe(() => {
  $$("[data-stagger]").forEach((g) => Array.from(g.children).forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".rv[data-i]").forEach((el) => el.style.setProperty("--i", el.dataset.i));
  let pend = $$(".rv");
  const show = (el) => el.classList.add("on");
  if (REDUCE || !("IntersectionObserver" in window)) {
    pend.forEach(show); pend = [];
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    pend.forEach((el) => io.observe(el));
  }
  revealGeo = () => {
    if (!pend.length) return;
    const vh = innerHeight;
    pend = pend.filter((el) => {
      if (el.classList.contains("on")) return false;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) { show(el); return false; }
      return true;
    });
  };
  onFrame.push(() => revealGeo());
  addEventListener("load", () => setTimeout(() => { revealGeo(); }, 2000));
  setTimeout(revealGeo, 2600);
  revealGeo();
});

/* ---------- Hero: trama halftone viva + chevrones partícula ---------- */
safe(() => {
  const cv = $("#hero-cv"), hero = $("#inicio"), stage = $("#stage");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const P = [
    new Path2D("M203 28 L340 148 L340 232 L203 118 L62 236 L62 148 Z"),
    new Path2D("M203 118 L372 266 L372 372 L203 228 L28 378 L28 266 Z"),
    new Path2D("M203 252 L340 370 L340 454 L203 340 L62 462 L62 370 Z")
  ];
  const cols = ["#7B3FE4", "#B472EA", "#19D3E8"];
  let w = 0, h = 0, step = 26, parts = [], mx = -999, my = -999, vis = true, t = 0, last = 0, raf = 0;
  const mk = (init) => ({
    x: Math.random() * w, y: init ? Math.random() * h : h + 30,
    s: 6 + Math.random() * 12, v: 18 + Math.random() * 32,
    a: 0.15 + Math.random() * 0.4, k: Math.floor(Math.random() * 3)
  });
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    step = w < 700 ? 26 : 20;
    const n = w < 700 ? 8 : 18;
    parts = Array.from({ length: n }, () => mk(true));
  }
  function draw(dt) {
    t += dt;
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(123,63,228,.38)");
    g.addColorStop(1, "rgba(25,211,232,.38)");
    ctx.fillStyle = g;
    const base = step * 0.34;
    ctx.beginPath();
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const f = (Math.sin(x * 0.011 + t) + Math.sin(y * 0.013 - t * 0.8) + 2) / 4;
        let r = base * (0.2 + 0.8 * f);
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < 25600) r += base * 0.9 * (1 - Math.sqrt(d2) / 160);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 6.2832);
      }
    }
    ctx.fill();
    parts.forEach((p) => {
      p.y -= p.v * dt;
      if (p.y < -60) Object.assign(p, mk(false), { x: Math.random() * w });
      ctx.save();
      ctx.globalAlpha = p.a;
      ctx.translate(p.x - p.s / 2, p.y);
      ctx.scale(p.s / 400, p.s / 400);
      ctx.fillStyle = cols[p.k];
      ctx.fill(P[p.k]);
      ctx.restore();
    });
  }
  function loop(now) {
    raf = 0;
    if (!vis || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    draw(dt);
    if (!FINE && stage) {
      stage.style.setProperty("--mx", Math.sin(t * 0.6).toFixed(3));
      stage.style.setProperty("--my", (Math.cos(t * 0.5) * 0.6).toFixed(3));
    }
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf && !REDUCE) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  size();
  draw(0);
  if (REDUCE) { addEventListener("resize", () => { size(); draw(0); }); return; }
  addEventListener("resize", size);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) start(); }, { threshold: 0 }).observe(hero);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
  if (FINE) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (stage) {
        stage.style.setProperty("--mx", (((e.clientX / innerWidth) - 0.5) * 2).toFixed(3));
        stage.style.setProperty("--my", (((e.clientY / innerHeight) - 0.5) * 2).toFixed(3));
      }
    });
    hero.addEventListener("pointerleave", () => { mx = my = -999; });
  }
});

/* ---------- Manifiesto: palabra por palabra ---------- */
safe(() => {
  const sec = $("#manifiesto"), tx = $("#mani-tx");
  if (!sec || !tx) return;
  function walk(node, key) {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((s) => {
          if (!s) return;
          if (/^\s+$/.test(s)) frag.append(" ");
          else {
            const sp = document.createElement("span");
            sp.className = "wd" + (key ? " k" : "");
            sp.textContent = s;
            frag.append(sp);
          }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n, key || n.hasAttribute("data-k"));
    });
  }
  walk(tx, false);
  const words = $$(".wd", tx), N = words.length;
  const st = $(".mani-st");
  const tintas = $("#tintas");
  let lp = -1;
  onFrame.push(() => {
    const r = sec.getBoundingClientRect();
    let p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    if (r.bottom < innerHeight * 0.5) p = 1;
    if (REDUCE) p = 1;
    if (Math.abs(p - lp) < 0.002 && p !== 1 && p !== 0) return;
    lp = p;
    words.forEach((el, i) => {
      const wp = clamp((p * (N + 8) - i) / 8);
      el.style.opacity = (0.16 + 0.84 * wp).toFixed(3);
    });
    if (st) {
      [1, 2, 3].forEach((k) => st.style.setProperty("--f" + k, clamp(p * 3 - (k - 1)).toFixed(3)));
      if (tintas) tintas.textContent = String(Math.min(3, Math.floor(p * 3 + 0.02)));
    }
  });
});

/* ---------- Servicios: carril horizontal fijado + inclinación 3D ---------- */
safe(() => {
  const sec = $("#servicios"), track = $("#srv-track");
  if (!sec || !track) return;
  const bar = $(".srv-bar"), nTxt = $("#srv-n");
  let pinned = false, dist = 0;
  function setup() {
    const want = !REDUCE && innerWidth >= 1024 && innerHeight >= 620;
    if (want) {
      sec.classList.add("pinned");
      track.style.transform = "";
      dist = Math.max(0, track.scrollWidth - innerWidth);
      sec.style.height = (innerHeight + dist) + "px";
    } else {
      sec.classList.remove("pinned");
      sec.style.height = "";
      track.style.transform = "";
    }
    pinned = want;
  }
  setup();
  addEventListener("resize", setup);
  addEventListener("load", () => { setup(); requestTick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { setup(); requestTick(); });
  onFrame.push(() => {
    if (!pinned) return;
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    track.style.transform = "translate3d(" + (-p * dist).toFixed(1) + "px,0,0)";
    if (bar) bar.style.setProperty("--sx", (p * 100).toFixed(1) + "%");
    if (nTxt) nTxt.textContent = String(Math.min(6, Math.floor(p * 6) + 1)).padStart(2, "0");
  });
  if (!pinned) {
    track.addEventListener("scroll", () => {
      const c = track.children[0];
      if (!c || !nTxt) return;
      const i = Math.round(track.scrollLeft / (c.offsetWidth + 16));
      nTxt.textContent = String(clamp(i + 1, 1, 6)).padStart(2, "0");
    }, { passive: true });
  }
  if (FINE && !REDUCE) {
    $$(".tilt", sec).forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", ((px - 0.5) * 16).toFixed(2) + "deg");
        c.style.setProperty("--rx", ((0.5 - py) * 16).toFixed(2) + "deg");
        c.style.setProperty("--lx", (px * 100).toFixed(1) + "%");
        c.style.setProperty("--ly", (py * 100).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", () => {
        c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg");
      });
    });
  }
});

/* ---------- Proceso: pasos que cambian el pliego ---------- */
safe(() => {
  const pst = $("#pst"), pasos = $$(".paso");
  if (!pst || !pasos.length) return;
  const tag = $("#pst-n");
  let cur = 0;
  const set = (n) => {
    if (n === cur) return;
    cur = n;
    pst.dataset.paso = String(n);
    if (tag) tag.textContent = String(n).padStart(2, "0");
    pasos.forEach((p) => p.classList.toggle("act", Number(p.dataset.p) === n));
  };
  set(1);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) set(Number(e.target.dataset.p)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    pasos.forEach((p) => io.observe(p));
  }
  onFrame.push(() => {
    const first = pasos[0].getBoundingClientRect();
    const last = pasos[pasos.length - 1].getBoundingClientRect();
    if (first.top > innerHeight || last.bottom < 0) return;
    const mid = innerHeight / 2;
    let best = 0, bd = Infinity;
    pasos.forEach((p, i) => {
      const r = p.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    set(best + 1);
  });
});

/* ---------- Antes / Después ---------- */
safe(() => {
  const ba = $("#ba"), hd = $("#ba-h");
  if (!ba || !hd) return;
  let x = 50, dragging = false, lastUp = -9999, inView = true;
  const set = (v) => {
    x = clamp(v, 0, 100);
    ba.style.setProperty("--x", x.toFixed(2) + "%");
    hd.setAttribute("aria-valuenow", String(Math.round(x)));
  };
  const fromEvent = (e) => { const r = ba.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  ba.addEventListener("pointerdown", (e) => {
    dragging = true; lastUp = performance.now() + 1e9;
    try { ba.setPointerCapture(e.pointerId); } catch (_) {}
    fromEvent(e);
  });
  ba.addEventListener("pointermove", (e) => { if (dragging) fromEvent(e); });
  const up = () => { if (dragging) { dragging = false; lastUp = performance.now(); } };
  ba.addEventListener("pointerup", up);
  ba.addEventListener("pointercancel", up);
  hd.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight" || k === "Home" || k === "End") {
      e.preventDefault();
      lastUp = performance.now();
      if (k === "ArrowLeft") set(x - 5);
      else if (k === "ArrowRight") set(x + 5);
      else set(k === "Home" ? 0 : 100);
    }
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { inView = e[0].isIntersecting; }, { threshold: 0.1 }).observe(ba);
  }
  if (REDUCE) return;
  const t0 = performance.now();
  (function loop(now) {
    if (inView && !dragging && now - lastUp > 5000) {
      set(50 + 30 * Math.sin(((now - t0) / 7000) * Math.PI * 2));
    }
    requestAnimationFrame(loop);
  })(t0);
});

/* ---------- Marquesinas con velocidad ligada al scroll ---------- */
safe(() => {
  if (REDUCE) return;
  const rows = $$(".mq").map((el) => ({
    el, t: $(".mq-t", el), dir: Number(el.dataset.dir) || -1, x: 0, half: 0, vis: false
  }));
  if (!rows.length) return;
  const measure = () => rows.forEach((r) => { r.half = r.t.scrollWidth / 2; });
  measure();
  addEventListener("resize", measure);
  addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const r = rows.find((q) => q.el === e.target); if (r) r.vis = e.isIntersecting;
    }));
    rows.forEach((r) => io.observe(r.el));
  } else rows.forEach((r) => (r.vis = true));
  rows.forEach((r) => r.el.classList.add("js-mq"));
  let lastY = scrollY, vel = 0, dirS = 1, lt = performance.now();
  (function loop(now) {
    const dt = Math.min(0.05, (now - lt) / 1000); lt = now;
    const dy = scrollY - lastY; lastY = scrollY;
    vel = lerp(vel, Math.abs(dy), 0.12);
    if (dy > 0) dirS = 1; else if (dy < 0) dirS = -1;
    rows.forEach((r) => {
      if (!r.vis || !r.half) return;
      r.x += r.dir * dirS * (60 * dt + vel * 0.7) * -1 * -1;
      if (r.x <= -r.half) r.x += r.half;
      if (r.x > 0) r.x -= r.half;
      r.t.style.transform = "translate3d(" + r.x.toFixed(1) + "px,0,0)";
    });
    requestAnimationFrame(loop);
  })(lt);
});

/* ---------- Cobertura: trazo de costa + chevrones viajeros ---------- */
safe(() => {
  const sec = $("#cobertura"), path = $("#cv-path");
  if (!sec || !path || !path.getTotalLength) return;
  const L = path.getTotalLength();
  path.style.strokeDasharray = String(L);
  $$("#cv-nodes .nd").forEach((n) => {
    const pt = path.getPointAtLength(L * Number(n.dataset.f));
    n.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
  });
  const trs = $$("#cv-trv .tr");
  let prog = 0, vis = false;
  const draw = () => { path.style.strokeDashoffset = String(L * (1 - prog)); };
  draw();
  onFrame.push(() => {
    const r = sec.getBoundingClientRect();
    prog = REDUCE ? 1 : clamp((innerHeight - r.top) / (innerHeight * 1.05));
    draw();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { threshold: 0 }).observe(sec);
  } else vis = true;
  if (REDUCE) return;
  (function loop(now) {
    if (vis) {
      trs.forEach((t, i) => {
        const f = ((now / 9000) + i / trs.length) % 1;
        const pt = path.getPointAtLength(L * f);
        t.setAttribute("transform", "translate(" + (pt.x - 9).toFixed(1) + " " + (pt.y - 11).toFixed(1) + ")");
        const env = Math.sin(f * Math.PI);
        t.style.opacity = f <= prog ? (0.25 + 0.75 * env).toFixed(2) : "0";
      });
    }
    requestAnimationFrame(loop);
  })(performance.now());
});

/* ---------- Bento: foco de luz que sigue al puntero ---------- */
safe(() => {
  if (!FINE) return;
  $$(".bt").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--x", (e.clientX - r.left) + "px");
    c.style.setProperty("--y", (e.clientY - r.top) + "px");
  }));
});

/* ---------- Volante 3D, parallax de contacto y relleno del pie ---------- */
safe(() => {
  const fl = $("#volante"), card = $(".fl-card"), st = $(".fl-st");
  const ct = $("#contacto"), ctch = $(".ct-ch");
  const ft = $("#footer"), word = $("#ft-word");
  const vh = () => innerHeight;
  onFrame.push(() => {
    if (fl && card) {
      const r = fl.getBoundingClientRect();
      const p = clamp((vh() - r.top) / (vh() + r.height));
      let ry, rx;
      if (REDUCE) { ry = 0; rx = 0; }
      else {
        ry = p < 0.5 ? -28 * (1 - p / 0.5) : 10 * ((p - 0.5) / 0.5);
        rx = 8 * (1 - clamp(p / 0.5));
      }
      card.style.setProperty("--ry", ry.toFixed(2) + "deg");
      card.style.setProperty("--rx", rx.toFixed(2) + "deg");
      if (st && r.top < vh() * 0.8) st.classList.add("on");
    }
    if (ct && ctch && !REDUCE) {
      const r = ct.getBoundingClientRect();
      const p = clamp((vh() - r.top) / (vh() + r.height));
      ctch.style.setProperty("--ty", ((0.5 - p) * 160).toFixed(1) + "px");
    }
    if (ft && word) {
      const r = ft.getBoundingClientRect();
      const p = REDUCE ? 1 : clamp((vh() - r.top) / (r.height * 0.9));
      word.style.setProperty("--pp", (p * 100).toFixed(1) + "%");
    }
  });
});

/* ---------- Formulario → WhatsApp ---------- */
safe(() => {
  const form = $("#form");
  if (!form) return;
  const f = {
    nombre: $("#f-nom"), servicio: $("#f-srv"), zona: $("#f-zon"), idea: $("#f-idea")
  };
  const rules = {
    nombre: (v) => v.trim().length >= 2,
    servicio: (v) => v !== "",
    zona: () => true,
    idea: (v) => v.trim().length >= 5
  };
  const check = (k, show) => {
    const el = f[k], ok = rules[k](el.value);
    const box = el.closest(".fld");
    box.classList.toggle("err", show && !ok);
    box.classList.toggle("good", ok && el.value.trim() !== "");
    return ok;
  };
  Object.keys(f).forEach((k) => {
    f[k].addEventListener("input", () => check(k, f[k].dataset.t === "1"));
    f[k].addEventListener("blur", () => { f[k].dataset.t = "1"; check(k, true); });
    f[k].addEventListener("change", () => { f[k].dataset.t = "1"; check(k, true); });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!WHATSAPP_NUMERO) return;
    let first = null;
    Object.keys(f).forEach((k) => {
      f[k].dataset.t = "1";
      if (!check(k, true) && !first) first = f[k];
    });
    if (first) { first.focus(); return; }
    const zona = f.zona.value.trim();
    const msg = "Hola URBIMAAX, soy " + f.nombre.value.trim() + ". Quiero cotizar: " + f.servicio.value + "." +
      (zona ? " Zona: " + zona + "." : "") + " Mi idea: " + f.idea.value.trim() + ".";
    const a = document.createElement("a");
    a.href = waUrl(msg); a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    form.classList.add("ok");
  });
});

/* ---------- Tooltip de WhatsApp ---------- */
safe(() => {
  const tip = $("#wa-tip");
  if (!tip || !WHATSAPP_NUMERO || REDUCE) return;
  setTimeout(() => { tip.classList.add("on"); setTimeout(() => tip.classList.remove("on"), 5000); }, 6000);
});

/* ---------- Botones magnéticos y cursor ---------- */
safe(() => {
  if (!FINE || REDUCE) return;
  $$(".btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 8;
      const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 6;
      b.style.setProperty("--tx", dx.toFixed(1) + "px");
      b.style.setProperty("--ty", dy.toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
  });
  const cur = document.createElement("div");
  cur.className = "cur"; cur.setAttribute("aria-hidden", "true");
  document.body.appendChild(cur);
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener("pointermove", (e) => {
    tx = e.clientX; ty = e.clientY; cur.classList.add("on");
    cur.classList.toggle("big", !!e.target.closest && !!e.target.closest("a,button,summary,.ba-h"));
  });
  document.addEventListener("pointerleave", () => cur.classList.remove("on"));
  (function loop() {
    cx = lerp(cx, tx, 0.18); cy = lerp(cy, ty, 0.18);
    cur.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
    requestAnimationFrame(loop);
  })();
});

/* ---------- Galería de trabajos: filtros, "ver más" y foto ampliada ---------- */
safe(() => {
  const g = $("#gal-g");
  if (!g) return;
  const items = $$(".gal-i", g), btns = $$(".gal-b"), more = $("#gal-more");
  const lb = $("#lb"), lbImg = $("#lb-img"), lbCap = $("#lb-c");
  const LIM = 12;
  let cat = "todos", all = false, vis = [], cur = 0, back = null;

  const render = () => {
    const match = items.filter((a) => cat === "todos" || a.dataset.c === cat);
    vis = all ? match : match.slice(0, LIM);
    items.forEach((a) => { a.hidden = !vis.includes(a); });
    if (more) {
      more.hidden = vis.length >= match.length;
      const n = $("b", more);
      if (n) n.textContent = String(match.length - vis.length);
    }
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === cat)));
  };
  btns.forEach((b) => b.addEventListener("click", () => { cat = b.dataset.c; all = false; render(); }));
  if (more) more.addEventListener("click", () => { all = true; render(); });
  render();

  if (!lb || !lbImg) return;
  const show = (i) => {
    cur = (i + vis.length) % vis.length;
    const a = vis[cur], im = $("img", a);
    lbImg.src = a.getAttribute("href");
    lbImg.alt = im ? im.alt : "";
    if (lbCap) lbCap.textContent = (cur + 1) + " / " + vis.length;
  };
  const openLb = (a) => {
    back = a;
    show(vis.indexOf(a));
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    $(".lb-x", lb).focus();
  };
  const closeLb = () => {
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
    if (back) back.focus();
  };
  items.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openLb(a); }));
  $(".lb-x", lb).addEventListener("click", closeLb);
  $(".lb-p", lb).addEventListener("click", () => show(cur - 1));
  $(".lb-n", lb).addEventListener("click", () => show(cur + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") show(cur - 1);
    else if (e.key === "ArrowRight") show(cur + 1);
  });
  let x0 = null;
  lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
});

/* Primer cuadro de scroll: estados iniciales */
requestTick();
addEventListener("load", requestTick);
