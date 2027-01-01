/* extras: plain js, no libraries. ddInitFx re-runs after page swaps; the player bits only bind once. */
(function () {
    "use strict";
    const prefersLess = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionOff = () => prefersLess() || document.documentElement.classList.contains("user-reduced-motion");
    const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
                    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
                    del: (k) => { try { localStorage.removeItem(k); } catch {} } };
    const VERSIONS = ["new", "classic", "beta"];
    const getVersion = () => { const v = store.get("dd-version"); return VERSIONS.includes(v) ? v : "new"; };
    const isClassic = () => getVersion() === "classic";
    const isBeta = () => getVersion() === "beta";
    const OVERHAUL = "2026-12-v5";
    // read before anything is counted, so the overhaul note only goes to people who were here before
    const wasHereBefore = Boolean(store.get("dd-first")) || Number(store.get("donidonka-site-visits-v1") || 0) > 1;
    const VERSION_NOTES = { new: "switched to the normal site.", classic: "back to the classic oct 2026 look.", beta: "this one is still being worked on. switch back any time in settings." };
    if (!wasHereBefore) store.set("dd-overhaul-seen", OVERHAUL);   // first visit: nothing to compare it to, so no popup
    window.ddGetVersion = getVersion;
    window.ddSetVersion = (v, quiet) => {
        if (!VERSIONS.includes(v)) return;
        if (v === "new") store.del("dd-version"); else store.set("dd-version", v);
        if (window.ddGlide && !quiet) window.ddGlide("look", () => { window.ddApplyVersion(); if (window.ddMotionInit) window.ddMotionInit(); }); else window.ddApplyVersion();
        if (!quiet) window.ddToast("version: " + (v === "beta" ? "new ui beta" : v), VERSION_NOTES[v], 3200);
    };
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-set-version]"); if (b) window.ddSetVersion(b.dataset.setVersion); });

    window.ddToast = (title, msg, ms = 4500, href) => {
        let box = document.querySelector(".dd-toasts");
        if (!box) { box = document.createElement("div"); box.className = "dd-toasts"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
        const t = document.createElement("div"); t.className = "dd-toast"; t.innerHTML = "<strong></strong><span></span>";
        t.style.setProperty("--dur", ms + "ms"); t.firstChild.textContent = title; t.lastChild.textContent = msg; if (href) { const a = document.createElement("a"); a.className = "dd-toast-link"; a.href = href; a.textContent = "open →"; t.appendChild(a); } box.appendChild(t);
        setTimeout(() => { t.classList.add("is-out"); setTimeout(() => t.remove(), 300); }, ms);
    };
    // effects: auto turns itself down if the device can't keep up
    const EFFECTS = ["auto", "full", "light"];
    const effects = () => { const v = store.get("dd-effects"); return EFFECTS.includes(v) ? v : "auto"; };
    const slowBefore = () => { try { return sessionStorage.getItem("dd-slow") === "1"; } catch { return false; } };
    const applyEffects = () => { const m = effects(); document.documentElement.classList.toggle("dd-lite", m === "light" || (m === "auto" && (slowBefore() || Boolean(navigator.connection && navigator.connection.saveData))));
        if (window.ddSnowApi) window.ddSnowApi.sync(); if (window.ddBetaSync) window.ddBetaSync(); if (window.ddCursorSync) window.ddCursorSync(); if (window.ddSyncSettings) window.ddSyncSettings(); if (window.ddLively) window.ddLively(); };
    applyEffects();
    const timeFrames = () => {
        if (effects() !== "auto" || document.hidden || document.documentElement.classList.contains("dd-lite") || motionOff()) return;
        const gaps = []; let prev = 0;
        const step = (t) => { if (document.hidden) return; if (prev) gaps.push(t - prev); prev = t; if (gaps.length < 100) { requestAnimationFrame(step); return; }
            gaps.sort((a, b) => a - b); if (gaps[50] < 30) return;
            try { sessionStorage.setItem("dd-slow", "1"); } catch {} applyEffects(); window.ddToast("turned some effects down", "the page was running slow. you can change that in settings.", 5000); };
        requestAnimationFrame(step);
    };
    window.addEventListener("load", () => setTimeout(timeFrames, 3500));
    document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("dd-paused", document.hidden));
    // a plane going over, very small: two lights, one of them blinking
    const plane = () => { if (document.querySelector(".dd-plane")) return; const el = document.createElement("div"); el.className = "dd-plane"; el.setAttribute("aria-hidden", "true"); el.innerHTML = "<i></i><i></i>"; (document.querySelector(".dd-stars") || document.body).appendChild(el);
        const y = innerHeight * (.12 + Math.random() * .4), flip = Math.random() < .5, a = flip ? innerWidth + 20 : -20, b = flip ? -20 : innerWidth + 20; el.animate([{ transform: `translate3d(${a}px,${y}px,0)` }, { transform: `translate3d(${b}px,${y - 60 - Math.random() * 60}px,0)` }], { duration: 24000 + innerWidth * 8, easing: "linear" }).onfinish = () => el.remove(); };
    const shootLoop = () => {
        const wait = 14000 + Math.random() * 18000;
        setTimeout(() => {
            if (!document.hidden && !prefersLess() && !document.documentElement.classList.contains("user-reduced-motion") && !document.documentElement.classList.contains("dd-lite")) {
                if (Math.random() < .45 && !isClassic()) { plane(); shootLoop(); return; }
                const el = document.createElement("div"); el.className = "dd-shoot"; document.body.appendChild(el);
                const x = Math.random() * innerWidth * .6, y = Math.random() * innerHeight * .4;
                el.animate([{ transform: `translate(${x}px,${y}px) rotate(28deg)`, opacity: 0 }, { opacity: .8, offset: .2 }, { transform: `translate(${x + 420}px,${y + 222}px) rotate(28deg)`, opacity: 0 }], { duration: 1100, easing: "ease-out" }).onfinish = () => el.remove();
            }
            shootLoop();
        }, wait);
    };
    setTimeout(shootLoop, 0);

    // background: two star canvases that are drawn once, and the watermark on its own layer.
    // moving them only touches their own transform, so the rest of the page never has to be worked out again.
    let markIn = null, nearStars = null;
    function stars() {
        if (document.querySelector(".dd-stars")) return;
        const box = document.createElement("div"); box.className = "dd-stars"; box.setAttribute("aria-hidden", "true");
        [38, 22].forEach((n) => {   // the old layers, still used by classic
            const layer = document.createElement("i"), dots = [];
            for (let k = 0; k < n; k++) dots.push(`${Math.random() * 100}vw ${Math.random() * 100}vh 0 0 #bdbdbd`);
            layer.style.boxShadow = dots.join(","); box.appendChild(layer);
        });
        const glow = document.createElement("div"); glow.className = "dd-glow"; box.append(glow);
        const skies = [["far", 11000, .9, .5], ["near", 30000, 1.5, .8]].map(([name, area, size, bright]) => { const c = document.createElement("canvas"); c.className = "dd-sky dd-sky-" + name; box.append(c); return { c, area, size, bright }; });
        nearStars = skies[1].c;
        let seenW = 0, seenH = 0;
        const paint = () => {
            if (innerWidth === seenW && Math.abs(innerHeight - seenH) < 140) return;   // phone address bars resize the window all the time
            seenW = innerWidth; seenH = innerHeight; const d = Math.min(devicePixelRatio || 1, 2), h = innerHeight + 160;
            skies.forEach(({ c, area, size, bright }) => { c.width = innerWidth * d; c.height = h * d; c.style.height = h + "px"; const g = c.getContext("2d"); g.scale(d, d); g.fillStyle = "#e4e4e4";
                for (let i = Math.round(innerWidth * h / area); i--;) { g.globalAlpha = .12 + Math.random() * bright * .75; g.beginPath(); g.arc(Math.random() * innerWidth, Math.random() * h, .35 + Math.random() * (size - .35), 0, 7); g.fill(); } });
        };
        paint(); let wait = 0; addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(paint, 200); });
        const mark = document.createElement("div"); mark.className = "dd-mark"; mark.setAttribute("aria-hidden", "true"); markIn = document.createElement("div"); mark.append(markIn);
        document.body.prepend(box, mark); document.documentElement.classList.add("has-mark");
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

        let drawnAt = 0;
        const draw = (now) => {
            cancelAnimationFrame(raf);
            if (now && now - drawnAt < 30 && !audio.paused && !document.hidden) { raf = requestAnimationFrame(draw); return; }
            drawnAt = now || 0;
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
        // starts small so it doesn't sit on top of the page. classic keeps its old big player, beta docks it along the bottom
        const applySize = () => { const saved = store.get("dd-player-mini");
            setMini(saved !== null ? saved === "1" : isClassic() ? innerHeight < 520 : isBeta() ? innerWidth < 900 : true); };
        applySize(); p.dataset.ready = "1";
        mini.addEventListener("click", () => { const on = !p.classList.contains("is-mini"), swap = () => setMini(on); if (window.ddGlide) window.ddGlide("player", swap); else swap(); store.set("dd-player-mini", on ? "1" : "0"); });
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
        document.addEventListener("visibilitychange", () => draw());
        window.addEventListener("resize", () => { if (!visStrip.hidden) sizeCanvas(visCv, Math.max(200, visStrip.clientWidth || p.clientWidth - 24), 42); });
        window.ddPlayerApi = { setMini, applySize, setLoop, syncVis, cycleVisStyle, getStyle: () => eqStyle, setStyle: (s) => { if (VIS_STYLES.includes(s)) { eqStyle = s; store.set("dd-eq-style", s); visLabel.textContent = s; draw(); } } };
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
        setTimeout(() => { if (audio.paused && !window.ddUpdateNote && !sessionStorage.getItem("dd-music-toast")) { try { sessionStorage.setItem("dd-music-toast", "1"); } catch {} window.ddToast("music is paused", "your browser blocks autoplay with sound. press play on the player to start it."); } }, 2400);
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

    // the watermark leans a few px away from the mouse and drifts as you scroll
    let mx = 0, my = 0, layerTick = false;
    const lite = () => document.documentElement.classList.contains("dd-lite");
    const moveLayers = () => { layerTick = false; if (motionOff() || lite()) return;
        if (markIn) markIn.style.transform = `translate3d(${mx.toFixed(1)}px,${(my + Math.min(scrollY * .04, 36)).toFixed(1)}px,0)`;
        if (nearStars) nearStars.style.transform = `translate3d(0,${-Math.min(scrollY * .03, 150).toFixed(1)}px,0)`; };
    const queueLayers = () => { if (!layerTick) { layerTick = true; requestAnimationFrame(moveLayers); } };
    if (matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - .5) * -14; my = (e.clientY / innerHeight - .5) * -14; queueLayers(); }, { passive: true });

    document.addEventListener("pointerdown", (e) => {
        const host = e.target.closest && e.target.closest(".primary-action, .secondary-action, .project-filter, .project-sort, .copy-btn");
        if (!host || prefersLess() || document.documentElement.classList.contains("user-reduced-motion")) return;
        host.classList.add("dd-ripple-host");
        const r = host.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement("span");
        s.className = "dd-ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
        host.appendChild(s); setTimeout(() => s.remove(), 600);
    });

    const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
    let landed = false;
    function anchorsAndPager() {
        const used = new Set(Array.from(document.querySelectorAll("[id]")).map((n) => n.id));
        document.querySelectorAll("main h2").forEach((h) => {
            if (h.closest("a, .ddf, #work-notes") || h.querySelector(".anchor-btn")) return;
            if (!h.id) { const base = slug(h.textContent); let id = base, n = 2; while (used.has(id)) id = base + "-" + n++; h.id = id; used.add(id); }
            const b = document.createElement("button"); b.type = "button"; b.className = "anchor-btn"; b.textContent = "#"; b.setAttribute("aria-label", "copy link to this section");
            b.addEventListener("click", async () => { const url = location.origin + location.pathname + "#" + h.id;
                try { await navigator.clipboard.writeText(url); window.ddToast("link copied", url, 2500); } catch { window.ddToast("couldn't copy", "your browser blocked it.", 3000); } });
            h.appendChild(b);
        });
        // these ids don't exist until now, so a link straight to one has to be scrolled to by hand, once
        if (!landed) { landed = true; const spot = window.ddHash() && document.getElementById(window.ddHash()); if (spot && !scrollY) requestAnimationFrame(() => spot.scrollIntoView({ behavior: "instant" })); }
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
        const cols = document.querySelector(".footer-cols"); if (!cols) return; cols.querySelectorAll(".secret-link").forEach((a) => a.remove()); const spot = cols.children[1];
        found().forEach((id) => { const s = SECRETS[id]; if (!s) return; const a = document.createElement("a"); a.className = "secret-link"; a.href = s.href; a.textContent = s.name; spot.append(a); });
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
            else if (!document.querySelector("script[data-lab]")) { const s = document.createElement("script"); s.src = "lab.js?v=20270101a"; s.dataset.lab = "1"; s.onload = () => window.ddLabInit(); document.head.appendChild(s); }
        }
        if (document.getElementById("pad-canvas")) {
            if (window.ddPadInit) window.ddPadInit();
            else if (!document.querySelector("script[data-pad]")) { const s = document.createElement("script"); s.src = "pad.js?v=20270101a"; s.dataset.pad = "1"; s.onload = () => window.ddPadInit(); document.head.appendChild(s); }
        }
        if (document.getElementById("ticket-form")) {
            if (window.ddTicketInit) window.ddTicketInit();
            else if (!document.querySelector("script[data-ticket]")) { const s = document.createElement("script"); s.src = "ticket.js?v=20270101a"; s.dataset.ticket = "1"; s.onload = () => window.ddTicketInit(); document.head.appendChild(s); }
        }
        if (document.getElementById("ddf-form")) {
            if (window.ddFullTicketInit) window.ddFullTicketInit();
            else if (!document.querySelector("script[data-full-ticket]")) { const s = document.createElement("script"); s.src = "ticket-full.js?v=20270101a"; s.dataset.fullTicket = "1"; s.onload = () => window.ddFullTicketInit(); document.head.appendChild(s); }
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
            [localStorage, sessionStorage].forEach((st) => { try { Object.keys(st).filter((k) => /^(ddf?-|donidonka-)/.test(k)).forEach((k) => st.removeItem(k)); } catch {} });
            document.documentElement.classList.remove("high-contrast", "user-reduced-motion");
            const audio = document.getElementById("background-audio"), vol = document.getElementById("music-volume"); if (audio) { audio.volume = 0.3; audio.muted = false; } if (vol) vol.value = "30";
            if (window.ddPlayerApi) { window.ddPlayerApi.applySize(); window.ddPlayerApi.setLoop(true); window.ddPlayerApi.setStyle && window.ddPlayerApi.setStyle("bars"); } renderSecretLinks(); window.ddApplyLook && window.ddApplyLook(); window.ddApplyVersion && window.ddApplyVersion();
            window.ddToast("cleared", "everything this site stored on your device is gone.", 4000); }); }
    }

    // ---- accent colour, text size, site version, footer extras ----
    const ACCENTS = ["", "purple", "ice", "green"], TEXTS = ["1", "1.15", "1.3"];
    window.ddApplyLook = () => {
        const change = (store.get("dd-accent") || "") !== (document.documentElement.dataset.accent || "");
        if (change && window.ddGlide) window.ddGlide("look", applyLook); else applyLook();
    };
    const applyLook = () => {
        const a = store.get("dd-accent") || "", z = store.get("dd-text") || "1", r = document.documentElement;
        if (a) r.dataset.accent = a; else delete r.dataset.accent; r.style.setProperty("--dd-zoom", z);
        window.ddEqColor = getComputedStyle(r).getPropertyValue("--dd-accent-text").trim() || "#cfcfcf"; if (window.ddCursorSync) window.ddCursorSync();
        const ab = document.querySelector("[data-look=accent]"), tb = document.querySelector("[data-look=text]");
        if (ab) ab.textContent = "accent: " + (a || "gray"); if (tb) tb.textContent = "text: " + Math.round(z * 100) + "%";
        if (window.ddSyncSettings) window.ddSyncSettings();
    };
    window.ddApplyVersion = () => {
        const version = getVersion(), classic = version === "classic", r = document.documentElement;
        if (version === "new") delete r.dataset.version; else r.dataset.version = version;
        document.querySelectorAll("[data-set-version]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setVersion === version)));
        const vb = document.querySelector("[data-look=version]");
        if (vb) vb.textContent = "version: " + version;
        if (classic) {
            const modal = document.querySelector(".dd-update-modal");
            if (modal && modal.open) modal.close();
        }
        if (window.ddSnowApi) window.ddSnowApi.sync();
        if (window.ddPlayerApi && window.ddPlayerApi.applySize) window.ddPlayerApi.applySize();
        if (window.ddBetaSync) window.ddBetaSync(); if (window.ddCursorSync) window.ddCursorSync();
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
        const flake = document.createElement("canvas"); flake.width = flake.height = 16;
        { const g = flake.getContext("2d"), soft = g.createRadialGradient(8, 8, 1, 8, 8, 8); soft.addColorStop(0, "#f0f0f0"); soft.addColorStop(.55, "#e4e4e4"); soft.addColorStop(1, "rgba(228,228,228,0)"); g.fillStyle = soft; g.fillRect(0, 0, 16, 16); }
        const resize = () => { w = innerWidth; h = innerHeight; c.width = w; c.height = h; };
        resize();
        window.addEventListener("resize", resize);
        const total = Math.min(90, Math.max(36, Math.round(innerWidth / 16)));
        flakes = Array.from({ length: total }, (_, i) => spawn(true, i % 3 === 0));
        const shouldRun = () => isOn() && !isClassic() && !motionOff() && !document.documentElement.classList.contains("dd-lite") && !document.hidden;
        let last = 0;
        const tick = (now) => {
            if (!shouldRun()) { raf = 0; return; }
            raf = requestAnimationFrame(tick);
            if (now && now - last < 24) return;   // about 40 a second is plenty for snow
            const dt = Math.min(3, (now - last) / 16.7 || 1); last = now || 0;
            ctx.clearRect(0, 0, w, h);
            const big = isBeta() ? 1.5 : 1;
            for (const f of flakes) {
                f.y += f.v * dt;
                f.x += Math.sin(f.y / 44 + f.p) * f.sway * dt;
                if (f.y > h + 8) Object.assign(f, spawn(false, f.r > 1.2));
                if (f.x < -8) f.x = w + 8; else if (f.x > w + 8) f.x = -8;
                ctx.globalAlpha = Math.min(1, f.a * big * 1.15);
                const d = f.r * big * 2.6; ctx.drawImage(flake, f.x - d / 2, f.y - d / 2, d, d);
            }
        };
        const sync = () => {
            const show = isOn() && !isClassic() && !motionOff() && !document.documentElement.classList.contains("dd-lite");
            c.style.display = show ? "block" : "none";
            const fb = document.querySelector("[data-look=snow]");
            if (fb) fb.textContent = "snow: " + (isOn() ? "on" : "off");
            cancelAnimationFrame(raf); raf = 0;
            if (show && !document.hidden) raf = requestAnimationFrame(tick);
            if (window.ddSyncSettings) window.ddSyncSettings();
        };
        const setOn = (v) => { store.set("dd-snow", v ? "on" : "off"); sync(); };
        document.addEventListener("visibilitychange", () => { if (shouldRun() && !raf) raf = requestAnimationFrame(tick); else if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } });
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
                '<div class="dd-settings-row"><div><b>site version</b><small>new, old, or the beta look</small></div><div class="dd-seg"><button type="button" data-set="version" data-val="new">new</button><button type="button" data-set="version" data-val="classic">classic</button><button type="button" data-set="version" data-val="beta">beta</button></div></div>' +
                '<div class="dd-settings-row dd-cursor-row"><div><b>cursor</b><small>press to switch</small></div><button type="button" class="dd-set-btn" data-set="cursor">on</button></div>' +
                '<div class="dd-settings-row"><div><b>snow</b><small id="dd-set-snow-hint">light snow overlay</small></div><button type="button" class="dd-set-btn" data-set="snow">on</button></div>' +
                '<div class="dd-settings-row"><div><b>accent</b><small>color highlight</small></div><button type="button" class="dd-set-btn" data-set="accent">gray</button></div>' +
                '<div class="dd-settings-row"><div><b>text size</b><small>page zoom</small></div><button type="button" class="dd-set-btn" data-set="text">100%</button></div>' +
                '<div class="dd-settings-row"><div><b>contrast</b><small>text &amp; borders</small></div><button type="button" class="dd-set-btn" data-set="contrast">normal</button></div>' +
                '<div class="dd-settings-row"><div><b>motion</b><small>animations &amp; snow</small></div><button type="button" class="dd-set-btn" data-set="motion">normal</button></div>' +
                '<div class="dd-settings-row"><div><b>effects</b><small>light is best for slow devices</small></div><button type="button" class="dd-set-btn" data-set="effects">auto</button></div>' +
                '<div class="dd-settings-row"><div><b>visualizer</b><small>player style</small></div><button type="button" class="dd-set-btn" data-set="vis">bars</button></div>' +
                '<div class="dd-settings-foot"><button type="button" class="dd-set-reset" data-set="reset">reset all settings</button></div>';
            document.body.appendChild(panel);

            panel.querySelector(".dd-settings-close").addEventListener("click", () => togglePanel(false));
            panel.addEventListener("click", (e) => {
                const btn = e.target.closest("button[data-set]");
                if (!btn) return;
                const what = btn.dataset.set;
                if (what === "version") {
                    window.ddSetVersion(btn.dataset.val);
                } else if (what === "cursor") {
                    if (window.ddCursorNext) window.ddCursorNext();
                } else if (what === "effects") {
                    const next = EFFECTS[(EFFECTS.indexOf(effects()) + 1) % EFFECTS.length]; if (next === "auto") store.del("dd-effects"); else store.set("dd-effects", next); applyEffects();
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
                    const on = document.documentElement.classList.toggle("user-reduced-motion"); if (window.ddLively) window.ddLively();
                    store.set("dd-reduce-motion", on ? "1" : "0");
                    if (window.ddSnowApi) window.ddSnowApi.sync();
                    if (window.ddBetaSync) window.ddBetaSync(); if (window.ddCursorSync) window.ddCursorSync();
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
                b.setAttribute("aria-pressed", String(b.dataset.val === getVersion()));
            });
            const curBtn = panel.querySelector('[data-set="cursor"]');
            if (curBtn) curBtn.textContent = window.ddCursorName ? window.ddCursorName() : "normal";
            const fxBtn = panel.querySelector('[data-set="effects"]'); if (fxBtn) fxBtn.textContent = effects() === "auto" && document.documentElement.classList.contains("dd-lite") ? "auto (light)" : effects();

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
        ["dd-high-contrast", "dd-reduce-motion", "dd-music-volume", "dd-player-mini", "dd-music-loop", "dd-accent", "dd-text", "dd-version", "dd-cursor", "dd-effects", "dd-snow", "dd-player-vis", "dd-eq-style"].forEach((k) => store.del(k));
        try { sessionStorage.removeItem("donidonka-music-v1"); } catch {}
        document.documentElement.classList.remove("high-contrast", "user-reduced-motion");
        const audio = document.getElementById("background-audio"), vol = document.getElementById("music-volume");
        if (audio) { audio.volume = 0.3; audio.muted = false; } if (vol) vol.value = "30";
        if (window.ddPlayerApi) {
            window.ddPlayerApi.applySize();
            window.ddPlayerApi.setLoop(true);
            window.ddPlayerApi.setStyle && window.ddPlayerApi.setStyle("bars");
        }
        try { sessionStorage.removeItem("dd-slow"); } catch {}
        window.ddApplyLook();
        window.ddApplyVersion(); applyEffects();
        window.ddToast("settings reset", "all site settings are back to default.", 3000);
    }

    function footerExtras() {
        const foot = document.querySelector(".site-footer"); if (!foot) return;
        if (!foot.querySelector(".footer-cols")) {
            const cols = document.createElement("nav"), file = location.pathname.split("/").pop() || "index.html"; cols.className = "footer-cols"; cols.setAttribute("aria-label", "all the links");
            [["find me", [["github", "https://github.com/DoniDonka"], ["youtube", "https://www.youtube.com/@schoolinformer177"], ["roblox", "https://www.roblox.com/users/213240910/profile"], ["all links", "links.html"]]],
             ["my stuff", [["projects", "projects.html"], ["zerocoord", "zerocoord.html"], ["gallery", "gallery.html"], ["stack", "stack.html"]]],
             ["this site", [["updates", "updates.html"], ["brand", "brand.html"], ["shortcuts", "keys.html"], ["all pages", "map.html"], ["view source", "https://github.com/DoniDonka/officialwebsite/blob/main/" + file]]],
             ["help", [["faq", "faq.html"], ["report a problem", "contact.html?topic=bug"], ["full ticket form", "ticket.html"], ["privacy", "privacy.html"], ["feed", "feed.xml"]]]].forEach(([title, links]) => { const g = document.createElement("div"), b = document.createElement("b"); b.textContent = title; g.append(b);
                links.forEach(([t, h]) => { const a = document.createElement("a"); a.textContent = t; a.href = h; if (h.startsWith("http") || h.endsWith(".xml")) { a.target = "_blank"; a.rel = "noopener noreferrer"; } g.append(a); }); cols.append(g); });
            foot.append(cols); renderSecretLinks();
        }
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
            verBtn.textContent = "version: " + getVersion();
            verBtn.addEventListener("click", () => {
                window.ddSetVersion(VERSIONS[(VERSIONS.indexOf(getVersion()) + 1) % VERSIONS.length]);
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
        const KEY = "dd-overhaul-seen", VERSION = OVERHAUL;
        if (store.get(KEY) === VERSION || isClassic() || document.querySelector(".dd-update-modal")) return;
        window.ddUpdateNote = true;
        const dlg = document.createElement("dialog");
        dlg.className = "dd-update-modal";
        dlg.setAttribute("aria-labelledby", "dd-modal-title");
        dlg.innerHTML =
            '<p class="dd-modal-kicker">site update · dec 31, 2026</p>' +
            '<h2 id="dd-modal-title">hey, massive overhaul.</h2>' +
            '<ul class="dd-modal-list"><li>way less lag, and everything moves smoother</li><li>press a project and it opens up, with what\'s in it and real screenshots</li><li>a new about page, with everything i\'ve made so far</li><li>the site is a lot safer. the privacy page says how</li><li>there\'s a new ui beta and new cursors in settings. your settings are still how you left them</li></ul>' +
            '<div class="dd-modal-actions"><button type="button" class="primary-action" data-modal="updates">see what changed <span>→</span></button><button type="button" class="secondary-action not-beta" data-modal="beta">try the beta</button><button type="button" class="secondary-action" data-modal="close">close</button></div>';
        document.body.appendChild(dlg);
        const closeIt = () => { store.set(KEY, VERSION); if (dlg.open) dlg.close(); };
        dlg.querySelector('[data-modal="close"]').addEventListener("click", closeIt);
        dlg.querySelector('[data-modal="beta"]').addEventListener("click", () => { closeIt(); window.ddSetVersion("beta"); });
        dlg.querySelector('[data-modal="updates"]').addEventListener("click", () => { closeIt(); window.ddOpen("updates.html"); });
        dlg.addEventListener("cancel", () => { store.set(KEY, VERSION); });
        dlg.addEventListener("click", (e) => { if (e.target === dlg) closeIt(); });
        setTimeout(() => {
            if (!isClassic() && store.get(KEY) !== VERSION && !dlg.open) {
                try { dlg.showModal(); } catch { dlg.setAttribute("open", ""); }
            }
        }, 900);
    }

    // the last few entries from the updates page, so the home page can't fall behind it
    async function latestUpdates() {
        const box = document.getElementById("latest-list"); if (!box || box.dataset.fx) return; box.dataset.fx = "1";
        try {
            const r = await fetch("updates.html"); if (!r.ok) return;
            const doc = new DOMParser().parseFromString(await r.text(), "text/html"), items = Array.from(doc.querySelectorAll(".update-item")).slice(0, 3);
            if (!items.length || !box.isConnected) return;
            box.textContent = "";
            items.forEach((it) => { const a = document.createElement("a"), d = document.createElement("span"), t = document.createElement("strong"); a.className = "latest-row"; a.href = "updates.html#" + slug(it.querySelector("h2").textContent);
                d.textContent = it.querySelector(".update-date").textContent.toLowerCase(); t.textContent = it.querySelector("h2").textContent; a.append(d, t); box.appendChild(a); });
        } catch {}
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

    // a wrong address gets matched to the closest real page, if there's one that's close enough
    const PAGES = { home: "index", projects: "projects", links: "links", about: "about", gallery: "gallery", updates: "updates", contact: "contact", ticket: "ticket", faq: "faq", privacy: "privacy", stack: "stack", brand: "brand", zerocoord: "zerocoord", shortcuts: "keys", "all pages": "map" };
    const ALSO = { games: "projects", code: "projects", work: "projects", me: "about", bio: "about", photos: "gallery", pictures: "gallery", art: "gallery", changelog: "updates", news: "updates", support: "contact", help: "faq", questions: "faq", socials: "links", app: "zerocoord", download: "zerocoord", sitemap: "map" };
    const apart = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
    const guess = () => {
        let asked = ""; try { asked = decodeURIComponent(location.pathname).split("/").filter(Boolean).pop() || ""; } catch {} asked = asked.toLowerCase().replace(/\.[a-z]+$/, "").slice(0, 30); if (asked.length < 2) return null;
        const names = [...Object.keys(PAGES).map((k) => [k, PAGES[k]]), ...Object.values(PAGES).map((f) => [f, f]), ...Object.entries(ALSO)], best = names.map(([k, f]) => [apart(asked, k), f]).sort((a, b) => a[0] - b[0])[0];
        if (best[0] > Math.min(2, Math.floor(asked.length / 2))) return null; return [Object.keys(PAGES).find((k) => PAGES[k] === best[1]), best[1] + ".html"];
    };

    // things nobody should put in a form. it only warns, it never stops you
    window.ddSecretHint = (text) => {
        const card = (text.match(/(?:\d[ -]?){13,19}/g) || []).some((c) => { const d = c.replace(/\D/g, ""); let sum = 0; for (let i = 0; i < d.length; i++) { let v = +d[d.length - 1 - i]; if (i % 2) { v *= 2; if (v > 9) v -= 9; } sum += v; } return d.length >= 13 && d.length <= 19 && sum % 10 === 0 && !/^(\d)\1+$/.test(d); });
        if (card) return "that looks like a card number. take it out before you send this. i don't need it for anything.";
        if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[opsu]_\w{30,}|\bgithub_pat_\w{30,}|\bAKIA[A-Z0-9]{16}\b|\bxox[abpr]-[\w-]{10,}|\bAIza[\w-]{30,}|_\|WARNING:-DO-NOT-SHARE-THIS|\b[MNO][\w-]{23,27}\.[\w-]{6}\.[\w-]{27,}/.test(text)) return "that looks like a secret key or a login token. take it out before you send this, and make a new one if you've already shared it.";
        if (/\b(?:pass(?:word|code|wd)?|pw|pin|пароль|parol|passwort)\s*(?:is|was|:|=|это)\s*\S{4,}/i.test(text)) return "that looks like it has a password in it. i'll never need yours, so leave it out.";
        return "";
    };

    // zerocoord: compare a file with mine. it's read right here and never leaves the device
    function checkFile() {
        const pick = document.getElementById("zc-file"), said = document.getElementById("zc-said"), sum = document.getElementById("zc-sum"); if (!pick || !said || !sum || pick.dataset.fx) return; pick.dataset.fx = "1";
        const say = (t, k) => { said.textContent = t; said.dataset.is = k || ""; };
        pick.addEventListener("change", async () => {
            const file = pick.files[0]; if (!file) return; if (file.size > 6e7) { say("that's way too big to be zerocoord. it's not the file from here.", "bad"); pick.value = ""; return; } say("checking…");
            try { const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())), (b) => b.toString(16).padStart(2, "0")).join("");
                if (hash === sum.dataset.copy) say("that's the real one. it's exactly the file i put here.", "good"); else say("that isn't the file from this page. don't install it. download it again from here.", "bad"); }
            catch { say("your browser couldn't read it. the commands below do the same thing.", "bad"); } pick.value = "";
        });
    }

    function page() {
        checkFile();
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
            [["github", "https://github.com/DoniDonka"], ["youtube", "https://www.youtube.com/@schoolinformer177"], ["roblox", "https://www.roblox.com/users/213240910/profile"], ["projects", "projects.html"], ["shortcuts", "keys.html"], ["report a problem", "contact.html?topic=bug"], ["feed", "feed.xml"]].forEach(([t, h]) => {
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
        if (nf && !document.querySelector(".not-found-path")) { const c = document.createElement("p"); c.className = "not-found-path"; c.textContent = "you asked for: " + location.pathname.slice(0, 120); nf.before(c); const g = guess(); if (g) { const p = document.createElement("p"), a = document.createElement("a"); p.className = "not-found-guess"; a.href = g[1]; a.textContent = g[0]; p.append("did you mean ", a, "?"); c.after(p); } }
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
                const kids = Array.from(grid.children), put = () => kids.slice().sort((a, b) => az ? a.querySelector("h2").textContent.localeCompare(b.querySelector("h2").textContent) : a.dataset.i - b.dataset.i).forEach((c) => grid.appendChild(c));
                if (window.ddFlip) window.ddFlip(kids, put); else put();
            });
        }
        const buttons = Array.from(document.querySelectorAll("[data-project-filter]"));
        buttons.forEach((btn) => btn.addEventListener("click", () => {
            const v = btn.dataset.projectFilter; history.replaceState(history.state, "", v === "all" ? location.pathname : "#" + v);
        }));
        const qs = new URLSearchParams(location.search).get("q"), si = document.getElementById("project-search");
        if (qs && si && !si.dataset.q) { si.dataset.q = "1"; si.value = qs; si.dispatchEvent(new Event("input", { bubbles: true })); }
        const want = window.ddHash();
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

    // one scroll listener for everything that follows the page
    let scrollTick = false;
    window.addEventListener("scroll", () => { queueLayers(); if (scrollTick) return; scrollTick = true;
        requestAnimationFrame(() => { scrollTick = false; const h = document.querySelector(".site-header"), t = document.querySelector(".back-to-top"); if (h) h.classList.toggle("is-scrolled", scrollY > 12);
            if (t) t.style.setProperty("--prog", Math.min(100, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100)).toFixed(0)); }); }, { passive: true });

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
            repos.filter((r) => /^https:\/\/github\.com\/DoniDonka\//i.test(r.url)).forEach((r) => {   // only ever link to my own github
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

    window.ddInitFx = () => { track(); stars(); snow(); player(); page(); footerExtras(); faqInit(); stackInit(); zerocoordInit(); galleryFilter(); githubLive(); latestUpdates(); window.ddApplyLook(); window.ddApplyVersion(); settingsInit(); secretPages(); projectsAndReset(); if (window.ddMotionInit) { window.ddMotionInit(); window.ddFirstLook(); } if (window.ddWorkInit) window.ddWorkInit(); repoInfo(); shareButton(); anchorsAndPager(); homeStats(); revealPolish(); overhaulModal(); };
    window.ddReady(window.ddInitFx);
})();
