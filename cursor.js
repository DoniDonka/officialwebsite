/* cursors. beta starts with the ring, the normal site keeps your own cursor until you pick one in settings.
   only runs for a real mouse. the real cursor is hidden after the mouse has moved, so it can't just vanish. */
(function () {
    "use strict";
    const KEY = "dd-cursor", STYLES = ["normal", "ring", "pencil", "cross", "dot"], root = document.documentElement;
    const mouse = matchMedia("(hover: hover) and (pointer: fine)"), less = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const picked = () => { const v = read(); if (v === "off") return "normal"; if (v === "on") return "ring"; return STYLES.includes(v) ? v : root.dataset.version === "beta" ? "ring" : "normal"; };
    const calm = () => less.matches || root.classList.contains("user-reduced-motion");
    const TYPE = "textarea, [contenteditable=true], input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]):not([type=color])";
    const HOT = "a, button, summary, label, [role=button], input, .swatch, .image-lightbox img, .gallery-image img";
    const HUG = "button, .nav-link, .primary-action, .secondary-action, .contact-link, .project-filter, .stack-chip, .footer-links a, .footer-domain, .map-list a, .zc-badge";

    let box, tip, ring, note, ink, pen, style = "normal", active = false, seen = false, raf = 0, last = 0;
    let mx = 0, my = 0, x = 0, y = 0, w = 30, h = 30, r = 15, target = null, hug = null, hugBox = null, down = false, moved = 0, dialog = null;
    let trail = [], inkBox = null;

    function build() {
        if (box) return;
        box = document.createElement("div"); box.className = "dd-cursor"; box.setAttribute("aria-hidden", "true");
        if ("popover" in HTMLElement.prototype) box.popover = "manual";   // lets it sit above popups
        box.innerHTML = '<canvas class="dd-c-ink"></canvas><div class="dd-c-ring"></div><div class="dd-c-tip"><svg viewBox="0 0 34 34" width="34" height="34"><path class="p-wood" d="M1.5 1.5 10.6 5 5 10.6z"/><path class="p-lead" d="M1.5 1.5 5 2.9 2.9 5z"/><path class="p-body" d="M10.6 5 29 23.4 23.4 29 5 10.6z"/><path class="p-line" d="M7.8 7.8 26.2 26.2"/><path class="p-end" d="m29 23.4 2.2 2.2a1.6 1.6 0 0 1 0 2.3l-3.3 3.3a1.6 1.6 0 0 1-2.3 0L23.4 29z"/></svg><i></i></div><span class="dd-c-note"></span>';
        document.body.append(box); [ink, ring, tip, note] = [".dd-c-ink", ".dd-c-ring", ".dd-c-tip", ".dd-c-note"].map((s) => box.querySelector(s)); pen = ink.getContext("2d"); fit();
    }
    const fit = () => { if (!ink) return; const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; pen.setTransform(d, 0, 0, d, 0, 0); inkBox = null; };
    const lift = () => { if (!box.popover) return; try { if (box.matches(":popover-open")) box.hidePopover(); box.showPopover(); } catch {} };

    // what's under the mouse decides the shape
    const label = (t) => { const a = t.closest("a, .gallery-image img, .image-lightbox img, input[type=range], canvas"); if (!a) return "";
        if (a.matches("input[type=range]")) return "drag"; if (a.id === "pad-canvas") return "draw"; if (a.matches(".image-lightbox img")) return a.closest(".is-zoomed") ? "zoom out" : "zoom in"; if (a.matches("img")) return "open";
        if (a.dataset.work && root.dataset.version !== "classic") return "more"; if (a.matches("[download]")) return "download"; return a.target === "_blank" ? "new tab" : ""; };
    function look(t) {
        if (!t || !t.closest) return; const d = t.closest("dialog[open]"); if (d !== dialog) { dialog = d; if (d) lift(); }
        target = t; const away = t.closest("iframe, select, :fullscreen"), text = t.closest(TYPE), hot = t.closest(HOT);
        box.classList.toggle("is-away", Boolean(away)); root.classList.toggle("cursor-away", Boolean(away));
        box.classList.toggle("is-text", Boolean(text)); box.classList.toggle("is-hot", Boolean(hot && !text));
        let next = style === "ring" && !text && !calm() ? t.closest(HUG) : null; if (next) { const b = next.getBoundingClientRect(); if (b.width > 280 || b.height > 64 || next.disabled) next = null; else { hugBox = b; const c = getComputedStyle(next); r = Math.min(b.height / 2 + 4, parseFloat(c.borderRadius) + 4 || 4); } }
        hug = next; const words = text ? "" : label(t); if (words) note.textContent = words; box.classList.toggle("has-note", Boolean(words));
    }

    function frame(now) {
        raf = 0; if (!active) return; const dt = Math.min(50, now - last || 16); last = now;
        const ease = (ms) => calm() ? 1 : 1 - Math.exp(-dt / ms);   // same speed on 60 and 144 hz screens
        let tx = mx, ty = my, tw = 30, th = 30, busy = false;
        if (style === "ring") {
            if (hug) hugBox = hug.getBoundingClientRect();   // it might still be moving
            if (hug && hugBox) { const cx = hugBox.left + hugBox.width / 2, cy = hugBox.top + hugBox.height / 2; tx = cx + (mx - cx) * .08; ty = cy + (my - cy) * .12; tw = hugBox.width + 8; th = hugBox.height + 8; }
            else { r = 60; if (box.classList.contains("is-hot")) tw = th = 46; }
            if (down) { tw -= hug ? 4 : 10; th -= hug ? 4 : 10; }
            const k = ease(hug ? 48 : 38), s = ease(52); x += (tx - x) * k; y += (ty - y) * k; w += (tw - w) * s; h += (th - h) * s;
            ring.style.transform = `translate3d(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px,0)`; ring.style.width = w.toFixed(1) + "px"; ring.style.height = h.toFixed(1) + "px"; ring.style.borderRadius = r + "px";
            busy = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tw - w) + Math.abs(th - h) > .3;
        }
        if (style === "pencil") busy = sketch(now) || busy;
        if (busy) raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && active) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // the pencil line: only the small area that was drawn on gets cleared, not the whole screen
    function sketch(now) {
        if (inkBox) { pen.clearRect(inkBox[0], inkBox[1], inkBox[2], inkBox[3]); inkBox = null; }
        const life = 620; trail = trail.filter((p) => now - p.t < life); if (trail.length < 2) return trail.length > 0;
        pen.strokeStyle = getInk(); pen.lineCap = "round"; let a = 1e5, b = 1e5, c = 0, d = 0;
        for (let i = 1; i < trail.length; i++) { const p = trail[i - 1], q = trail[i]; a = Math.min(a, p.x, q.x); b = Math.min(b, p.y, q.y); c = Math.max(c, p.x, q.x); d = Math.max(d, p.y, q.y); if (q.cut) continue;
            const age = 1 - (now - q.t) / life; pen.globalAlpha = age * q.a; pen.lineWidth = q.w * (.5 + age * .5); pen.beginPath(); pen.moveTo(p.x + p.j, p.y - p.j); pen.lineTo(q.x + q.j, q.y - q.j); pen.stroke(); }
        inkBox = [a - 6, b - 6, c - a + 12, d - b + 12]; return true;
    }
    let inkColor = "#cfcfcf"; const getInk = () => inkColor;

    document.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || style === "normal") return;
        const first = !active; if (first) { seen = true; start(); if (!active) return; x = e.clientX; y = e.clientY; }
        mx = e.clientX; my = e.clientY; moved = performance.now(); tip.style.transform = note.style.transform = `translate3d(${mx}px,${my}px,0)`; box.classList.remove("is-gone");
        if (e.target !== target || first) look(e.target);
        if (style === "pencil" && !calm() && !root.classList.contains("dd-lite")) (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).slice(-6).forEach((p) => { const l = trail[trail.length - 1]; if (!l || Math.hypot(p.clientX - l.x, p.clientY - l.y) > 3) trail.push({ x: p.clientX, y: p.clientY, t: moved, j: (Math.random() - .5) * .9, w: 1 + Math.random() * .9, a: down ? .95 : .35 + Math.random() * .25, cut: !l || moved - l.t > 160 }); });
        wake();
    }, { passive: true });
    document.addEventListener("pointerdown", (e) => { if (!active || e.pointerType !== "mouse") return; down = true; box.classList.add("is-down"); if (!calm() && style !== "pencil") { const p = document.createElement("b"); p.style.left = mx + "px"; p.style.top = my + "px"; box.append(p); setTimeout(() => p.remove(), 420); } wake(); });
    addEventListener("pointerup", () => { down = false; if (box) box.classList.remove("is-down"); wake(); });
    root.addEventListener("mouseleave", () => box && box.classList.add("is-gone")); addEventListener("blur", () => box && box.classList.add("is-gone"));
    // the page can move under a still mouse
    let again = 0; addEventListener("scroll", () => { if (!active) return; if (hug) { hugBox = hug.getBoundingClientRect(); wake(); } clearTimeout(again); again = setTimeout(() => { target = null; look(document.elementFromPoint(mx, my)); wake(); }, 90); }, { passive: true });
    addEventListener("resize", fit);
    ["animationend", "transitionend"].forEach((ev) => document.addEventListener(ev, (e) => { if (hug && e.target.contains && e.target.contains(hug)) wake(); }));
    document.addEventListener("click", () => setTimeout(() => { if (active) { look(document.elementFromPoint(mx, my)); wake(); } }, 60));

    function start() { build(); active = seen && style !== "normal" && mouse.matches; box.hidden = !active; root.classList.toggle("dd-cursor-on", active); if (active) { box.dataset.style = style; lift(); } }
    window.ddCursorSync = () => {
        const next = mouse.matches ? picked() : "normal"; inkColor = getComputedStyle(root).getPropertyValue("--dd-accent-text").trim() || "#cfcfcf";
        if (next !== style) { style = next; trail = []; if (pen) pen.clearRect(0, 0, innerWidth, innerHeight); hug = target = null; }
        if (seen || box) { start(); if (active) { x = mx; y = my; look(document.elementFromPoint(mx, my)); wake(); } }
        document.querySelectorAll("[data-set-cursor]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setCursor === picked())));
    };
    window.ddCursorName = picked;
    const choose = (v) => { try { localStorage.setItem(KEY, v); } catch {} window.ddCursorSync(); if (window.ddSyncSettings) window.ddSyncSettings(); };
    window.ddCursorNext = () => choose(STYLES[(STYLES.indexOf(picked()) + 1) % STYLES.length]);
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-set-cursor]"); if (b) choose(b.dataset.setCursor); });
    mouse.addEventListener("change", window.ddCursorSync);
})();
