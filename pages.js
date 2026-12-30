/* the newer pages: music, code, tools, site check, snow game, plus the updates filter and the apk check.
   extras.js loads this only when a page asks for it with data-page. */
(function () {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
    const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("user-reduced-motion");
    const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
    const cleanup = (fn) => window.__ddCleanup.push(fn);
    const press = (btns, on) => btns.forEach((b) => b.setAttribute("aria-pressed", String(on(b))));
    const sha256 = async (buf) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map((b) => b.toString(16).padStart(2, "0")).join("");
    const ago = (iso) => { const d = Math.round((new Date(iso) - Date.now()) / 864e5), rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
        return Math.abs(d) < 1 ? "today" : Math.abs(d) < 60 ? rel.format(d, "day") : Math.abs(d) < 700 ? rel.format(Math.round(d / 30), "month") : rel.format(Math.round(d / 365), "year"); };

    // ---- music ---- (the timer lives outside the page so it survives clicking around)
    let sleepAt = 0, sleepId = 0;
    function music() {
        const audio = $("background-audio"), cv = $("room-canvas"), ctx = cv.getContext("2d"), speeds = [...document.querySelectorAll("[data-speed]")], timers = [...document.querySelectorAll("[data-sleep]")], left = $("sleep-left"), play = $("room-play");
        if (!audio) return;
        const sync = () => { play.textContent = audio.paused ? "play" : "pause"; press(speeds, (b) => Number(b.dataset.speed) === audio.playbackRate); };
        play.addEventListener("click", () => { audio.paused ? audio.play().catch(() => {}) : audio.pause(); });
        $("room-back").addEventListener("click", () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
        $("room-start").addEventListener("click", () => { audio.currentTime = 0; });
        speeds.forEach((b) => b.addEventListener("click", () => { audio.preservesPitch = false; audio.defaultPlaybackRate = audio.playbackRate = Number(b.dataset.speed); sync(); }));
        const showLeft = () => { left.textContent = sleepAt ? "stops in " + Math.max(1, Math.ceil((sleepAt - Date.now()) / 60000)) + " min" : ""; press(timers, (b) => !sleepAt && b.dataset.sleep === "0"); };
        timers.forEach((b) => b.addEventListener("click", () => { clearTimeout(sleepId); const m = Number(b.dataset.sleep); sleepAt = m ? Date.now() + m * 60000 : 0;
            if (m) sleepId = setTimeout(() => { audio.pause(); sleepAt = 0; window.ddToast("music stopped", "the timer ran out.", 4000); }, m * 60000); showLeft(); }));
        ["play", "pause", "ratechange"].forEach((ev) => { audio.addEventListener(ev, sync); cleanup(() => audio.removeEventListener(ev, sync)); });
        const tick = setInterval(showLeft, 5000); cleanup(() => clearInterval(tick));
        let raf = 0, bins = null;
        const draw = () => {
            const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
            if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = window.ddEqColor || "#cfcfcf";
            const an = window.ddAnalyser, live = an && !audio.paused && !still(); if (live) { bins = bins || new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(bins); }
            const n = Math.max(24, Math.floor(w / 12)), step = w / n;
            for (let i = 0; i < n; i++) { const v = live ? bins[Math.min(bins.length - 1, Math.floor(Math.pow(i / n, 1.4) * 80) + 1)] / 255 : 0, bh = Math.max(2, v * (h - 20)); ctx.globalAlpha = .35 + v * .65; ctx.fillRect(i * step + 1, h - bh, Math.max(2, step - 3), bh); }
            ctx.globalAlpha = 1;
        };
        let last = 0; const loop = (t) => { if (t - last > 30) { last = t; draw(); } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); cleanup(() => cancelAnimationFrame(raf));
        sync(); showLeft();
    }

    // ---- code: every public repo, straight from github ----
    async function code() {
        const list = $("code-list"), search = $("code-search"), sort = $("code-sort"), count = $("code-count"); let repos = null;
        try { const c = JSON.parse(sessionStorage.getItem("dd-gh-all") || "null"); if (c && Date.now() - c.t < 9e5) repos = c.d; } catch {}
        if (!repos) try { const r = await fetch("https://api.github.com/users/DoniDonka/repos?per_page=100&sort=pushed"); if (!r.ok) throw 0;
            repos = (await r.json()).map((x) => ({ n: x.name, u: x.html_url, d: x.description || "", l: x.language || "", s: x.stargazers_count, p: x.pushed_at, f: x.fork, a: x.archived }));
            try { sessionStorage.setItem("dd-gh-all", JSON.stringify({ t: Date.now(), d: repos })); } catch {}
        } catch { count.textContent = "github didn't answer. it only allows so many requests an hour, so try again later or use the link above."; return; }
        if (!list.isConnected) return;
        const render = () => {
            const q = search.value.trim().toLowerCase(), hit = repos.filter((r) => !q || (r.n + " " + r.d + " " + r.l).toLowerCase().includes(q));
            hit.sort((a, b) => sort.getAttribute("aria-pressed") === "true" ? a.n.localeCompare(b.n) : new Date(b.p) - new Date(a.p));
            count.textContent = hit.length + (hit.length === 1 ? " repo" : " repos"); list.textContent = "";
            hit.forEach((r) => { const a = el("a", undefined, "code-row"); a.href = r.u; a.target = "_blank"; a.rel = "noopener noreferrer";
                a.append(el("strong", r.n), el("span", [r.l.toLowerCase(), r.s ? "★ " + r.s : "", r.f ? "fork" : "", r.a ? "archived" : "", "pushed " + ago(r.p)].filter(Boolean).join(" · "))); if (r.d) a.append(el("p", r.d)); list.append(a); });
        };
        search.addEventListener("input", render);
        sort.addEventListener("click", () => { const az = sort.getAttribute("aria-pressed") !== "true"; sort.setAttribute("aria-pressed", String(az)); sort.textContent = "sort: " + (az ? "a–z" : "newest push"); render(); });
        render();
    }

    // ---- tools: all of it runs in the browser ----
    function tools() {
        const text = $("tool-text"), stats = $("tool-text-out");
        const count = () => { const v = text.value, words = (v.match(/\S+/g) || []).length; stats.textContent = [...v].length + " characters · " + words + " words · " + (v ? v.split("\n").length : 0) + " lines · about " + Math.ceil(words / 200) + " min to read"; };
        text.addEventListener("input", count); count();

        const color = $("tool-color"), chip = $("tool-chip"), colorOut = $("tool-color-out");
        const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
        const showColor = () => { let v = color.value.trim(), c = null; const hex = v.replace(/^#/, "");
            if (/^[\da-f]{3}$/i.test(hex)) c = [...hex].map((x) => parseInt(x + x, 16)); else if (/^[\da-f]{6}$/i.test(hex)) c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
            else { const m = v.match(/^(?:rgb\()?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/i); if (m && m.slice(1).every((x) => x <= 255)) c = m.slice(1).map(Number); }
            if (!c) { colorOut.textContent = "that isn't a colour i can read. try #90c4e6 or 144, 0, 144."; chip.style.background = ""; return; }
            const h = "#" + c.map((x) => x.toString(16).padStart(2, "0")).join(""), ratio = (a, b) => ((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(1); chip.style.background = h;
            colorOut.textContent = h + "\nrgb(" + c.join(", ") + ")\ncontrast on black " + ratio(lum(c), 0) + ", on white " + ratio(lum(c), 1) + " (4.5 or more is readable)"; };
        color.addEventListener("input", showColor); showColor();

        const time = $("tool-time"), timeOut = $("tool-time-out");
        const showTime = () => { const v = time.value.trim(), d = !v ? new Date() : /^-?\d+$/.test(v) ? new Date(Number(v) * (v.replace("-", "").length > 11 ? 1 : 1000)) : new Date(v);
            timeOut.textContent = isNaN(d) ? "can't read that as a time." : "unix " + Math.floor(d / 1000) + "\nyour time " + d.toLocaleString() + "\nutc " + d.toISOString().replace(".000Z", "Z"); };
        time.addEventListener("input", showTime); showTime();
        $("tool-now").addEventListener("click", () => { time.value = Math.floor(Date.now() / 1000); showTime(); });

        const json = $("tool-json"), jsonOut = $("tool-json-out");
        const run = (gap) => { try { json.value = JSON.stringify(JSON.parse(json.value), null, gap); jsonOut.textContent = "looks good."; } catch (e) { jsonOut.textContent = json.value.trim() ? "broken: " + e.message : "paste some json first."; } };
        $("tool-json-tidy").addEventListener("click", () => run(2)); $("tool-json-small").addEventListener("click", () => run(0));

        const b64 = $("tool-b64"), b64Out = $("tool-b64-out");
        $("tool-b64-to").addEventListener("click", () => { b64Out.textContent = btoa(Array.from(new TextEncoder().encode(b64.value), (c) => String.fromCharCode(c)).join("")); });
        $("tool-b64-from").addEventListener("click", () => { try { b64Out.textContent = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(b64.value.trim()), (c) => c.charCodeAt(0))); } catch { b64Out.textContent = "that isn't valid base64 text."; } });

        const len = $("tool-len"), passOut = $("tool-pass-out");
        const make = () => { const set = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?-_", max = 256 - (256 % set.length); let out = "";
            while (out.length < Number(len.value)) crypto.getRandomValues(new Uint8Array(64)).forEach((b) => { if (b < max && out.length < Number(len.value)) out += set[b % set.length]; });
            passOut.textContent = out; $("tool-len-n").textContent = len.value; };
        len.addEventListener("input", make); $("tool-pass-new").addEventListener("click", make); make();
        $("tool-pass-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(passOut.textContent); window.ddToast("copied", "it isn't saved anywhere on here.", 2500); } catch { window.ddToast("couldn't copy", "select it and copy it yourself.", 3000); } });
        $("tool-uuid").addEventListener("click", () => { passOut.textContent = crypto.randomUUID ? crypto.randomUUID() : "needs https"; });
    }

    // ---- site check: loads the real files and says what happened ----
    function check() {
        const list = $("check-list"), sum = $("check-sum"), again = $("check-again");
        const ok = async (url) => { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error("answered " + r.status); return r; };
        const head = async (url) => { const r = await fetch(url, { method: "HEAD", cache: "no-store" }); if (!r.ok) throw new Error("answered " + r.status); return r; };
        const tests = [
            ["pages", "every page in the sitemap", async () => { const x = new DOMParser().parseFromString(await (await ok("sitemap.xml")).text(), "text/xml"), urls = [...x.getElementsByTagName("loc")].map((n) => new URL(n.textContent).pathname), bad = [];
                await Promise.all(urls.map((u) => head(u).catch(() => bad.push(u)))); if (bad.length) throw new Error("not loading: " + bad.join(", ")); return urls.length + " pages load"; }],
            ["music", "the song file", async () => { await head("assets/moog-city-light.mp3"); return "it's there"; }],
            ["pictures", "avatar, watermark, icons, link preview", async () => { const f = ["profile-rifle.png", "rifle.svg", "icon-192.png", "icon-512.png", "og-image.png"]; await Promise.all(f.map((x) => head("assets/" + x))); return f.length + " files load"; }],
            ["zerocoord", "downloads the apk and compares its checksum", async () => { const d = await (await ok("zerocoord.json")).json(), b = await (await ok(d.apkFile)).arrayBuffer(); if (await sha256(b) !== d.sha256) throw new Error("the checksum doesn't match"); return "v" + d.versionName + ", checksum matches"; }],
            ["updates feed", "newest entry is the same as the updates page", async () => { const x = new DOMParser().parseFromString(await (await ok("feed.xml")).text(), "text/xml"), h = new DOMParser().parseFromString(await (await ok("updates.html")).text(), "text/html"); const a = x.querySelector("entry > title").textContent.trim(), b = h.querySelector(".update-item h2").textContent.trim(); if (a !== b) throw new Error("the feed is behind"); return "up to date"; }],
            ["github", "the api the project dates come from", async () => { const r = await fetch("https://api.github.com/rate_limit"); if (!r.ok) throw new Error("answered " + r.status); const d = await r.json(); return d.rate.remaining + " of " + d.rate.limit + " requests left for you this hour"; }],
            ["ticket form", "only checks it's set up. nothing is sent", async () => { const c = window.DD_CONFIG || {}; if (!c.ticketEndpoint || !(c.ticketFields || {}).access_key) throw new Error("switched off"); return "set up"; }]
        ];
        const run = async () => {
            again.disabled = true; sum.textContent = "checking..."; list.textContent = ""; let good = 0;
            await Promise.all(tests.map(async ([name, note, fn]) => { const row = el("div", undefined, "check-row"), state = el("span", "checking"); row.append(el("b", name), state, el("small", note)); list.append(row);
                try { state.textContent = await fn(); row.dataset.state = "ok"; good++; } catch (e) { state.textContent = e.message === "Failed to fetch" ? "couldn't reach it" : e.message; row.dataset.state = "bad"; } }));
            sum.textContent = good + " of " + tests.length + " fine, checked at " + new Date().toLocaleTimeString() + "."; again.disabled = false;
        };
        again.addEventListener("click", run); run();
    }

    // ---- snow game ----
    function snow() {
        const cv = $("snow-game"), wrap = cv.parentElement, ctx = cv.getContext("2d"), msg = $("snow-msg"), title = $("snow-title"), KEY = "dd-snow-best"; let w = 0, h = 0, x = 0, flakes = [], score = 0, lives = 3, raf = 0, last = 0, next = 0, dir = 0, running = false;
        const hud = () => { $("snow-score").textContent = score; $("snow-lives").textContent = lives; $("snow-best").textContent = get(KEY) || "0"; };
        const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); x = Math.min(x || w / 2, w); paint(); };
        const half = () => Math.max(34, Math.min(56, w * .07));
        const paint = () => { ctx.clearRect(0, 0, w, h); flakes.forEach((f) => { ctx.fillStyle = f.ice ? "#6f6f6f" : "#ececec"; if (f.ice) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(Math.PI / 4); ctx.fillRect(-f.r, -f.r, f.r * 2, f.r * 2); ctx.restore(); } else { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); } }); ctx.fillStyle = "#cfcfcf"; ctx.fillRect(x - half(), h - 20, half() * 2, 5); };
        const end = () => { running = false; const best = Number(get(KEY) || 0); if (score > best) set(KEY, String(score)); title.textContent = "you caught " + score + (score > best ? ". new best." : "."); $("snow-start").textContent = "again"; msg.hidden = false; hud(); };
        const frame = (t) => {
            if (!running) return; const dt = Math.min(40, t - last) / 16.7; last = t; const hard = 1 + score * .025;
            if (dir) x = Math.max(half(), Math.min(w - half(), x + dir * 8 * dt));
            if (t > next) { next = t + Math.max(260, 850 - score * 9); const ice = score > 4 && Math.random() < .22; flakes.push({ x: 14 + Math.random() * (w - 28), y: -10, r: ice ? 6 : 4 + Math.random() * 3, v: (1.7 + Math.random() * 1.1) * hard, ice }); }
            flakes = flakes.filter((f) => { f.y += f.v * dt; if (f.y > h - 24 && f.y < h - 6 && Math.abs(f.x - x) < half() + f.r) { if (f.ice) lives--; else score++; hud(); return false; } if (f.y > h + 8) { if (!f.ice) { lives--; hud(); } return false; } return true; });
            paint(); if (lives <= 0) end(); else raf = requestAnimationFrame(frame);
        };
        $("snow-start").addEventListener("click", () => { score = 0; lives = 3; flakes = []; msg.hidden = true; running = true; last = performance.now(); next = 0; hud(); raf = requestAnimationFrame(frame); });
        wrap.addEventListener("pointermove", (e) => { x = Math.max(half(), Math.min(w - half(), e.clientX - cv.getBoundingClientRect().left)); });
        const key = (e) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d && running) { e.preventDefault(); dir = e.type === "keydown" ? d : dir === d ? 0 : dir; } };
        ["keydown", "keyup"].forEach((ev) => { document.addEventListener(ev, key); cleanup(() => document.removeEventListener(ev, key)); });
        addEventListener("resize", size); cleanup(() => { removeEventListener("resize", size); cancelAnimationFrame(raf); running = false; }); size(); hud();
    }

    // ---- updates: search, and marks for what's new since last time ----
    function updates() {
        const items = [...document.querySelectorAll(".update-item")], search = $("update-search"), count = $("update-count"), seen = window.ddSeenBefore || 0;
        if (seen && items.length > seen) items.slice(0, items.length - seen).forEach((i) => i.classList.add("is-unseen"));
        const run = () => { const q = search.value.trim().toLowerCase(); let n = 0; items.forEach((i) => { const hit = !q || i.textContent.toLowerCase().includes(q); i.hidden = !hit; if (hit) n++; }); count.textContent = n + (n === 1 ? " entry" : " entries"); };
        search.addEventListener("input", run); run();
    }

    // ---- zerocoord: check a downloaded apk without sending it anywhere ----
    function apk() {
        const pick = $("apk-pick"), out = $("apk-result");
        pick.addEventListener("change", async () => { const f = pick.files[0]; if (!f) return; out.textContent = "checking...";
            try { const want = (await (await fetch("zerocoord.json")).json()).sha256, have = await sha256(await f.arrayBuffer()); out.textContent = have === want ? "it matches. that's the same file i uploaded." : "it doesn't match. it could be a different version, or the download broke. get it again from this page."; }
            catch { out.textContent = "couldn't check it. try again."; } });
    }

    const pages = { music, code, tools, check, snow, updates, apk };
    window.ddPagesInit = () => document.querySelectorAll("[data-page]").forEach((n) => { if (n.dataset.fx) return; n.dataset.fx = "1"; const fn = pages[n.dataset.page]; if (fn) fn(); });
})();
