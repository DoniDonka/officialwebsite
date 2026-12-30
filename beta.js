/* new ui beta: stars, cursor and card tilt from the old overhaul. everything here is off unless version = beta. */
(function () {
    "use strict";
    const root = document.documentElement;
    const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("user-reduced-motion");
    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    const on = () => root.dataset.version === "beta";
    const HOT = "a, button, summary, label, select, input, [role=button], .info-card, .project-card, .home-stat, .gallery-tile";

    // ---- stars ----
    let cv, ctx, stars = [], starRaf = 0, last = 0;
    const sizeStars = () => {
        if (!cv) return;
        cv.width = innerWidth; cv.height = innerHeight;
        stars = Array.from({ length: Math.round(innerWidth * innerHeight / 9000) }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.1 + .2, a: Math.random() }));
    };
    const drawStars = (t) => {
        starRaf = 0;
        if (!on() || document.hidden) return;
        if (!t || t - last > 40) {
            last = t || 0; ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = "#e6e6e6";
            stars.forEach((s) => { s.a = Math.min(1, Math.max(.1, s.a + (Math.random() - .5) * .05)); ctx.globalAlpha = s.a * .6; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); });
        }
        if (!still()) starRaf = requestAnimationFrame(drawStars);
    };
    const syncStars = () => {
        if (!on()) { cancelAnimationFrame(starRaf); starRaf = 0; return; }
        if (!cv) { cv = document.createElement("canvas"); cv.className = "beta-stars"; cv.setAttribute("aria-hidden", "true"); ctx = cv.getContext("2d"); document.body.prepend(cv); sizeStars(); }
        cancelAnimationFrame(starRaf); drawStars();
    };
    addEventListener("resize", () => { if (cv) { sizeStars(); syncStars(); } });
    document.addEventListener("visibilitychange", syncStars);

    // ---- cursor ----
    let dot, ring, mx = -100, my = -100, rx = -100, ry = -100, raf = 0, seen = false;
    const cursorOn = () => on() && mouse.matches && !still() && get("dd-cursor") !== "off";
    const place = (el, x, y) => { el.style.transform = `translate3d(${x}px,${y}px,0)`; };
    const follow = () => {
        rx += (mx - rx) * .18; ry += (my - ry) * .18; place(ring, rx, ry);
        raf = Math.abs(mx - rx) + Math.abs(my - ry) > .2 ? requestAnimationFrame(follow) : 0;   // sleeps when it has caught up
    };
    const syncCursor = () => {
        const want = cursorOn();
        if (want && !dot) { dot = document.createElement("div"); dot.id = "cursor-dot"; ring = document.createElement("div"); ring.id = "cursor-ring"; [dot, ring].forEach((d) => { d.setAttribute("aria-hidden", "true"); document.body.append(d); }); }
        root.classList.toggle("beta-cursor", want && seen);
    };
    // the real cursor is only hidden once the mouse has actually moved, so it can never just vanish
    addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || !cursorOn() || !dot) return;
        mx = e.clientX; my = e.clientY; if (!seen) { seen = true; rx = mx; ry = my; } root.classList.add("beta-cursor");
        place(dot, mx, my); if (!raf) raf = requestAnimationFrame(follow);
        const t = e.target.closest ? e.target : null;
        root.classList.toggle("cursor-away", Boolean(t && t.closest("dialog, iframe, :fullscreen, select, textarea, input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file])")));
        ring.classList.toggle("hover", Boolean(t && t.closest(HOT)));
    }, { passive: true });
    document.addEventListener("pointerover", (e) => { if (e.target.tagName === "IFRAME") root.classList.add("cursor-away"); });
    root.addEventListener("mouseleave", () => root.classList.add("cursor-away"));
    addEventListener("pointerdown", () => ring && ring.classList.add("click")); addEventListener("pointerup", () => ring && ring.classList.remove("click"));

    // ---- a small tilt on cards ----
    let tilted = null;
    document.addEventListener("pointermove", (e) => {
        const card = on() && mouse.matches && !still() && e.target.closest ? e.target.closest(".project-card, .gh-card, .quick-directory a, .gallery-tile, .home-stat") : null;
        if (tilted && tilted !== card) { tilted.style.transform = ""; tilted = null; }
        if (!card) return; tilted = card;
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(700px) translateY(-3px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
    }, { passive: true });

    window.ddBetaSync = () => { syncStars(); syncCursor(); if (!on() && tilted) { tilted.style.transform = ""; tilted = null; } };
})();
