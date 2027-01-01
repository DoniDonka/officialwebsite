/* press a project and it opens up. all the text is in projects.html (#work-notes), so there's only one copy to edit.
   if this file doesn't load, or in classic, the cards are just normal links. */
(function () {
    "use strict";
    const root = document.documentElement;
    let dlg = null, hold = null, notes = null, loading = null, openId = "", pushed = false, closing = false;

    const load = () => loading || (loading = (async () => {
        let doc = document;
        if (!document.getElementById("work-notes")) {
            const r = await fetch("projects.html"); if (!r.ok) throw new Error("no projects page");
            doc = new DOMParser().parseFromString(await r.text(), "text/html");
        }
        notes = new Map(Array.from(doc.querySelectorAll("#work-notes > article"), (n) => [n.dataset.work, n.cloneNode(true)]));
        return notes;
    })().catch((e) => { loading = null; throw e; }));

    function build() {
        if (dlg) return;
        dlg = document.createElement("dialog"); dlg.className = "work"; dlg.setAttribute("aria-labelledby", "work-title");
        const x = document.createElement("button"); x.type = "button"; x.className = "work-x"; x.textContent = "close"; x.addEventListener("click", () => close());
        hold = document.createElement("div"); hold.className = "work-hold";
        const bar = document.createElement("div"); bar.className = "work-bar"; bar.append(x);
        dlg.tabIndex = -1; dlg.setAttribute("autofocus", ""); dlg.append(bar, hold); document.body.append(dlg);
        dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
        dlg.addEventListener("wheel", (e) => { if (e.target === dlg) e.preventDefault(); }, { passive: false });
        dlg.addEventListener("click", (e) => {
            if (e.target === dlg) { const b = dlg.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close(); return; }
            const a = e.target.closest("a[href]"); if (a && a.origin === location.origin && !a.target) shut();   // going to another page of this site
        });
        dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); });
    }

    function fill(id) {
        const n = document.importNode(notes.get(id), true), title = n.querySelector("h2"), go = n.querySelector(".work-go"), next = nextTo(id, 1);
        title.id = "work-title";
        const b = document.createElement("button"); b.type = "button"; b.className = "secondary-action work-next"; b.textContent = "next: " + notes.get(next).querySelector("h2").textContent; b.addEventListener("click", () => step(1));
        const ask = document.createElement("a"); ask.className = "more-link work-ask"; ask.href = "contact.html?topic=question&about=" + id; ask.textContent = "ask me about it"; go.append(b, ask); n.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
        hold.replaceChildren(n); openId = id; dlg.scrollTop = 0;
        if (window.ddDraw) window.ddDraw(n);
    }
    const at = (id) => location.pathname + location.search + (id ? "#" + id : "");
    const nextTo = (id, by) => { const all = [...notes.keys()]; return all[(all.indexOf(id) + by + all.length) % all.length]; };

    // the card, its picture and its title turn into the big ones, and back
    const parts = (card) => card ? { "work-box": card, "work-pic": card.querySelector(".shot, .pencil-shot, .project-glyph, .gallery-art"), "work-title": card.querySelector("h2, h3, strong") } : {};
    const mine = () => ({ "work-box": dlg, "work-pic": hold.querySelector(".work-pic"), "work-title": hold.querySelector("h2") });
    const tag = (set, on) => Object.entries(set).forEach(([k, n]) => { if (n) n.style.viewTransitionName = on ? k : ""; });
    const seen = (n) => { if (!n || !n.offsetParent) return false; const r = n.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 40; };
    const glide = (kind, change) => window.ddGlide ? window.ddGlide(kind, change) : (change(), null);
    const after = (t, fn) => { if (t) t.finished.then(fn, fn); else fn(); };

    async function open(id, card, quiet) {
        try { await load(); } catch { return false; }
        if (!notes.has(id)) return false;
        build(); if (dlg.open) return true;
        const small = parts(seen(card) ? card : null); tag(small, true);
        const change = () => { tag(small, false); fill(id); try { dlg.showModal(); } catch { dlg.setAttribute("open", ""); } dlg.focus({ preventScroll: true }); tag(mine(), true); };
        after(quiet ? (change(), null) : glide("work", change), () => tag(mine(), false));
        if (!quiet) { history.pushState({ work: id }, "", at(id)); pushed = true; }
        return true;
    }
    function step(by) {
        const id = nextTo(openId, by); root.style.setProperty("--dd-dir", by); tag(mine(), true);
        after(glide("work-next", () => { tag(mine(), false); fill(id); tag(mine(), true); }), () => tag(mine(), false));
        history.replaceState(history.state, "", at(id));
    }
    function close(fromHistory) {
        if (!dlg || !dlg.open || closing) return; closing = true;
        const card = Array.from(document.querySelectorAll('main [data-work="' + openId + '"]')).find(seen), small = parts(card); tag(mine(), true);
        after(glide("work", () => { tag(mine(), false); dlg.close(); tag(small, true); }), () => { closing = false; tag(small, false); if (card) card.focus({ preventScroll: true }); });
        if (fromHistory === true) { pushed = false; return; }
        if (pushed) { pushed = false; history.back(); } else history.replaceState(history.state, "", at());
    }
    const shut = () => { if (dlg && dlg.open) dlg.close(); if (pushed) { pushed = false; history.replaceState({}, "", at()); } };

    const cardAt = (t) => { const c = t && t.closest && t.closest("[data-work]"); return c && c.matches("a") && !c.closest("#work-notes, dialog") && root.dataset.version !== "classic" ? c : null; };
    document.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const c = cardAt(e.target); if (!c) return;
        e.preventDefault(); open(c.dataset.work, c).then((ok) => { if (!ok) location.href = c.href; });
    });
    const warm = (e) => { if (cardAt(e.target)) load().catch(() => {}); };
    document.addEventListener("pointerover", warm); document.addEventListener("focusin", warm);
    window.addEventListener("popstate", () => { if (dlg && dlg.open && !closing && window.ddHash() !== openId) close(true); });

    // projects.html#stress-your-bridge goes straight to it
    window.ddWorkInit = () => { shut(); const id = window.ddHash(); if (id && root.dataset.version !== "classic" && document.querySelector("main [data-work], #work-notes")) open(id, null, true); };
})();
