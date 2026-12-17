(() => {
  const VERSION = "overhaul-2026-12";
  const SNOW_KEY = "dd-snow";
  const POPUP_KEY = "dd-popup-seen";
  const MUSIC_KEY = "dd-music";
  const LAST_LINK = "dd-last";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* starfield */
  function starfield() {
    const c = $("#starfield"); if (!c) return;
    const ctx = c.getContext("2d"); let stars = [];
    const resize = () => {
      c.width = innerWidth; c.height = innerHeight;
      stars = Array.from({ length: Math.round(innerWidth * innerHeight / 9000) }, () => ({
        x: Math.random() * c.width, y: Math.random() * c.height, r: Math.random() * 1.1 + .2, a: Math.random()
      }));
    };
    resize(); addEventListener("resize", resize);
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const s of stars) {
        s.a += (Math.random() - .5) * .02; s.a = Math.min(1, Math.max(.1, s.a));
        ctx.fillStyle = `rgba(230,230,230,${s.a * .6})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(draw);
    };
    draw();
  }

  /* snow */
  let snowOn = localStorage.getItem(SNOW_KEY) !== "off";
  let flakes = [], snowRAF = null;
  function startSnow() {
    const c = $("#snow"); if (!c) return;
    const ctx = c.getContext("2d");
    const resize = () => { c.width = innerWidth; c.height = innerHeight; };
    resize(); addEventListener("resize", resize);
    const count = Math.min(140, Math.round(innerWidth / 10));
    flakes = Array.from({ length: count }, () => spawn(c, true));
    const tick = () => {
      if (!snowOn) return;
      ctx.clearRect(0, 0, c.width, c.height);
      for (const f of flakes) {
        f.y += f.v; f.x += Math.sin(f.y / 40 + f.p) * .4;
        if (f.y > c.height + 5) Object.assign(f, spawn(c, false));
        ctx.globalAlpha = f.a; ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      snowRAF = requestAnimationFrame(tick);
    };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
  }
  function spawn(c, anywhere) {
    return { x: Math.random() * c.width, y: anywhere ? Math.random() * c.height : -10,
      r: Math.random() * 2.2 + .6, v: Math.random() * .8 + .3, a: Math.random() * .5 + .25, p: Math.random() * 6 };
  }
  function setSnow(on) {
    snowOn = on; localStorage.setItem(SNOW_KEY, on ? "on" : "off");
    const c = $("#snow"); if (c) c.style.display = on ? "block" : "none";
    const b = $("#snow-btn"); if (b) b.textContent = on ? "snow: on" : "snow: off";
    if (on) startSnow(); else cancelAnimationFrame(snowRAF);
  }

  /* popup */
  function popup() {
    const p = $("#overhaul-popup"); if (!p) return;
    if (localStorage.getItem(POPUP_KEY) === VERSION) return;
    setTimeout(() => p.classList.add("show"), 900);
    $("#popup-close").onclick = () => { p.classList.remove("show"); localStorage.setItem(POPUP_KEY, VERSION); };
    $("#popup-go").onclick = () => { localStorage.setItem(POPUP_KEY, VERSION); p.classList.remove("show"); navigate("/updates.html"); };
  }

  /* reveal on scroll */
  let io;
  function reveal() {
    if (!("IntersectionObserver" in window)) return $$(".reveal").forEach(e => e.classList.add("in"));
    io && io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
    $$(".reveal").forEach(e => io.observe(e));
  }

  /* music (persists because the audio element lives outside <main>) */
  function music() {
    const a = $("#bgm"); const btn = $("#music-btn"); if (!a || !btn) return;
    const pref = localStorage.getItem(MUSIC_KEY);
    const set = (on) => { on ? a.play().catch(() => {}) : a.pause(); btn.textContent = on ? "music: pause" : "music: play"; localStorage.setItem(MUSIC_KEY, on ? "on" : "off"); };
    btn.onclick = () => set(a.paused);
    a.volume = .35;
    btn.textContent = a.paused ? "music: play" : "music: pause";
  }

  /* active nav */
  function activeNav() {
    const here = location.pathname.split("/").pop() || "index.html";
    $$("nav.main a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === here));
  }

  /* custom cursor */
  function cursor() {
    if (matchMedia("(hover:hover) and (pointer:fine)").matches === false) return;
    const dot = document.createElement("div"); dot.id = "cursor-dot";
    const ring = document.createElement("div"); ring.id = "cursor-ring";
    document.body.append(dot, ring);
    let rx = innerWidth / 2, ry = innerHeight / 2;
    addEventListener("mousemove", (e) => {
      dot.style.left = e.clientX + "px"; dot.style.top = e.clientY + "px";
      rx = e.clientX; ry = e.clientY;
    });
    (function loop() {
      const cur = ring.style.left ? parseFloat(ring.style.left) : rx;
      const cuy = ring.style.top ? parseFloat(ring.style.top) : ry;
      ring.style.left = cur + (rx - cur) * .18 + "px";
      ring.style.top = cuy + (ry - cuy) * .18 + "px";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", (e) => { if (e.target.closest("a, button, .card, .stat")) ring.classList.add("hover"); });
    document.addEventListener("mouseout", (e) => { if (e.target.closest("a, button, .card, .stat")) ring.classList.remove("hover"); });
    document.addEventListener("mousedown", () => ring.classList.add("click"));
    document.addEventListener("mouseup", () => ring.classList.remove("click"));
  }

  /* button ripple micro-interaction */
  function ripples() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn"); if (!btn) return;
      const r = btn.getBoundingClientRect();
      const span = document.createElement("span");
      span.className = "ripple";
      span.style.left = (e.clientX - r.left) + "px";
      span.style.top = (e.clientY - r.top) + "px";
      btn.appendChild(span);
      setTimeout(() => span.remove(), 650);
    });
  }

  /* subtle tilt on cards */
  function tilt() {
    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".card"); if (!card || !matchMedia("(hover:hover)").matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `translateY(-3px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
    });
    document.addEventListener("mouseout", (e) => { const card = e.target.closest(".card"); if (card) card.style.transform = ""; });
  }

  /* animated stat counters: <span class="num" data-count="123">0</span> */
  function counters(scope = document) {
    $$(".num[data-count]", scope).forEach((el) => {
      if (el.dataset.done) return;
      const target = parseInt(el.dataset.count, 10) || 0;
      const run = () => {
        if (el.dataset.done) return; el.dataset.done = "1";
        const dur = 1200, start = performance.now();
        const suffix = el.dataset.suffix || "";
        const step = (t) => {
          const p = Math.min(1, (t - start) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + (p >= 1 ? suffix : "");
          if (p < 1) requestAnimationFrame(step);
        };
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) el.textContent = target + suffix;
        else requestAnimationFrame(step);
      };
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { run(); o.disconnect(); } }), { threshold: .4 }).observe(el);
      } else run();
    });
  }

  /* lightweight router: swaps <main> so audio, snow and starfield keep running */
  async function navigate(url, push = true) {
    const main = $("main"); main.classList.add("transitioning");
    try {
      const res = await fetch(url, { headers: { "X-Requested-With": "router" } });
      if (!res.ok) throw new Error(res.status);
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      const next = doc.querySelector("main"); if (!next) throw new Error("no main");
      await new Promise(r => setTimeout(r, 180));
      main.replaceWith(next); next.classList.add("page-enter");
      document.title = doc.title || document.title;
      if (push) history.pushState({}, "", url);
      window.scrollTo({ top: 0, behavior: "instant" });
      activeNav(); reveal(); bindContact(); counters(next); apk();
    } catch (e) { location.href = url; }
  }
  addEventListener("popstate", () => navigate(location.pathname.split("/").pop() || "index.html", false));

  function links() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]"); if (!a) return;
      const href = a.getAttribute("href");
      if (a.target || a.hasAttribute("download") || /^(https?:|mailto:|tel:|#)/.test(href)) return;
      if (!href.endsWith(".html") && href.includes(".")) return;
      e.preventDefault(); navigate(href);
    });
  }

  /* contact form (Web3Forms) with a support-ticket look */
  function bindContact() {
    const f = $("#ticket-form"); if (!f || f.dataset.bound) return;
    f.dataset.bound = "1";
    const idEl = $("#ticket-id"); if (idEl) idEl.textContent = "DD-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = $("#ticket-status"); status.textContent = "sending...";
      const data = Object.fromEntries(new FormData(f).entries());
      data.subject = `[ticket ${idEl ? idEl.textContent : ""}] ${data.subject || "new ticket"}`;
      try {
        const r = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
        const j = await r.json();
        status.textContent = j.success ? "ticket received. you'll hear back from support@donidonka.info" : "something broke, try again";
        if (j.success) f.reset();
      } catch { status.textContent = "network error, try again"; }
    });
  }

  /* apk version check */
  async function apk() {
    const box = $("#apk-info"); if (!box) return;
    try {
      const r = await fetch("assets/data/version.json", { cache: "no-store" });
      const v = await r.json();
      $("#apk-version").textContent = v.version;
      $("#apk-notes").textContent = v.notes || "";
      $("#apk-link").href = v.url;
    } catch { $("#apk-version").textContent = "unavailable"; }
  }

  function init() {
    const b = $("#snow-btn");
    if (b) b.onclick = () => setSnow(!snowOn);
    setSnow(snowOn);
    starfield(); popup(); reveal(); music(); activeNav(); links(); bindContact(); apk();
    cursor(); ripples(); tilt(); counters();
    const y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
