/* runs before the page is drawn, so nothing flashes. this is the only script that isn't deferred.
   it used to be written straight into every page. having it in a file is what lets the security rule
   at the top of each page say "only run scripts that come from this site". */
(function () {
    "use strict";
    var root = document.documentElement;

    // if some other site has put this one inside a frame, don't work in there.
    // that's an old trick to get people to click on things they can't see.
    if (window.top !== window.self) {
        var ours = false;
        try { ours = window.top.location.origin === location.origin; } catch (e) { /* another site, so we can't look */ }
        if (!ours) {
            window.stop();
            var body = document.createElement("body"), link = document.createElement("a");
            body.style.cssText = "margin:0;min-height:100vh;display:grid;place-items:center;background:#030405;font:15px monospace";
            link.href = location.href; link.target = "_top"; link.textContent = "open donidonka.info";
            link.style.color = "#e8e8e8";
            root.textContent = "";
            body.appendChild(link); root.appendChild(body);
            return;
        }
    }

    // the short intro, once per visit
    try {
        if (!sessionStorage.getItem("dd-intro")) {
            root.classList.add("dd-intro");
            sessionStorage.setItem("dd-intro", "1");
            setTimeout(function () { root.classList.remove("dd-intro"); }, 2400);
        }
    } catch (e) { /* storage is off, so there's just no intro */ }

    // saved look: accent, text size and version
    try {
        var accent = localStorage.getItem("dd-accent"), text = localStorage.getItem("dd-text"), version = localStorage.getItem("dd-version");
        if (/^(purple|ice|green)$/.test(accent)) root.dataset.accent = accent;
        if (/^1(\.15|\.3)?$/.test(text)) root.style.setProperty("--dd-zoom", text);
        if (version === "classic" || version === "beta") root.dataset.version = version;
    } catch (e) { /* same here */ }
})();
