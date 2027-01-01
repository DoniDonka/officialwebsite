/* new ui beta: cards lean a little towards the mouse. the look itself is in beta.css, the cursor is in cursor.js. */
(function () {
    "use strict";
    const root = document.documentElement, mouse = matchMedia("(hover: hover) and (pointer: fine)"), less = matchMedia("(prefers-reduced-motion: reduce)");
    const can = () => root.dataset.version === "beta" && mouse.matches && !less.matches && !root.classList.contains("user-reduced-motion") && !root.classList.contains("dd-lite");
    let card = null, box = null, x = 0, y = 0, tick = false;
    const drop = () => { if (card) card.style.transform = ""; card = null; };
    const lean = () => { tick = false; if (card) card.style.transform = `perspective(800px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg)`; };
    document.addEventListener("pointerover", (e) => { const next = can() && e.target.closest ? e.target.closest(".project-card, .gh-card, .quick-directory a, .gallery-tile") : null; if (next === card) return; drop(); if (next) { card = next; box = next.getBoundingClientRect(); } });
    document.addEventListener("pointermove", (e) => { if (!card) return; x = (e.clientX - box.left) / box.width - .5; y = (e.clientY - box.top) / box.height - .5; if (!tick) { tick = true; requestAnimationFrame(lean); } }, { passive: true });
    addEventListener("scroll", drop, { passive: true });
    window.ddBetaSync = () => { if (!can()) drop(); };
})();
