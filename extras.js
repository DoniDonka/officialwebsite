/* extras: plain js, no libraries. ddInitFx re-runs after page swaps; the player bits only bind once. */
(function () {
    "use strict";
    const prefersLess = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionOff = () => prefersLess() || document.documentElement.classList.contains("user-reduced-motion");
    const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
                    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
                    del: (k) => { try { localStorage.removeItem(k); } catch {} } };
    const isClassic = () => (store.get("dd-version") || "new") === "classic";

    window.ddToast = (title, msg, ms = 4500, href) => {
        let box = document.querySelector(".dd-toasts");
        if (!box) { box = document.createElement("div"); box.className = "dd-toasts"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
        const t = document.createElement("div"); t.className = "dd-toast"; t.innerHTML = "<strong></strong><span></span>";
        t.style.setProperty("--dur", ms + "ms"); t.firstChild.textContent = title; t.lastChild.textContent = msg; if (href) { const a = document.createElement("a"); a.className = "dd-toast-link"; a.href = href; a.textContent = "open →"; t.appendChild(a); } box.appendChild(t);
        setTimeout(() => { t.classList.add("is-out"); setTimeout(() => t.remove(), 300); }, ms);
    };
    if (navigator.connection && navigator.connection.saveData) document.documentElement.classList.add("dd-lite");
    document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("dd-paused", document.hidden));
    const shootLoop = () => {
        const wait = 14000 + Math.random() * 18000;
        setTimeout(() => {
            if (!document.hidden && !prefersLess() && !document.documentElement.classList.contains("user-reduced-motion") && !document.documentElement.classList.contains("dd-lite")) {
                const el = document.createElement("div"); el.className = "dd-shoot"; document.body.appendChild(el);
                const x = Math.random() * innerWidth * .6, y = Math.random() * innerHeight * .4;
                el.animate([{ transform: `translate(${x}px,${y}px) rotate(28deg)`, opacity: 0 }, { opacity: .8, offset: .2 }, { transform: `translate(${x + 420}px,${y + 222}px) rotate(28deg)`, opacity: 0 }], { duration: 1100, easing: "ease-out" }).onfinish = () => el.remove();
            }
            shootLoop();
        }, wait);
    };
    setTimeout(shootLoop, 0);

    function stars() {
        if (document.querySelector(".dd-stars")) return;
        const box = document.createElement("div"); box.className = "dd-stars"; box.setAttribute("aria-hidden", "true");
        [38, 22].forEach((n) => {
            const layer = document.createElement("i"), dots = [];
            for (let k = 0; k < n; k++) dots.push(`${Math.random() * 100}vw ${Math.random() * 100}vh 0 0 #bdbdbd`);
            layer.style.boxShadow = dots.join(","); box.appendChild(layer);
        });
        const glow = document.createElement("div"); glow.className = "dd-glow"; box.append(glow);
        document.body.prepend(box);
    }

    function player() {
        const p = document.querySelector(".music-player-global"), audio = document.getElementById("background-audio");
        if (!p || !audio || p.dataset.fx) return; p.dataset.fx = "1";
        const mini = document.createElement("button"); mini.type = "button"; mini.className = "music-mini-toggle";
        const mute = document.createElement("button"); mute.type = "button"; mute.className = "music-mute-toggle";
        const visBtn = document.createElement("button"); visBtn.type = "button"; visBtn.className = "music-vis-toggle"; visBtn.textContent = "vis";
        const loop = document.createElement("button"); loop.type = "button"; loop.className = "music-loop-toggle"; loop.textContent = "loop";
        const visStrip = document.createElement("div"); visStrip.className = "music-vis-strip";
        const visCv = document.createElement("canvas"); visCv.className = "music-vis-canvas"; visCv.setAttribute("aria-hidden", "true"); visCv.title = "click to switch visualizer style";
        const visLabel = document.createElement("button"); visLabel.type = "button"; visLabel.className = "music-vis-label"; visLabel.setAttribute("aria-label", "switch visualizer style");
        visStrip.append(visCv, visLabel);

        const cv = document.createElement("canvas"); cv.className = "music-eq"; cv.setAttribute("aria-hidden", "true");
        const playBtn = p.querySelector("button"); if (playBtn) playBtn.after(cv); else p.prepend(cv);
        const sizeCanvas = (canvas, w, h) => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            }
            const ctx = canvas.getContext("2d");
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return ctx;
        };
        sizeCanvas(cv, 50, 20);
        sizeCanvas(visCv, 320, 42);
        const peaks = new Float32Array(12);
        let ac = null, srcNode = null, an = null, bins = null, timeData = null, raf = 0, wired = false, wiring = false;

        const VIS_STYLES = ["bars", "wave", "mirror"];
        let eqStyle = VIS_STYLES.includes(store.get("dd-eq-style")) ? store.get("dd-eq-style") : "bars";
        const isVisOpen = () => store.get("dd-player-vis") === "1";

        const draw = () => {
            cancelAnimationFrame(raf);
            const eqColor = window.ddEqColor || "#cfcfcf";
            const live = an && !audio.paused && !motionOff();
            const volBoost = (audio.muted || audio.volume <= 0) ? 0 : Math.min(2.8, 1 / Math.max(0.2, audio.volume));
            if (an && live) an.getByteFrequencyData(bins);

            // 1) Compact inline equalizer (always visible, adapts to mini mode)
            const miniOn = p.classList.contains("is-mini");
            const cw = miniOn ? 30 : 50, ch = 20;
            const sg = sizeCanvas(cv, cw, ch);
            sg.clearRect(0, 0, cw, ch);
            const barCount = miniOn ? 6 : 12;
            const step = cw / barCount;
            for (let i = 0; i < barCount; i++) {
                const bi = Math.min(bins ? bins.length - 1 : 0, Math.floor(Math.pow(i / barCount, 1.35) * 44) + 1);
                const raw = live && bins ? Math.min(1, Math.pow((bins[bi] / 255) * volBoost, 0.88)) : 0.08;
                const bh = Math.max(2, raw * (ch - 2));
                peaks[i] = Math.max(bh, peaks[i] - 0.45);
                sg.fillStyle = eqColor;
                sg.globalAlpha = live ? 0.92 : 0.4;
                sg.fillRect(i * step + 0.5, ch - bh, Math.max(2, step - 1.5), bh);
                if (live && !miniOn && peaks[i] > bh + 1) {
                    sg.globalAlpha = 0.55;
                    sg.fillRect(i * step + 0.5, ch - peaks[i], Math.max(2, step - 1.5), 1.2);
                }
            }
            sg.globalAlpha = 1;

            // 2) Expanded full-width visualizer strip inside the player
            if (!visStrip.hidden) {
                const vw = Math.max(200, visStrip.clientWidth || p.clientWidth - 24), vh = 42;
                const vctx = sizeCanvas(visCv, vw, vh);
                vctx.clearRect(0, 0, vw, vh);
                vctx.fillStyle = eqColor;
                vctx.strokeStyle = eqColor;
                if (eqStyle === "wave" && an && timeData && live) {
                    an.getByteTimeDomainData(timeData);
                    vctx.lineWidth = 1.4;
                    vctx.globalAlpha = 0.9;
                    vctx.beginPath();
                    const slice = vw / timeData.length;
                    for (let i = 0; i < timeData.length; i++) {
                        const norm = (timeData[i] - 128) / 128;
                        const y = vh / 2 + norm * (vh * 0.44) * Math.min(2.2, volBoost);
                        if (i === 0) vctx.moveTo(0, y); else vctx.lineTo(i * slice, y);
                    }
                    vctx.stroke();
                } else if (eqStyle === "mirror") {
                    const n = 32, w = vw / n;
                    for (let i = 0; i < n; i++) {
                        const bi = Math.min(bins ? bins.length - 1 : 0, Math.floor(Math.pow(i / n, 1.4) * 64) + 1);
                        const val = live && bins ? Math.min(1, Math.pow((bins[bi] / 255) * volBoost, 0.85)) : 0.06;
                        const h = Math.max(2, val * (vh - 4));
                        vctx.globalAlpha = live ? 0.35 + val * 0.65 : 0.25;
                        vctx.fillRect(i * w + 1, (vh - h) / 2, Math.max(2, w - 2), h);
                    }
                } else {
                    const n = 32, w = vw / n;
                    for (let i = 0; i < n; i++) {
                        const bi = Math.min(bins ? bins.length - 1 : 0, Math.floor(Math.pow(i / n, 1.4) * 64) + 1);
                        const val = live && bins ? Math.min(1, Math.pow((bins[bi] / 255) * volBoost, 0.85)) : 0.05;
                        const h = Math.max(2, val * (vh - 4));
                        vctx.globalAlpha = live ? 0.38 + val * 0.62 : 0.25;
                        vctx.fillRect(i * w + 1, vh - h, Math.max(2, w - 2), h);
                    }
                }
                vctx.globalAlpha = 1;
            }
            if (live && !document.hidden) raf = requestAnimationFrame(draw);
        };

        const wire = async () => {
            if (wired) {
                if (ac && ac.state === "suspended") await ac.resume().catch(() => {});
                draw();
                return;
            }
            if (wiring) return;
            wiring = true;
            try {
                const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
                if (!ac) ac = new AC();
                if (ac.state === "suspended") await ac.resume();
                if (ac.state !== "running") { wiring = false; return; }
                if (!srcNode) srcNode = ac.createMediaElementSource(audio);
                if (!an) {
                    an = ac.createAnalyser();
                    an.fftSize = 256;
                    an.minDecibels = -92;
                    an.maxDecibels = -22;
                    an.smoothingTimeConstant = 0.78;
                    srcNode.connect(an);
                    an.connect(ac.destination);
                    bins = new Uint8Array(an.frequencyBinCount);
                    timeData = new Uint8Array(an.fftSize);
                }
                wired = true;
                window.ddAudioCtx = ac;
                window.ddAnalyser = an;
                cv.dataset.live = "1";
                ["click", "keydown", "touchend"].forEach((ev) => document.removeEventListener(ev, wire));
                draw();
            } catch {
                // ignore if gesture wasn't sufficient yet
            } finally {
                wiring = false;
            }
        };
        const ensureAudio = () => { if (!wired) wire(); else if (ac && ac.state === "suspended") ac.resume().then(draw).catch(() => {}); };

        const syncVis = () => {
            const open = !isClassic() && !p.classList.contains("is-mini") && isVisOpen();
            visStrip.hidden = !open;
            visBtn.setAttribute("aria-pressed", String(isVisOpen()));
            visBtn.setAttribute("aria-label", isVisOpen() ? "hide visualizer" : "show visualizer");
            visLabel.textContent = eqStyle;
            if (open) { sizeCanvas(visCv, Math.max(200, visStrip.clientWidth || p.clientWidth - 24), 42); }
            draw();
        };
        const cycleVisStyle = () => {
            eqStyle = VIS_STYLES[(VIS_STYLES.indexOf(eqStyle) + 1) % VIS_STYLES.length];
            store.set("dd-eq-style", eqStyle);
            visLabel.textContent = eqStyle;
            if (window.ddSyncSettings) window.ddSyncSettings();
            draw();
        };
        const setMini = (on) => { p.classList.toggle("is-mini", on); mini.textContent = on ? "+" : "–";
            mini.setAttribute("aria-label", on ? "expand music player" : "minimise music player"); mini.setAttribute("aria-expanded", String(!on)); syncVis(); };
        const setMute = () => { mute.textContent = audio.muted ? "muted" : "mute"; mute.setAttribute("aria-label", audio.muted ? "unmute music" : "mute music"); mute.setAttribute("aria-pressed", String(audio.muted)); };
        const setLoop = (on) => { audio.loop = on; loop.setAttribute("aria-pressed", String(on)); loop.setAttribute("aria-label", on ? "loop is on, turn off" : "loop is off, turn on"); };

        p.append(visBtn, loop, mute, mini, visStrip);
        const saved = store.get("dd-player-mini");
        setMini(saved === null ? innerHeight < 520 : saved === "1");
        mini.addEventListener("click", () => { const on = !p.classList.contains("is-mini"); setMini(on); store.set("dd-player-mini", on ? "1" : "0"); });
        mute.addEventListener("click", () => { audio.muted = !audio.muted; setMute(); draw(); });
        audio.addEventListener("volumechange", () => { setMute(); if (!audio.muted && !audio.paused) ensureAudio(); draw(); });
        setMute();
        setLoop(store.get("dd-music-loop") !== "0");
        loop.addEventListener("click", () => { setLoop(!audio.loop); store.set("dd-music-loop", audio.loop ? "1" : "0"); });
        visBtn.addEventListener("click", () => {
            const next = !isVisOpen();
            store.set("dd-player-vis", next ? "1" : "0");
            syncVis();
        });
        visCv.addEventListener("click", cycleVisStyle);
        visLabel.addEventListener("click", cycleVisStyle);

        const syncPlayState = () => p.classList.toggle("is-playing", !audio.paused);
        ["click", "keydown", "touchend"].forEach((ev) => document.addEventListener(ev, wire, { passive: true }));
        if (playBtn) playBtn.addEventListener("click", ensureAudio);
        audio.addEventListener("play", () => { syncPlayState(); ensureAudio(); draw(); });
        audio.addEventListener("playing", () => { syncPlayState(); ensureAudio(); draw(); });
        audio.addEventListener("pause", () => { syncPlayState(); draw(); });
        syncPlayState();
        document.addEventListener("visibilitychange", draw);
        window.addEventListener("resize", () => { if (!visStrip.hidden) sizeCanvas(visCv, Math.max(200, visStrip.clientWidth || p.clientWidth - 24), 42); });
        window.ddPlayerApi = { setMini, setLoop, syncVis, cycleVisStyle, getStyle: () => eqStyle, setStyle: (s) => { if (VIS_STYLES.includes(s)) { eqStyle = s; store.set("dd-eq-style", s); visLabel.textContent = s; draw(); } } };
        syncVis();
        draw();
        document.addEventListener("keydown", (e) => {   // "k" plays/pauses
            if (e.key.toLowerCase() !== "k" || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
            audio.paused ? audio.play().catch(() => {}) : audio.pause();
        });
        if ("mediaSession" in navigator) {   // media keys + lock screen
            navigator.mediaSession.metadata = new MediaMetadata({ title: "moog city", artist: "slowed + reverb", album: "donidonka.info", artwork: [{ src: "assets/profile-rifle.png", sizes: "320x320", type: "image/png" }] });
            [["play", () => audio.play()], ["pause", () => audio.pause()], ["seekto", (d) => { audio.currentTime = d.seekTime; }]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch {} });
        }
        const tag = () => { const t = document.title.replace(/^♪ /, ""); document.title = audio.paused ? t : "♪ " + t; };
        audio.addEventListener("play", tag); audio.addEventListener("pause", tag);
        // listening time for the stats page (counted on this device only)
        let lastT = null, acc = parseFloat(store.get("dd-listen") || "0"), lastSave = 0; window.ddListenSeconds = () => acc;
        audio.addEventListener("timeupdate", () => { const t = audio.currentTime; if (lastT !== null) { const d = t - lastT; if (d > 0 && d < 1.5) acc += d; } lastT = t; if (Date.now() - lastSave > 5000) { lastSave = Date.now(); store.set("dd-listen", String(acc)); } });
        audio.addEventListener("pause", () => { lastT = null; store.set("dd-listen", String(acc)); });
        setTimeout(() => { if (audio.paused && playBtn) playBtn.classList.add("is-attn"); }, 2400);
        audio.addEventListener("play", () => playBtn && playBtn.classList.remove("is-attn"));
        setTimeout(() => { if (audio.paused && !sessionStorage.getItem("dd-music-toast")) { try { sessionStorage.setItem("dd-music-toast", "1"); } catch {} window.ddToast("music is paused", "your browser blocks autoplay with sound. press play on the player to start it."); } }, 2400);
        audio.addEventListener("error", () => { const s = document.getElementById("music-status"); if (s) { s.textContent = "couldn't load the music file"; s.classList.add("music-error"); } });
        document.addEventListener("keydown", (e) => {   // "m" mutes, unless you're typing
            if (e.key.toLowerCase() !== "m" || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
            audio.muted = !audio.muted; setMute();
        });
    }

    async function whatsNew() {
        const link = document.querySelector('.main-nav a[href="updates.html"]'); if (!link) return;
        const onPage = /updates\.html$/.test(location.pathname), key = "dd-seen-updates", seen = parseInt(store.get(key) || "0", 10);
        let count = 0;
        try { count = onPage ? document.querySelectorAll(".update-item").length : ((await (await fetch("updates.html")).text()).match(/class="update-item"/g) || []).length; } catch { return; }
        if (onPage || !seen) { if (count) store.set(key, String(count)); return; }
        link.classList.toggle("has-new", count > seen);
    }

    // lightbox extras (the viewer is built in script.js): click image to zoom, swipe to change image
    let touchX = null;
    document.addEventListener("click", (e) => {
        const box = e.target.closest && e.target.closest(".image-lightbox"); if (!box) return;
        if (e.target.matches("img")) box.classList.toggle("is-zoomed"); else if (e.target.matches(".lightbox-prev, .lightbox-next")) box.classList.remove("is-zoomed");
    });
    document.addEventListener("close", (e) => e.target.classList && e.target.classList.remove("is-zoomed"), true);
    document.addEventListener("touchstart", (e) => { touchX = e.target.closest(".image-lightbox") ? e.touches[0].clientX : null; }, { passive: true });
    document.addEventListener("touchend", (e) => {
        if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; touchX = null;
        const box = document.querySelector(".image-lightbox[open]"); if (box && Math.abs(dx) > 50) box.querySelector(dx < 0 ? ".lightbox-next" : ".lightbox-prev").click();
    }, { passive: true });

    // pointer parallax: the watermark leans a few px away from the cursor (fine pointers only)
    let ptTick = false;
    if (matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", (e) => {
        if (ptTick || prefersLess() || document.documentElement.classList.contains("user-reduced-motion")) return; ptTick = true;
        requestAnimationFrame(() => { const r = document.documentElement.style; r.setProperty("--mx", ((e.clientX / innerWidth - .5) * -14).toFixed(1) + "px"); r.setProperty("--my", ((e.clientY / innerHeight - .5) * -14).toFixed(1) + "px"); ptTick = false; });
    }, { passive: true });

    document.addEventListener("pointerdown", (e) => {
        const host = e.target.closest && e.target.closest(".primary-action, .secondary-action, .project-filter, .project-sort, .copy-btn");
        if (!host || prefersLess() || document.documentElement.classList.contains("user-reduced-motion")) return;
        host.classList.add("dd-ripple-host");
        const r = host.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement("span");
        s.className = "dd-ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
        host.appendChild(s); setTimeout(() => s.remove(), 600);
    });

    function anchorsAndPager() {
        const used = new Set(Array.from(document.querySelectorAll("[id]")).map((n) => n.id));
        document.querySelectorAll("main h2").forEach((h) => {
            if (h.closest("a") || h.querySelector(".anchor-btn")) return;
            if (!h.id) { let base = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section", id = base, n = 2; while (used.has(id)) id = base + "-" + n++; h.id = id; used.add(id); }
            const b = document.createElement("button"); b.type = "button"; b.className = "anchor-btn"; b.textContent = "#"; b.setAttribute("aria-label", "copy link to this section");
            b.addEventListener("click", async () => { const url = location.origin + location.pathname + "#" + h.id;
                try { await navigator.clipboard.writeText(url); window.ddToast("link copied", url, 2500); } catch { window.ddToast("couldn't copy", "your browser blocked it.", 3000); } });
            h.appendChild(b);
        });
        const main = document.querySelector("main"), links = Array.from(document.querySelectorAll(".main-nav a")), here = links.findIndex((a) => new URL(a.href).pathname === location.pathname);
        if (!main || here < 1 || main.querySelector(".page-pager")) return;   // skip the homepage and pages that aren't in the nav
        const nav = document.createElement("nav"); nav.className = "page-pager"; nav.setAttribute("aria-label", "previous and next page");
        const mk = (a, rel, arrow) => { const l = document.createElement("a"); l.href = a.getAttribute("href"); l.rel = rel; l.textContent = rel === "prev" ? "← " + a.textContent.trim() : a.textContent.trim() + " →"; return l; };
        if (here > 0) nav.appendChild(mk(links[here - 1], "prev"));
        if (here < links.length - 1) nav.appendChild(mk(links[here + 1], "next"));
        main.appendChild(nav);
    }

    // ---- hidden pages: how they're found, and what they need ----
    const SECRETS = { lab: { name: "the lab", href: "lab.html" }, colophon: { name: "colophon", href: "colophon.html" }, stats: { name: "your stats", href: "stats.html" }, pad: { name: "the pad", href: "pad.html" } };
    const KONAMI = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a";
    const found = () => { try { return JSON.parse(store.get("dd-secrets") || "[]"); } catch { return []; } };
    const keyBuf = [], clicks = [];
    window.ddOpen = (href) => { const a = document.createElement("a"); a.href = href; document.body.appendChild(a); a.click(); a.remove(); };
    function renderSecretLinks() {
        const nav = document.querySelector(".footer-links"); if (!nav) return;
        nav.querySelectorAll(".secret-link").forEach((a) => a.remove());
        found().forEach((id) => { const s = SECRETS[id]; if (!s) return; const a = document.createElement("a"); a.className = "secret-link"; a.href = s.href; a.textContent = s.name; nav.appendChild(a); });
    }
    function unlock(id) {
        const s = SECRETS[id], list = found(); if (!s) return;
        if (list.includes(id)) { window.ddOpen(s.href); return; }
        list.push(id); store.set("dd-secrets", JSON.stringify(list)); renderSecretLinks();
        window.ddToast("hidden page found: " + s.name, "it's in the footer now, so you can come back.", 7000, s.href);
    }
    document.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
        if (e.key === "?") { e.preventDefault(); window.ddOpen("keys.html"); return; }
        keyBuf.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (keyBuf.length > 12) keyBuf.shift();
        if (keyBuf.join(",").endsWith(KONAMI)) unlock("lab"); else if (keyBuf.slice(-6).join("") === "pencil") unlock("colophon"); else if (keyBuf.slice(-6).join("") === "sketch") unlock("pad");
    });
    function track() {
        try { const tr = JSON.parse(sessionStorage.getItem("dd-trail") || "[]"); tr.push(location.pathname); sessionStorage.setItem("dd-trail", JSON.stringify(tr.slice(-40))); } catch {}
        store.set("dd-views", String((parseInt(store.get("dd-views") || "0", 10) || 0) + 1));
        if (!store.get("dd-first")) store.set("dd-first", new Date().toISOString().slice(0, 10));
        if (!/contact\.html$/.test(location.pathname)) { try { sessionStorage.setItem("dd-last-real", location.pathname); } catch {} }
        try { if (!sessionStorage.getItem("dd-session-start")) sessionStorage.setItem("dd-session-start", String(Date.now())); } catch {}
    }
    function secretPages() {
        if (document.getElementById("lab-canvas")) {
            if (window.ddLabInit) window.ddLabInit();
            else if (!document.querySelector("script[data-lab]")) { const s = document.createElement("script"); s.src = "lab.js?v=20261217"; s.dataset.lab = "1"; s.onload = () => window.ddLabInit(); document.head.appendChild(s); }
        }
        if (document.getElementById("pad-canvas")) {
            if (window.ddPadInit) window.ddPadInit();
            else if (!document.querySelector("script[data-pad]")) { const s = document.createElement("script"); s.src = "pad.js?v=20261217"; s.dataset.pad = "1"; s.onload = () => window.ddPadInit(); document.head.appendChild(s); }
        }
        if (document.getElementById("ticket-form")) {
            if (window.ddTicketInit) window.ddTicketInit();
            else if (!document.querySelector("script[data-ticket]")) { const s = document.createElement("script"); s.src = "ticket.js?v=20261217"; s.dataset.ticket = "1"; s.onload = () => window.ddTicketInit(); document.head.appendChild(s); }
        }
        const grid = document.querySelector(".stat-grid");
        if (grid && !grid.dataset.fx) {
            grid.dataset.fx = "1";
            const cell = (k) => grid.querySelector(`[data-stat="${k}"]`), fmt = (s) => s < 60 ? Math.floor(s) + "s" : Math.floor(s / 60) + "m " + Math.floor(s % 60) + "s";
            const countUp = (el, to) => { if (prefersLess() || !to) { el.textContent = String(to); return; } const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
            countUp(cell("visits"), parseInt(store.get("donidonka-site-visits-v1") || "0", 10) || 0); countUp(cell("views"), parseInt(store.get("dd-views") || "0", 10) || 0);
            cell("first").textContent = store.get("dd-first") || "–"; cell("secrets").textContent = found().length + " / " + Object.keys(SECRETS).length;
            const live = () => { const st = parseInt(sessionStorage.getItem("dd-session-start") || "0", 10), ls = window.ddListenSeconds ? window.ddListenSeconds() : parseFloat(store.get("dd-listen") || "0");
                cell("listen").textContent = fmt(ls); cell("session").textContent = st ? fmt((Date.now() - st) / 1000) : "–"; };
            live(); const timer = setInterval(live, 1000); window.__ddCleanup.push(() => clearInterval(timer));
            const tr = document.getElementById("trail");
            if (tr) { let seq = []; try { seq = JSON.parse(sessionStorage.getItem("dd-trail") || "[]"); } catch {} const counts = new Map(); seq.forEach((p) => counts.set(p, (counts.get(p) || 0) + 1));
                tr.textContent = ""; counts.forEach((n, p) => { const li = document.createElement("li"), c = document.createElement("code"), s = document.createElement("span"); c.textContent = p === "/" || /index/.test(p) ? "home" : p.replace(/^\//, ""); s.textContent = "viewed " + n + (n > 1 ? " times" : " time"); li.append(c, s); tr.appendChild(li); }); }
            const reset = grid.parentElement.querySelector('[data-action="reset-stats"]');
            if (reset) reset.addEventListener("click", () => { ["dd-views", "dd-first", "dd-listen", "donidonka-site-visits-v1"].forEach((k) => { try { localStorage.removeItem(k); } catch {} });
                cell("visits").textContent = "0"; cell("views").textContent = "0"; cell("first").textContent = "–"; window.ddToast("stats reset", "counting starts again from now.", 3000); });
        }
        const clear = document.querySelector('[data-action="clear-all"]');
        if (clear && !clear.dataset.fx) { clear.dataset.fx = "1"; clear.addEventListener("click", () => {
            [localStorage, sessionStorage].forEach((st) => { try { Object.keys(st).filter((k) => /^(dd-|donidonka-)/.test(k)).forEach((k) => st.removeItem(k)); } catch {} });
            document.documentElement.classList.remove("high-contrast", "user-reduced-motion");
            const audio = document.getElementById("background-audio"), vol = document.getElementById("music-volume"); if (audio) { audio.volume = 0.3; audio.muted = false; } if (vol) vol.value = "30";
            if (window.ddPlayerApi) { window.ddPlayerApi.setMini(innerHeight < 520); window.ddPlayerApi.setLoop(true); window.ddPlayerApi.setStyle && window.ddPlayerApi.setStyle("bars"); } renderSecretLinks(); window.ddApplyLook && window.ddApplyLook(); window.ddApplyVersion && window.ddApplyVersion();
            window.ddToast("cleared", "everything this site stored on your device is gone.", 4000); }); }
    }

    // ---- accent colour, text size, site version, footer extras ----
    const ACCENTS = ["", "purple", "ice", "green"], TEXTS = ["1", "1.15", "1.3"];
    window.ddApplyLook = () => {
        const a = store.get("dd-accent") || "", z = store.get("dd-text") || "1", r = document.documentElement;
        if (a) r.dataset.accent = a; else delete r.dataset.accent; r.style.setProperty("--dd-zoom", z);
        window.ddEqColor = getComputedStyle(r).getPropertyValue("--dd-accent-text").trim() || "#cfcfcf";
        const ab = document.querySelector("[data-look=accent]"), tb = document.querySelector("[data-look=text]");
        if (ab) ab.textContent = "accent: " + (a || "gray"); if (tb) tb.textContent = "text: " + Math.round(z * 100) + "%";
        if (window.ddSyncSettings) window.ddSyncSettings();
    };
    window.ddApplyVersion = () => {
        const classic = isClassic(), r = document.documentElement;
        if (classic) r.dataset.version = "classic"; else delete r.dataset.version;
        const vb = document.querySelector("[data-look=version]");
        if (vb) vb.textContent = "version: " + (classic ? "classic" : "new");
        if (classic) {
            const modal = document.querySelector(".dd-update-modal");
            if (modal && modal.open) modal.close();
        }
        if (window.ddSnowApi) window.ddSnowApi.sync();
        if (window.ddPlayerApi && window.ddPlayerApi.syncVis) window.ddPlayerApi.syncVis();
        if (window.ddSyncSettings) window.ddSyncSettings();
    };

    function snow() {
        let c = document.querySelector(".dd-snow");
        if (c) { window.ddSnowApi && window.ddSnowApi.sync(); return; }
        c = document.createElement("canvas"); c.className = "dd-snow"; c.setAttribute("aria-hidden", "true");
        document.body.appendChild(c);
        const ctx = c.getContext("2d");
        let flakes = [], raf = 0, w = 0, h = 0;
        const isOn = () => store.get("dd-snow") !== "off";
        const spawn = (anywhere, layer) => ({
            x: Math.random() * (w || innerWidth),
            y: anywhere ? Math.random() * (h || innerHeight) : -10,
            r: layer ? (Math.random() * 1.4 + 1.1) : (Math.random() * 0.9 + 0.5),
            v: layer ? (Math.random() * 0.55 + 0.35) : (Math.random() * 0.35 + 0.18),
            a: layer ? (Math.random() * 0.36 + 0.22) : (Math.random() * 0.25 + 0.12),
            p: Math.random() * Math.PI * 2,
            sway: layer ? 0.38 : 0.2
        });
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = innerWidth; h = innerHeight;
            c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        window.addEventListener("resize", resize);
        const total = Math.min(110, Math.max(48, Math.round(innerWidth / 13)));
        flakes = Array.from({ length: total }, (_, i) => spawn(true, i % 3 === 0));
        const shouldRun = () => isOn() && !isClassic() && !motionOff() && !document.documentElement.classList.contains("dd-lite") && !document.hidden;
        const tick = () => {
            if (!shouldRun()) { raf = 0; return; }
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = "#e6e6e6";
            for (const f of flakes) {
                f.y += f.v;
                f.x += Math.sin(f.y / 44 + f.p) * f.sway;
                if (f.y > h + 8) Object.assign(f, spawn(false, f.r > 1.2));
                if (f.x < -8) f.x = w + 8; else if (f.x > w + 8) f.x = -8;
                ctx.globalAlpha = f.a;
                ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            raf = requestAnimationFrame(tick);
        };
        const sync = () => {
            const show = isOn() && !isClassic() && !motionOff() && !document.documentElement.classList.contains("dd-lite");
            c.style.display = show ? "block" : "none";
            const fb = document.querySelector("[data-look=snow]");
            if (fb) fb.textContent = "snow: " + (isOn() ? "on" : "off");
            cancelAnimationFrame(raf); raf = 0;
            if (show && !document.hidden) tick();
            if (window.ddSyncSettings) window.ddSyncSettings();
        };
        const setOn = (v) => { store.set("dd-snow", v ? "on" : "off"); sync(); };
        document.addEventListener("visibilitychange", () => { if (shouldRun() && !raf) tick(); else if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } });
        window.ddSnowApi = { setOn, isOn, sync };
        sync();
    }

    function settingsInit() {
        let panel = document.getElementById("dd-settings-panel");
        if (!panel) {
            panel = document.createElement("aside");
            panel.id = "dd-settings-panel";
            panel.className = "dd-settings-panel";
            panel.setAttribute("aria-label", "site settings");
            panel.hidden = true;
            panel.innerHTML =
                '<div class="dd-settings-head"><span>settings</span><button type="button" class="dd-settings-close" aria-label="close settings">×</button></div>' +
                '<div class="dd-settings-row"><div><b>site version</b><small>classic = old oct 2026 look</small></div><div class="dd-seg"><button type="button" data-set="version" data-val="new">new</button><button type="button" data-set="version" data-val="classic">classic</button></div></div>' +
                '<div class="dd-settings-row"><div><b>snow</b><small id="dd-set-snow-hint">light snow overlay</small></div><button type="button" class="dd-set-btn" data-set="snow">on</button></div>' +
                '<div class="dd-settings-row"><div><b>accent</b><small>color highlight</small></div><button type="button" class="dd-set-btn" data-set="accent">gray</button></div>' +
                '<div class="dd-settings-row"><div><b>text size</b><small>page zoom</small></div><button type="button" class="dd-set-btn" data-set="text">100%</button></div>' +
                '<div class="dd-settings-row"><div><b>contrast</b><small>text &amp; borders</small></div><button type="button" class="dd-set-btn" data-set="contrast">normal</button></div>' +
                '<div class="dd-settings-row"><div><b>motion</b><small>animations &amp; snow</small></div><button type="button" class="dd-set-btn" data-set="motion">normal</button></div>' +
                '<div class="dd-settings-row"><div><b>visualizer</b><small>player style</small></div><button type="button" class="dd-set-btn" data-set="vis">bars</button></div>' +
                '<div class="dd-settings-foot"><button type="button" class="dd-set-reset" data-set="reset">reset all settings</button></div>';
            document.body.appendChild(panel);

            panel.querySelector(".dd-settings-close").addEventListener("click", () => togglePanel(false));
            panel.addEventListener("click", (e) => {
                const btn = e.target.closest("button[data-set]");
                if (!btn) return;
                const what = btn.dataset.set;
                if (what === "version") {
                    const v = btn.dataset.val === "classic" ? "classic" : "new";
                    if (v === "new") store.del("dd-version"); else store.set("dd-version", "classic");
                    window.ddApplyVersion();
                    window.ddToast("version: " + v, v === "classic" ? "reverted to the classic oct 2026 look." : "switched to the updated site.", 2600);
                } else if (what === "snow") {
                    if (window.ddSnowApi) window.ddSnowApi.setOn(!window.ddSnowApi.isOn());
                } else if (what === "accent") {
                    const cur = store.get("dd-accent") || ACCENTS[0];
                    const next = ACCENTS[(ACCENTS.indexOf(cur) + 1) % ACCENTS.length];
                    if (next === ACCENTS[0]) store.del("dd-accent"); else store.set("dd-accent", next);
                    window.ddApplyLook();
                } else if (what === "text") {
                    const cur = store.get("dd-text") || TEXTS[0];
                    const next = TEXTS[(TEXTS.indexOf(cur) + 1) % TEXTS.length];
                    if (next === TEXTS[0]) store.del("dd-text"); else store.set("dd-text", next);
                    window.ddApplyLook();
                } else if (what === "contrast") {
                    const on = document.documentElement.classList.toggle("high-contrast");
                    store.set("dd-high-contrast", on ? "1" : "0");
                    window.ddSyncSettings();
                } else if (what === "motion") {
                    const on = document.documentElement.classList.toggle("user-reduced-motion");
                    store.set("dd-reduce-motion", on ? "1" : "0");
                    if (window.ddSnowApi) window.ddSnowApi.sync();
                    window.ddSyncSettings();
                } else if (what === "vis") {
                    if (window.ddPlayerApi && window.ddPlayerApi.cycleVisStyle) window.ddPlayerApi.cycleVisStyle();
                } else if (what === "reset") {
                    resetAllSettings();
                }
            });
            document.addEventListener("click", (e) => {
                if (panel.hidden) return;
                if (e.target.closest("#dd-settings-panel") || e.target.closest("#dd-settings-btn")) return;
                togglePanel(false);
            });
            document.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && !panel.hidden) togglePanel(false);
                if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey && !e.altKey && !/input|textarea|select/i.test(e.target.tagName)) togglePanel();
            });
        }

        const togglePanel = (open) => {
            const next = typeof open === "boolean" ? open : panel.hidden;
            panel.hidden = !next;
            const trigger = document.getElementById("dd-settings-btn");
            if (trigger) trigger.setAttribute("aria-expanded", String(next));
            if (next) window.ddSyncSettings();
        };

        const btn = document.getElementById("dd-settings-btn");
        if (btn && !btn.dataset.fx) {
            btn.dataset.fx = "1";
            btn.setAttribute("aria-expanded", String(!panel.hidden));
            btn.addEventListener("click", () => togglePanel());
        }

        window.ddSyncSettings = () => {
            const classic = isClassic();
            panel.querySelectorAll('[data-set="version"]').forEach((b) => {
                b.setAttribute("aria-pressed", String(b.dataset.val === (classic ? "classic" : "new")));
            });
            const snowBtn = panel.querySelector('[data-set="snow"]');
            const snowHint = panel.querySelector("#dd-set-snow-hint");
            if (snowBtn) {
                const on = window.ddSnowApi ? window.ddSnowApi.isOn() : store.get("dd-snow") !== "off";
                snowBtn.textContent = on ? "on" : "off";
                snowBtn.setAttribute("aria-pressed", String(on));
                snowBtn.disabled = classic || motionOff();
                if (snowHint) snowHint.textContent = classic ? "off in classic mode" : motionOff() ? "off with reduced motion" : "light snow overlay";
            }
            const accBtn = panel.querySelector('[data-set="accent"]');
            if (accBtn) accBtn.textContent = store.get("dd-accent") || "gray";
            const txtBtn = panel.querySelector('[data-set="text"]');
            if (txtBtn) txtBtn.textContent = Math.round(Number(store.get("dd-text") || "1") * 100) + "%";
            const conBtn = panel.querySelector('[data-set="contrast"]');
            if (conBtn) {
                const hc = document.documentElement.classList.contains("high-contrast");
                conBtn.textContent = hc ? "high" : "normal";
                conBtn.setAttribute("aria-pressed", String(hc));
            }
            const motBtn = panel.querySelector('[data-set="motion"]');
            if (motBtn) {
                const rm = document.documentElement.classList.contains("user-reduced-motion");
                motBtn.textContent = rm ? "reduced" : "normal";
                motBtn.setAttribute("aria-pressed", String(rm));
            }
            const visBtn = panel.querySelector('[data-set="vis"]');
            if (visBtn && window.ddPlayerApi && window.ddPlayerApi.getStyle) {
                visBtn.textContent = window.ddPlayerApi.getStyle();
            }
        };
        window.ddSyncSettings();
    }

    function resetAllSettings() {
        ["dd-high-contrast", "dd-reduce-motion", "dd-music-volume", "dd-player-mini", "dd-music-loop", "dd-accent", "dd-text", "dd-version", "dd-snow", "dd-player-vis", "dd-eq-style"].forEach((k) => store.del(k));
        try { sessionStorage.removeItem("donidonka-music-v1"); } catch {}
        document.documentElement.classList.remove("high-contrast", "user-reduced-motion");
        const audio = document.getElementById("background-audio"), vol = document.getElementById("music-volume");
        if (audio) { audio.volume = 0.3; audio.muted = false; } if (vol) vol.value = "30";
        if (window.ddPlayerApi) {
            window.ddPlayerApi.setMini(innerHeight < 520);
            window.ddPlayerApi.setLoop(true);
            window.ddPlayerApi.setStyle && window.ddPlayerApi.setStyle("bars");
        }
        window.ddApplyLook();
        window.ddApplyVersion();
        window.ddToast("settings reset", "all site settings are back to default.", 3000);
    }

    function footerExtras() {
        const foot = document.querySelector(".site-footer"); if (!foot) return;
        if (!foot.querySelector(".footer-more")) {
            const nav = document.createElement("nav"); nav.className = "footer-links footer-more"; nav.setAttribute("aria-label", "more pages");
            const file = location.pathname.split("/").pop() || "index.html";
            [["faq", "faq.html"], ["privacy", "privacy.html"], ["stack", "stack.html"], ["brand", "brand.html"], ["all pages", "map.html"], ["full ticket form", "ticket.html"], ["view source", "https://github.com/DoniDonka/officialwebsite/blob/main/" + file]].forEach(([t, h]) => {
                const a = document.createElement("a"); a.textContent = t; a.href = h; if (h.startsWith("http")) { a.target = "_blank"; a.rel = "noopener noreferrer"; } nav.appendChild(a); });
            foot.appendChild(nav);
        }
        if (!foot.querySelector(".footer-tools")) {
            const box = document.createElement("div"); box.className = "footer-tools";
            const snowBtn = document.createElement("button"); snowBtn.type = "button"; snowBtn.className = "reset-settings"; snowBtn.dataset.look = "snow";
            snowBtn.textContent = "snow: " + (store.get("dd-snow") === "off" ? "off" : "on");
            snowBtn.addEventListener("click", () => { if (window.ddSnowApi) window.ddSnowApi.setOn(!window.ddSnowApi.isOn()); });
            box.appendChild(snowBtn);

            const verBtn = document.createElement("button"); verBtn.type = "button"; verBtn.className = "reset-settings"; verBtn.dataset.look = "version";
            verBtn.textContent = "version: " + (isClassic() ? "classic" : "new");
            verBtn.addEventListener("click", () => {
                if (isClassic()) store.del("dd-version"); else store.set("dd-version", "classic");
                window.ddApplyVersion();
            });
            box.appendChild(verBtn);

            ["accent", "text"].forEach((k) => { const b = document.createElement("button"); b.type = "button"; b.className = "reset-settings"; b.dataset.look = k;
                b.addEventListener("click", () => { const list = k === "accent" ? ACCENTS : TEXTS, key = k === "accent" ? "dd-accent" : "dd-text", cur = store.get(key) || list[0];
                    const next = list[(list.indexOf(cur) + 1) % list.length]; if (next === list[0]) store.del(key); else store.set(key, next); window.ddApplyLook(); }); box.appendChild(b); });
            foot.appendChild(box);
        }
    }

    function homeStats() {
        const els = Array.from(document.querySelectorAll(".home-stat-num[data-count]"));
        if (!els.length) return;
        const finish = (el) => { el.textContent = el.dataset.count + (el.dataset.suffix || ""); el.dataset.counted = "1"; };
        if (motionOff() || !("IntersectionObserver" in window)) { els.forEach(finish); return; }
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target; obs.unobserve(el);
                if (el.dataset.counted) return;
                el.dataset.counted = "1";
                const target = Number(el.dataset.count) || 0, suffix = el.dataset.suffix || "", t0 = performance.now();
                const step = (now) => {
                    const k = Math.min(1, (now - t0) / 850);
                    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suffix;
                    if (k < 1) requestAnimationFrame(step); else el.textContent = target + suffix;
                };
                requestAnimationFrame(step);
            });
        }, { threshold: 0.25 });
        els.forEach((el) => { if (!el.dataset.counted) io.observe(el); });
    }

    function overhaulModal() {
        const KEY = "dd-overhaul-seen", VERSION = "2026-12-v3";
        if (store.get(KEY) === VERSION || isClassic() || document.querySelector(".dd-update-modal")) return;
        const dlg = document.createElement("dialog");
        dlg.className = "dd-update-modal";
        dlg.setAttribute("aria-labelledby", "dd-modal-title");
        dlg.innerHTML =
            '<p class="dd-modal-kicker">site update · dec 2026</p>' +
            '<h2 id="dd-modal-title">hey! big update just dropped.</h2>' +
            '<p class="dd-modal-body">new home layout with a ZeroCoord v1.0 showcase &amp; apk download, live github activity, ctrl+k quick jump, hcaptcha verification on contact forms, snow toggle, fixed music visualizer, and a settings menu (press s) to switch back to the classic version anytime.</p>' +
            '<div class="dd-modal-actions"><button type="button" class="primary-action" data-modal="updates">see what changed <span>→</span></button><button type="button" class="secondary-action" data-modal="close">got it</button></div>';
        document.body.appendChild(dlg);
        const closeIt = () => { store.set(KEY, VERSION); if (dlg.open) dlg.close(); };
        dlg.querySelector('[data-modal="close"]').addEventListener("click", closeIt);
        dlg.querySelector('[data-modal="updates"]').addEventListener("click", () => { closeIt(); window.ddOpen("updates.html"); });
        dlg.addEventListener("cancel", () => { store.set(KEY, VERSION); });
        dlg.addEventListener("click", (e) => { if (e.target === dlg) closeIt(); });
        setTimeout(() => {
            if (!isClassic() && store.get(KEY) !== VERSION && !dlg.open) {
                try { dlg.showModal(); } catch { dlg.setAttribute("open", ""); }
            }
        }, 700);
    }
    function faqInit() {
        const list = document.getElementById("faq-list"); if (!list || list.dataset.fx) return; list.dataset.fx = "1";
        const items = Array.from(list.querySelectorAll("details")), search = document.getElementById("faq-search"), count = document.getElementById("faq-count"), none = document.getElementById("faq-none"), all = document.getElementById("faq-all");
        search.addEventListener("input", () => { const q = search.value.trim().toLowerCase(); let n = 0; items.forEach((d) => { const hit = !q || d.textContent.toLowerCase().includes(q); d.hidden = !hit; if (hit) n++; }); count.textContent = q ? n + " of " + items.length : ""; none.hidden = n > 0; });
        all.addEventListener("click", () => { const open = all.getAttribute("aria-pressed") !== "true"; all.setAttribute("aria-pressed", String(open)); all.textContent = open ? "close all" : "open all"; items.forEach((d) => { if (!d.hidden) d.open = open; }); });
    }
    async function stackInit() {
        const chips = document.getElementById("stack-chips"), list = document.getElementById("stack-list"); if (!chips || chips.dataset.fx) return; chips.dataset.fx = "1";
        try {
            const r = await fetch("projects.html"); if (!r.ok) throw new Error("x");
            const doc = new DOMParser().parseFromString(await r.text(), "text/html"), count = {}, rows = [];
            doc.querySelectorAll(".project-filter-card").forEach((c) => { const name = c.querySelector("h2").textContent.replace("↗", "").trim(), tags = Array.from(c.querySelectorAll(".project-tags span")).map((s) => s.textContent.trim().toLowerCase()); tags.forEach((t) => { count[t] = (count[t] || 0) + 1; }); rows.push([name, tags]); });
            chips.textContent = ""; Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([t, n]) => { const a = document.createElement("a"), s = document.createElement("small"); a.className = "stack-chip"; a.href = "projects.html?q=" + encodeURIComponent(t); a.textContent = t; s.textContent = n; a.append(s); chips.appendChild(a); });
            list.textContent = ""; rows.forEach(([name, tags]) => { const d = document.createElement("div"), h = document.createElement("b"), p = document.createElement("span"); d.className = "stack-row"; h.textContent = name; p.textContent = tags.join(" · ") || "no tags yet"; d.append(h, p); list.appendChild(d); });
        } catch { chips.textContent = "couldn't load the project list. open the projects page instead."; }
    }
    document.addEventListener("click", (e) => { const sw = e.target.closest && e.target.closest(".swatch"); if (!sw) return;
        navigator.clipboard.writeText(sw.dataset.hex).then(() => window.ddToast("copied", sw.dataset.hex, 2200), () => window.ddToast("couldn't copy", "your browser blocked it.", 2500)); });
    window.addEventListener("offline", () => window.ddToast("you're offline", "pages you've already opened keep working. sending a ticket won't.", 6000));
    window.addEventListener("online", () => window.ddToast("back online", "", 2500));

    function page() {
        const main = document.querySelector("main");
        if (main && !main.id) main.id = "main";
        if (main && !document.querySelector(".skip-link")) {
            const a = document.createElement("a"); a.className = "skip-link"; a.href = "#main"; a.textContent = "skip to content"; document.body.prepend(a);
        }
        document.querySelectorAll(".copy-box[data-copy]").forEach((box) => {
            if (box.querySelector(".copy-btn")) return;
            const btn = document.createElement("button"); btn.type = "button"; btn.className = "copy-btn"; btn.textContent = "copy"; btn.setAttribute("aria-label", "copy " + (box.querySelector(".copy-label") || {}).textContent);
            btn.addEventListener("click", async () => {
                try { await navigator.clipboard.writeText(box.dataset.copy); btn.textContent = "copied"; window.ddToast("copied", box.dataset.copy, 2200); }
                catch { btn.textContent = "press ctrl+c"; window.ddToast("couldn't copy", "your browser blocked it, so select the text and copy it yourself.", 3500); }
                setTimeout(() => { btn.textContent = "copy"; }, 1800);
            });
            box.append(btn);
        });
        const foot = document.querySelector(".site-footer");
        if (foot && !foot.querySelector(".footer-links")) {
            const nav = document.createElement("nav"); nav.className = "footer-links"; nav.setAttribute("aria-label", "footer links");
            [["github", "https://github.com/DoniDonka"], ["youtube", "https://www.youtube.com/@schoolinformer177"], ["roblox", "https://www.roblox.com/search/users?keyword=DoniDonka"], ["projects", "projects.html"], ["shortcuts", "keys.html"], ["report a problem", "contact.html?topic=bug"], ["feed", "feed.xml"]].forEach(([t, h]) => {
                const a = document.createElement("a"); a.textContent = t; a.href = h; if (h.startsWith("http") || h.endsWith(".xml")) { a.target = "_blank"; a.rel = "noopener noreferrer"; } nav.appendChild(a);
            });
            foot.appendChild(nav);
        }
        renderSecretLinks();
        const tt = document.title.replace(/^♪ /, ""), au = document.getElementById("background-audio"); document.title = au && !au.paused ? "♪ " + tt : tt;
        const av = document.querySelector(".avatar"), img = document.querySelector(".avatar-image");
        if (av && img && !av.dataset.fx) { av.dataset.fx = "1"; av.addEventListener("click", () => {
            img.classList.remove("is-kick"); void img.offsetWidth; img.classList.add("is-kick");
            const now = Date.now(); clicks.push(now); while (clicks.length && now - clicks[0] > 4000) clicks.shift(); if (clicks.length >= 7) { clicks.length = 0; unlock("stats"); }
        }); }
        const nf = document.querySelector(".not-found-links");
        if (nf && !document.querySelector(".not-found-path")) { const c = document.createElement("p"); c.className = "not-found-path"; c.textContent = "you asked for: " + location.pathname; nf.before(c); }
        whatsNew();
        // "/" jumps to project search
        const search = document.getElementById("project-search");
        if (search && !search.dataset.fx) { search.dataset.fx = "1";
            search.addEventListener("keydown", (e) => { if (e.key === "Escape" && search.value) { search.value = ""; search.dispatchEvent(new Event("input", { bubbles: true })); } });
            const onKey = (e) => { if (e.key === "/" && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); search.focus(); } };
            document.addEventListener("keydown", onKey); (window.__ddCleanup || []).push(() => document.removeEventListener("keydown", onKey)); }
    }

    // on the homepage the player sits inside an animated block, which breaks position:fixed. move it to the shell before anything binds to it.
    const shell = document.querySelector(".site-shell"), pl = document.querySelector(".music-player-global");
    if (shell && pl && pl.parentElement !== shell) shell.appendChild(pl);

    function projectsAndReset() {
        const grid = document.querySelector(".project-filter-grid"), sort = document.querySelector(".project-sort");
        if (grid && sort && !sort.dataset.fx) {
            sort.dataset.fx = "1"; Array.from(grid.children).forEach((c, i) => { c.dataset.i = i; });
            sort.addEventListener("click", () => {
                const az = sort.getAttribute("aria-pressed") !== "true";
                sort.setAttribute("aria-pressed", String(az)); sort.textContent = "sort: " + (az ? "a–z" : "default");
                const kids = Array.from(grid.children), before = new Map(kids.map((c) => [c, c.getBoundingClientRect()]));
                kids.sort((a, b) => az ? a.querySelector("h2").textContent.localeCompare(b.querySelector("h2").textContent) : a.dataset.i - b.dataset.i).forEach((c) => grid.appendChild(c));
                if (!prefersLess() && !document.documentElement.classList.contains("user-reduced-motion")) kids.forEach((c) => {
                    const a = before.get(c), b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
                    if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
                });
            });
        }
        const buttons = Array.from(document.querySelectorAll("[data-project-filter]"));
        buttons.forEach((btn) => btn.addEventListener("click", () => {
            const v = btn.dataset.projectFilter; history.replaceState(history.state, "", v === "all" ? location.pathname : "#" + v);
        }));
        const qs = new URLSearchParams(location.search).get("q"), si = document.getElementById("project-search");
        if (qs && si && !si.dataset.q) { si.dataset.q = "1"; si.value = qs; si.dispatchEvent(new Event("input", { bubbles: true })); }
        const want = decodeURIComponent(location.hash.slice(1));
        const hit = buttons.find((btn) => btn.dataset.projectFilter === want && want !== "all");
        if (hit) hit.click();

        const note = document.querySelector(".footer-note");
        if (note && !note.querySelector(".reset-settings")) {
            const b = document.createElement("button"); b.type = "button"; b.className = "reset-settings"; b.textContent = "reset site settings";
            b.addEventListener("click", () => {
                resetAllSettings();
                b.textContent = "settings reset";
                setTimeout(() => { b.textContent = "reset site settings"; }, 2200);
            });
            note.append(" · ", b);
        }
    }

    // real repo info from github's public api (updated date + language). fails quietly; nothing is invented.
    function repoInfo() {
        const rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
        const ago = (iso) => { const d = Math.round((new Date(iso) - Date.now()) / 864e5);
            return Math.abs(d) < 1 ? "today" : Math.abs(d) < 60 ? rel.format(d, "day") : Math.abs(d) < 700 ? rel.format(Math.round(d / 30), "month") : rel.format(Math.round(d / 365), "year"); };
        document.querySelectorAll('.project-filter-card[href^="https://github.com/DoniDonka/"]').forEach(async (card) => {
            const repo = new URL(card.href).pathname.split("/").filter(Boolean)[1];
            if (!repo || card.querySelector(".repo-live")) return;
            const key = "dd-gh-" + repo; let data = null;
            try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.t < 9e5) data = c.d; } catch {}
            try {
                if (!data) { const r = await fetch("https://api.github.com/repos/DoniDonka/" + repo); if (!r.ok) return; data = await r.json();
                    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: { pushed_at: data.pushed_at, language: data.language } })); } catch {} }
                if (!data.pushed_at || !card.isConnected || card.querySelector(".repo-live")) return;
                const s = document.createElement("span"); s.className = "repo-live";
                s.textContent = "last pushed " + ago(data.pushed_at) + (data.language ? " · " + data.language : ""); card.appendChild(s);
            } catch {}
        });
    }

    // share button where the browser supports it
    function shareButton() {
        const note = document.querySelector(".footer-note");
        if (!navigator.share || !note || note.querySelector(".share-page")) return;
        const b = document.createElement("button"); b.type = "button"; b.className = "reset-settings share-page"; b.textContent = "share";
        b.addEventListener("click", () => navigator.share({ title: document.title, url: location.href }).catch(() => {}));
        note.append(" · ", b);
    }

    // watermark parallax: one passive scroll listener for the whole session, batched with rAF
    let wmTick = false;
    window.addEventListener("scroll", () => { const h = document.querySelector(".site-header"); if (h) h.classList.toggle("is-scrolled", scrollY > 12); }, { passive: true });
    window.addEventListener("scroll", () => {
        if (wmTick || prefersLess() || document.documentElement.classList.contains("user-reduced-motion")) return;
        wmTick = true;
        requestAnimationFrame(() => { document.documentElement.style.setProperty("--wm", Math.min(scrollY * 0.04, 36) + "px"); document.documentElement.style.setProperty("--sy", scrollY + "px"); document.documentElement.style.setProperty("--prog", Math.min(100, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100)).toFixed(1)); wmTick = false; });
    }, { passive: true });

    async function zerocoordInit() {
        const notes = document.getElementById("zc-notes"), dl = document.getElementById("zc-dl");
        if (!notes && !dl) return;
        const container = notes || dl;
        if (container.dataset.fx) return;
        container.dataset.fx = "1";
        try {
            const res = await fetch("zerocoord.json");
            if (!res.ok) return;
            const d = await res.json();
            if (dl && d.apkFile) dl.setAttribute("href", d.apkFile);
            if (dl && d.versionName && d.sizeLabel) {
                const arrow = dl.querySelector("span");
                dl.textContent = "download apk · v" + d.versionName + " (" + d.sizeLabel + ") ";
                if (arrow) dl.appendChild(arrow);
            }
            const setMeta = (k, v) => { const el = document.querySelector('[data-zc="' + k + '"]'); if (el && v) el.textContent = v; };
            setMeta("version", d.versionName ? "v" + d.versionName : "");
            setMeta("android", d.minAndroid || "");
            setMeta("package", d.package || "");
            setMeta("size", d.sizeLabel || "");
            if (notes && Array.isArray(d.notes) && d.notes.length) {
                notes.textContent = "";
                d.notes.forEach((line) => { const li = document.createElement("li"); li.textContent = line; notes.appendChild(li); });
            }
        } catch {}
    }

    function galleryFilter() {
        const bar = document.getElementById("gallery-filters");
        if (!bar || bar.dataset.fx) return;
        bar.dataset.fx = "1";
        const btns = Array.from(bar.querySelectorAll("[data-gallery-filter]"));
        const groups = Array.from(document.querySelectorAll(".gallery-section[data-gallery-group]"));
        const setFilter = (val) => {
            btns.forEach((b) => {
                const active = b.dataset.galleryFilter === val;
                b.classList.toggle("is-active", active);
                b.setAttribute("aria-pressed", String(active));
            });
            groups.forEach((g) => { g.hidden = val !== "all" && g.dataset.galleryGroup !== val; });
        };
        btns.forEach((b) => b.addEventListener("click", () => setFilter(b.dataset.galleryFilter)));
    }

    function revealPolish() {
        if (isClassic() || motionOff() || !("IntersectionObserver" in window)) return;
        const targets = Array.from(document.querySelectorAll(".info-card, .gallery-tile, .home-stat, .update-item"))
            .filter((el) => !el.classList.contains("dd-fade-in"));
        if (!targets.length) return;
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                obs.unobserve(el);
                el.classList.add("is-in");
                setTimeout(() => { el.style.transitionDelay = ""; }, 450);
            });
        }, { threshold: 0.05, rootMargin: "0px 0px -16px 0px" });
        targets.forEach((el, idx) => {
            const rect = el.getBoundingClientRect();
            el.classList.add("dd-fade-in");
            if (rect.top < window.innerHeight - 20) {
                el.classList.add("is-in");
            } else {
                el.style.transitionDelay = ((idx % 5) * 35) + "ms";
                io.observe(el);
            }
        });
    }

    // Web3Forms explicit hCaptcha loader (works cleanly across SPA navigation)
    const HC_SITEKEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
    const hcWaiters = [];
    let hcState = "idle";
    window.__ddHCaptchaReady = () => {
        hcState = "ready";
        while (hcWaiters.length) { const fn = hcWaiters.shift(); try { fn(true); } catch {} }
    };
    window.ddMountHCaptcha = (container) => {
        if (!container) return { getToken: () => "", reset: () => {}, isReady: () => false };
        let widgetId = null;
        const mount = () => {
            if (!window.hcaptcha || widgetId !== null || !container.isConnected) return;
            container.textContent = "";
            widgetId = window.hcaptcha.render(container, {
                sitekey: HC_SITEKEY,
                theme: "dark",
                size: window.innerWidth < 380 ? "compact" : "normal"
            });
        };
        const showErr = () => {
            if (widgetId !== null || !container.isConnected) return;
            container.textContent = "";
            const p = document.createElement("p");
            p.className = "dd-captcha-fallback";
            p.textContent = "verification couldn't load (check adblocker or network). you can still copy your message below.";
            container.appendChild(p);
        };
        if (window.hcaptcha && typeof window.hcaptcha.render === "function") {
            hcState = "ready";
            mount();
        } else if (hcState === "error") {
            showErr();
        } else {
            hcWaiters.push((ok) => ok ? mount() : showErr());
            if (hcState === "idle") {
                hcState = "loading";
                const s = document.createElement("script");
                s.src = "https://js.hcaptcha.com/1/api.js?recaptchacompat=off&render=explicit&onload=__ddHCaptchaReady";
                s.async = true; s.defer = true;
                s.onerror = () => {
                    hcState = "error";
                    while (hcWaiters.length) { const fn = hcWaiters.shift(); try { fn(false); } catch {} }
                };
                document.head.appendChild(s);
            }
        }
        return {
            getToken: () => (widgetId !== null && window.hcaptcha ? window.hcaptcha.getResponse(widgetId) : ""),
            reset: () => { if (widgetId !== null && window.hcaptcha) { try { window.hcaptcha.reset(widgetId); } catch {} } },
            isReady: () => widgetId !== null
        };
    };

    // Ctrl+K Quick Jump Navigator
    function jumpInit() {
        let dlg = document.getElementById("dd-jump-modal");
        if (!dlg) {
            dlg = document.createElement("dialog");
            dlg.id = "dd-jump-modal";
            dlg.className = "dd-jump-modal";
            dlg.setAttribute("aria-label", "quick jump");
            dlg.innerHTML =
                '<div class="dd-jump-head"><input id="dd-jump-input" type="search" placeholder="jump to a page or action..." autocomplete="off" aria-label="search pages and actions"><span class="dd-jump-esc">esc</span></div>' +
                '<ul class="dd-jump-list" id="dd-jump-list" role="listbox"></ul>';
            document.body.appendChild(dlg);

            const input = dlg.querySelector("#dd-jump-input");
            const list = dlg.querySelector("#dd-jump-list");
            let visibleItems = [], activeIdx = 0;

            const buildItems = () => {
                const items = [
                    { group: "page", label: "home", sub: "index.html", run: () => window.ddGo("index.html") },
                    { group: "page", label: "projects", sub: "all projects & filters", run: () => window.ddGo("projects.html") },
                    { group: "page", label: "zerocoord", sub: "android app · v1.0 apk", run: () => window.ddGo("zerocoord.html") },
                    { group: "page", label: "gallery", sub: "visuals & artwork", run: () => window.ddGo("gallery.html") },
                    { group: "page", label: "updates", sub: "site changelog", run: () => window.ddGo("updates.html") },
                    { group: "page", label: "about", sub: "background & stack", run: () => window.ddGo("about.html") },
                    { group: "page", label: "links", sub: "github, youtube, roblox", run: () => window.ddGo("links.html") },
                    { group: "page", label: "contact", sub: "send a support ticket", run: () => window.ddGo("contact.html") },
                    { group: "page", label: "full ticket form", sub: "extended ticket form", run: () => window.ddGo("ticket.html") },
                    { group: "page", label: "faq", sub: "common questions", run: () => window.ddGo("faq.html") },
                    { group: "page", label: "stack", sub: "tools used across projects", run: () => window.ddGo("stack.html") },
                    { group: "page", label: "brand", sub: "colors, fonts & assets", run: () => window.ddGo("brand.html") },
                    { group: "page", label: "privacy", sub: "what's stored & sent", run: () => window.ddGo("privacy.html") },
                    { group: "page", label: "shortcuts", sub: "keyboard shortcuts", run: () => window.ddGo("keys.html") }
                ];
                found().forEach((id) => {
                    const s = SECRETS[id];
                    if (s) items.push({ group: "hidden", label: s.name, sub: s.href, run: () => window.ddGo(s.href) });
                });
                items.push(
                    { group: "action", label: "toggle snow", sub: "on / off", run: () => window.ddSnowApi && window.ddSnowApi.setOn(!window.ddSnowApi.isOn()) },
                    { group: "action", label: "play / pause music", sub: "moog city", run: () => { const a = document.getElementById("background-audio"); if (a) a.paused ? a.play().catch(() => {}) : a.pause(); } },
                    { group: "action", label: "toggle music visualizer", sub: "expand or hide vis strip", run: () => document.querySelector(".music-vis-toggle")?.click() },
                    { group: "action", label: "switch classic / new version", sub: "toggle oct 2026 look", run: () => { if (isClassic()) store.del("dd-version"); else store.set("dd-version", "classic"); window.ddApplyVersion(); } },
                    { group: "action", label: "cycle accent color", sub: "gray / purple / ice / green", run: () => { const cur = store.get("dd-accent") || ACCENTS[0]; const next = ACCENTS[(ACCENTS.indexOf(cur) + 1) % ACCENTS.length]; if (next === ACCENTS[0]) store.del("dd-accent"); else store.set("dd-accent", next); window.ddApplyLook(); } },
                    { group: "action", label: "open settings", sub: "shortcut: s", run: () => document.getElementById("dd-settings-btn")?.click() }
                );
                return items;
            };

            const render = () => {
                const q = input.value.trim().toLowerCase();
                visibleItems = buildItems().filter((it) => !q || (it.label + " " + it.sub + " " + it.group).toLowerCase().includes(q));
                activeIdx = Math.min(activeIdx, Math.max(0, visibleItems.length - 1));
                list.textContent = "";
                if (!visibleItems.length) {
                    const empty = document.createElement("li"); empty.className = "dd-jump-empty"; empty.textContent = "nothing matched that.";
                    list.appendChild(empty); return;
                }
                visibleItems.forEach((it, idx) => {
                    const li = document.createElement("li");
                    li.setAttribute("role", "option");
                    li.setAttribute("aria-selected", String(idx === activeIdx));
                    li.className = idx === activeIdx ? "is-active" : "";
                    const tag = document.createElement("span"); tag.className = "dd-jump-tag"; tag.textContent = it.group;
                    const title = document.createElement("strong"); title.textContent = it.label;
                    const sub = document.createElement("small"); sub.textContent = it.sub;
                    li.append(tag, title, sub);
                    li.addEventListener("click", () => { dlg.close(); it.run(); });
                    list.appendChild(li);
                });
            };

            const openJump = () => {
                if (isClassic()) return;
                input.value = ""; activeIdx = 0; render();
                if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute("open", ""); } }
                input.focus();
            };

            input.addEventListener("input", () => { activeIdx = 0; render(); });
            input.addEventListener("keydown", (e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); if (visibleItems.length) { activeIdx = (activeIdx + 1) % visibleItems.length; render(); } }
                else if (e.key === "ArrowUp") { e.preventDefault(); if (visibleItems.length) { activeIdx = (activeIdx - 1 + visibleItems.length) % visibleItems.length; render(); } }
                else if (e.key === "Enter" && visibleItems[activeIdx]) { e.preventDefault(); const fn = visibleItems[activeIdx].run; dlg.close(); fn(); }
            });
            dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
            document.addEventListener("keydown", (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !isClassic()) {
                    e.preventDefault();
                    if (dlg.open) dlg.close(); else openJump();
                }
            });
            dlg._open = openJump;
        }

        const btn = document.getElementById("dd-jump-btn");
        if (btn && !btn.dataset.fx) {
            btn.dataset.fx = "1";
            btn.addEventListener("click", () => dlg._open && dlg._open());
        }
    }

    // Live GitHub recent repositories on home page (15 min cache, clean fallback)
    async function githubLive() {
        const box = document.getElementById("gh-recent");
        if (!box || box.dataset.fx) return;
        box.dataset.fx = "1";
        const key = "dd-gh-recent-v1";
        let repos = null;
        try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.t < 9e5) repos = c.d; } catch {}
        try {
            if (!repos) {
                const res = await fetch("https://api.github.com/users/DoniDonka/repos?sort=pushed&per_page=8");
                if (!res.ok) return;
                const raw = await res.json();
                repos = raw.filter((r) => !r.fork).slice(0, 6).map((r) => ({
                    name: r.name, url: r.html_url, desc: r.description || "", lang: r.language || "", stars: r.stargazers_count || 0, pushed: r.pushed_at
                }));
                try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: repos })); } catch {}
            }
            if (!Array.isArray(repos) || !repos.length || !box.isConnected) return;
            const rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
            const ago = (iso) => { const d = Math.round((new Date(iso) - Date.now()) / 864e5);
                return Math.abs(d) < 1 ? "today" : Math.abs(d) < 60 ? rel.format(d, "day") : Math.abs(d) < 700 ? rel.format(Math.round(d / 30), "month") : rel.format(Math.round(d / 365), "year"); };
            box.textContent = "";
            repos.forEach((r) => {
                const a = document.createElement("a");
                a.className = "gh-card"; a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer";
                const top = document.createElement("div"); top.className = "gh-top";
                const name = document.createElement("strong"); name.textContent = r.name;
                const arrow = document.createElement("span"); arrow.textContent = "↗";
                top.append(name, arrow);
                const desc = document.createElement("p"); desc.textContent = r.desc || "public repository on github";
                const meta = document.createElement("div"); meta.className = "gh-meta";
                const parts = [];
                if (r.lang) parts.push(r.lang.toLowerCase());
                if (r.stars > 0) parts.push("★ " + r.stars);
                if (r.pushed) parts.push("pushed " + ago(r.pushed));
                meta.textContent = parts.join(" · ");
                a.append(top, desc, meta);
                box.appendChild(a);
            });
        } catch {}
    }

    window.ddInitFx = () => { track(); stars(); snow(); player(); page(); footerExtras(); faqInit(); stackInit(); zerocoordInit(); galleryFilter(); githubLive(); jumpInit(); window.ddApplyLook(); window.ddApplyVersion(); settingsInit(); secretPages(); projectsAndReset(); repoInfo(); shareButton(); anchorsAndPager(); homeStats(); revealPolish(); overhaulModal(); };
    window.ddReady(window.ddInitFx);
})();
