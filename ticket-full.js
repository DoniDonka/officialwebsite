/* the full ticket form. same rules as the short one: nothing is sent until you press the button. */
window.ddFullTicketInit = () => {
  "use strict";
  const ACCESS_KEY = "";   // ← paste your web3forms access key here if this isn't on your site's config.js
  const ENDPOINT = "https://api.web3forms.com/submit";
  const root = document.getElementById("ddf"); if (!root || root.dataset.on) return; root.dataset.on = "1";
  const $ = (id) => document.getElementById(id), form = $("ddf-form"), f = form.elements;
  const cfg = (window.DD_CONFIG && window.DD_CONFIG.ticketFields) || {}, key = cfg.access_key || ACCESS_KEY, enabled = Boolean(key);
  const ep = (window.DD_CONFIG && window.DD_CONFIG.ticketEndpoint) || ENDPOINT;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
  const opened = Date.now(), say = (t) => { $("ddf-status").textContent = t; };
  const TOPICS = { bug: "bug", question: "question about a project", collab: "idea / working together", feedback: "feedback on the site", other: "something else" };
  const CH = {
    email:   { label: "your email", help: "that's where i'll write back.", ph: "you@example.com", ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), bad: "that doesn't look like an email address." },
    discord: { label: "your discord username", help: "the username, not the display name. no @ needed.", ph: "username", ok: (v) => /^@?[a-zA-Z0-9_.]{2,32}(#\d{4})?$/.test(v), bad: "discord usernames are 2–32 letters, numbers, dots or underscores." },
    github:  { label: "your github username", help: "i'll look for you there.", ph: "octocat", ok: (v) => /^@?[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/.test(v), bad: "that isn't a valid github username." },
    roblox:  { label: "your roblox username", help: "the username, not the display name.", ph: "username", ok: (v) => /^[A-Za-z0-9_]{3,20}$/.test(v), bad: "roblox usernames are 3–20 letters, numbers or underscores." },
    youtube: { label: "your youtube channel", help: "a channel name or an @handle.", ph: "@yourchannel", ok: (v) => v.length >= 2 && v.length <= 60, bad: "type your channel name or @handle." },
    none:    { label: "", help: "", ph: "", ok: () => true, bad: "" }
  };
  $("ddf-tz").textContent = (Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown") + "  ·  local time " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (!enabled) { $("ddf-off").hidden = false; $("ddf-send").disabled = true; }
  const pageField = $("ddf-page"); if (!pageField.value) { let last = ""; try { last = sessionStorage.getItem("dd-last-real") || ""; } catch {} pageField.value = last ? location.origin + last : (document.referrer || location.href); }

  const val = (n) => (f[n] && f[n].value ? f[n].value.trim() : "");
  const via = () => form.querySelector('input[name="via"]:checked').value, topic = () => form.querySelector('input[name="topic"]:checked').value;

  // show only the parts that matter for the chosen topic; hidden fields are disabled so they never get sent
  function sync() {
    const t = topic(), c = CH[via()];
    form.querySelectorAll(".ddf-group").forEach((g) => { const on = g.dataset.for.split(" ").includes(t); g.hidden = !on; g.querySelectorAll("input,select,textarea").forEach((el) => { el.disabled = !on; }); });
    $("ddf-reply-wrap").hidden = via() === "none"; f.reply_to.disabled = via() === "none";
    $("ddf-reply-l").textContent = c.label; $("ddf-reply-h").textContent = c.help; f.reply_to.placeholder = c.ph; f.reply_to.type = via() === "email" ? "email" : "text";
    $("ddf-count").textContent = f.message.value.length + " / 3000"; progress(); preview(); warn();
  }
  function warn() { const w = $("ddf-warn"), text = window.ddSecretHint ? window.ddSecretHint(Array.from(form.elements).filter((x) => /^(text|url|textarea)$/.test(x.type) && x.name !== "website" && !x.disabled).map((x) => x.value).join("\n")) : ""; if (w && w.textContent !== text) w.textContent = text; }
  function progress() {
    const checks = [val("subject_line").length >= 3, val("message").length >= 10, f.agreed_to_terms.checked, via() === "none" || CH[via()].ok(val("reply_to"))];
    $("ddf-progress").style.width = (checks.filter(Boolean).length / checks.length * 100) + "%";
  }
  function entries(id) {   // the one list that drives the email, the preview and the copy button
    const e = [["ticket id", id || "(made when you send)"], ["topic", TOPICS[topic()]], ["priority", f.priority.options[f.priority.selectedIndex].text]];
    if (val("name")) e.push(["name", val("name")]);
    e.push(["reply via", via() === "none" ? "no reply needed" : via()]); if (via() !== "none") e.push(["reply to", val("reply_to") || "(empty)"]);
    e.push(["reply language", val("language")], ["best time", val("best_time")], ["timezone", Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown"]);
    ["project", "page_affected", "how_often", "device_type", "steps_to_reproduce", "expected", "actual", "the_idea", "timeline", "what_they_want", "helpful_link"].forEach((n) => { if (f[n] && !f[n].disabled && val(n)) e.push([n.replace(/_/g, " "), val(n)]); });
    if (f.include_tech_info.checked) e.push(["browser", navigator.userAgent], ["screen", screen.width + "x" + screen.height + " (window " + innerWidth + "x" + innerHeight + ", dpr " + devicePixelRatio + ")"], ["browser language", navigator.language], ["reduced motion", String(matchMedia("(prefers-reduced-motion: reduce)").matches)]);
    e.push(["sent from", location.href]); return e;
  }
  const asText = (id) => "subject: " + val("subject_line") + "\n\nmessage:\n" + val("message") + "\n\n" + entries(id).map(([k, v]) => k + ": " + v).join("\n");
  const preview = () => { $("ddf-prev-pre").textContent = asText(null); };

  // draft saved while you type (this device only)
  const KEY = "ddf-draft-v1"; let t = 0;
  try { let d = JSON.parse(store.get(KEY) || "null"); if (d && d._at && Date.now() - d._at > 6048e5) { store.del(KEY); d = null; } if (d) Object.entries(d).forEach(([n, v]) => { const el = f[n]; if (!el) return; if (el.length && el[0] && el[0].type === "radio") { Array.from(el).forEach((r) => { r.checked = r.value === v; }); } else if (el.type === "checkbox") el.checked = !!v; else el.value = v; }); } catch {}
  const save = () => { const d = { _at: Date.now() }; Array.from(form.elements).forEach((el) => { if (!el.name || el.name === "website" || el.name === "botcheck") return; if (el.type === "radio") { if (el.checked) d[el.name] = el.value; } else if (el.type === "checkbox") d[el.name] = el.checked; else if (el.value) d[el.name] = el.value; });
    if (val("subject_line") || val("message")) { store.set(KEY, JSON.stringify(d)); $("ddf-draft").textContent = "draft saved on this device"; } else { store.del(KEY); $("ddf-draft").textContent = ""; } };
  form.addEventListener("input", () => { sync(); clearTimeout(t); t = setTimeout(save, 500); });
  form.addEventListener("change", () => { sync(); clearTimeout(t); t = setTimeout(save, 500); });
  sync();

  const mkId = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"), abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let r = ""; crypto.getRandomValues(new Uint8Array(4)).forEach((x) => { r += abc[x % abc.length]; }); return "DD-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + r; };
  function validate() {
    [["ddf-subj-e", "subject_line"], ["ddf-msg-e", "message"], ["ddf-reply-e", "reply_to"]].forEach(([e, n]) => { $(e).textContent = ""; f[n].removeAttribute("aria-invalid"); }); $("ddf-ok-e").textContent = "";
    let first = null; const bad = (e, n, m) => { $(e).textContent = m; if (f[n]) f[n].setAttribute("aria-invalid", "true"); first = first || (f[n] || $("ddf-ok")); };
    if (via() !== "none" && !CH[via()].ok(val("reply_to"))) bad("ddf-reply-e", "reply_to", val("reply_to") ? CH[via()].bad : "tell me where to reply, or pick \"no reply needed\".");
    if (val("subject_line").length < 3) bad("ddf-subj-e", "subject_line", "give it a short subject (3+ characters).");
    if (val("message").length < 10) bad("ddf-msg-e", "message", "tell me a bit more (10+ characters).");
    if (!f.agreed_to_terms.checked) bad("ddf-ok-e", "agreed_to_terms", "tick this one so i know you're ok with how it's sent.");
    return first;
  }
  $("ddf-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(asText("(not sent)")); say("copied. you can paste it anywhere."); } catch { say("your browser blocked copying. open \"see exactly what will be sent\" and copy it from there."); } });
  $("ddf-reset").addEventListener("click", () => { if (!confirm("clear everything you've typed?")) return; form.reset(); store.del(KEY); $("ddf-draft").textContent = ""; sync(); say("cleared."); });
  $("ddf-copy-id").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("ddf-done-id").textContent); say("ticket id copied."); } catch {} });
  $("ddf-again").addEventListener("click", () => { $("ddf-done").hidden = true; form.hidden = false; f.subject_line.focus(); });

  const captcha = (enabled && window.ddMountHCaptcha && $("ddf-captcha")) ? window.ddMountHCaptcha($("ddf-captcha")) : null;

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault(); if (!enabled) return; say("");
    if ($("ddf-cap-e")) $("ddf-cap-e").textContent = "";
    const bad = validate(); if (bad) { bad.focus(); say("a few things need fixing first."); return; }
    const capToken = captcha ? captcha.getToken() : "";
    if (captcha && !capToken) {
      if ($("ddf-cap-e")) $("ddf-cap-e").textContent = "complete the verification check first.";
      say("complete the verification check first.");
      $("ddf-captcha")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (f.website.value || f.botcheck.checked) { say("couldn't send that. if you're a real person, reload the page and try again."); return; }
    if (Date.now() - opened < 2500) { say("that was quick. give it a second and try again."); return; }
    const now = Date.now(), log = (() => { try { return JSON.parse(store.get("ddf-log") || "[]"); } catch { return []; } })().filter((x) => now - x < 864e5);
    if (log.length && now - log[log.length - 1] < 60000) { say("wait " + Math.ceil((60000 - (now - log[log.length - 1])) / 1000) + "s before sending another one."); return; }
    if (log.length >= 5) { say("that's five tickets today already. try again tomorrow."); return; }
    const id = mkId(), fd = new FormData(); fd.append("access_key", key);
    if (capToken) fd.append("h-captcha-response", capToken);
    fd.append("subject", "[" + id + "] " + TOPICS[topic()] + (f.priority.value === "urgent" ? " (URGENT)" : "") + ": " + val("subject_line"));
    fd.append("from_name", "donidonka.info tickets"); fd.append("message", asText(id));
    if (via() === "email") fd.append("email", val("reply_to"));
    entries(id).forEach(([k, v]) => fd.append(k.replace(/ /g, "_"), v));   // clean keys like ticket_id, so email templates can use {field:ticket_id}
    const btn = $("ddf-send"); btn.disabled = true; btn.textContent = "sending…"; say("sending…");
    const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(ep, { method: "POST", headers: { Accept: "application/json" }, body: fd, signal: ctrl.signal });
      let data = {}; try { data = await res.json(); } catch {}
      if (!(res.ok && data.success !== false && data.ok !== false)) throw new Error(typeof data.message === "string" ? data.message.slice(0, 140) : "the form service said no (" + res.status + ")");
      const sentVia = via(); log.push(now); store.set("ddf-log", JSON.stringify(log)); store.del(KEY); form.reset(); sync(); $("ddf-draft").textContent = "";
      if (captcha) captcha.reset();
      $("ddf-done-id").textContent = id; $("ddf-done-how").textContent = sentVia === "none" ? "no reply needed, so i won't write back unless i have to." : "i'll reply through " + sentVia + ", the way you picked.";
      form.hidden = true; $("ddf-done").hidden = false; $("ddf-done").focus();
    } catch (err) {
      if (captcha) captcha.reset();
      say(err.name === "AbortError" ? "that took too long. check your connection and try again. your message is still here." : "couldn't send it: " + err.message + ". your message is still here, so you can try again or copy it as text.");
    } finally { clearTimeout(to); btn.disabled = !enabled; btn.textContent = "send ticket"; }
  });
};
