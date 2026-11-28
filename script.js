(function () {
  "use strict";
  var DAY = 86400000;
  function daysUntil(dateStr) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var target = new Date(dateStr + "T00:00:00");
    return Math.round((target - today) / DAY);
  }
  function fmt(n) { return "$" + n.toLocaleString("en-US"); }
  function range(a, b) { return a === b ? fmt(a) : fmt(a) + " – " + fmt(b); }

  /* Countdowns */
  var cd = document.getElementById("countdown");
  var d = daysUntil("2028-03-16");
  if (cd && d > 0) {
    cd.innerHTML = "The sailing date is <strong>" + d.toLocaleString("en-US") + " days</strong> from today.";
  }
  var sc = document.getElementById("salecount");
  var sd = daysUntil("2026-12-02");
  if (sc && sd >= 0) {
    sc.textContent = sd === 0
      ? "The sale ends today — the written quote request needs to go in now."
      : "That is " + sd + (sd === 1 ? " day" : " days") + " from today. Prices may rise after it ends; the next step is to request HX's written quote for four people in one cabin.";
  }

  /* Text size: three levels, remembered on this device.
     The buttons appear twice (top bar and menu) and stay in sync. */
  var root = document.documentElement;
  var SIZES = { normal: "", large: "larger", xl: "largest" };
  var sizeBtns = document.querySelectorAll("[data-size]");
  function setSize(key, save) {
    if (!SIZES.hasOwnProperty(key)) key = "normal";
    root.classList.remove("larger", "largest");
    if (SIZES[key]) root.classList.add(SIZES[key]);
    for (var i = 0; i < sizeBtns.length; i++) {
      sizeBtns[i].setAttribute("aria-pressed", String(sizeBtns[i].getAttribute("data-size") === key));
    }
    if (save) { try { localStorage.setItem("textsize", key); } catch (e) {} }
  }
  for (var i = 0; i < sizeBtns.length; i++) {
    sizeBtns[i].addEventListener("click", function () { setSize(this.getAttribute("data-size"), true); });
  }
  var savedSize = null;
  try { savedSize = localStorage.getItem("textsize"); } catch (e) {}
  if (savedSize) setSize(savedSize, false);

  /* "Top" button appears once you've scrolled down */
  var toTop = document.getElementById("totop");
  if (toTop) {
    var onScroll = function () { toTop.classList.toggle("show", window.scrollY > 900); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Slide-out menu */
  var menuBtn = document.getElementById("menu-btn");
  var drawer = document.getElementById("drawer");
  var backdrop = document.getElementById("drawer-backdrop");
  var closeBtn = document.getElementById("drawer-close");
  var outside = document.querySelectorAll("body > :not(.drawer):not(.drawer-backdrop):not(script)");
  var lastFocus = null;

  function isOpen() { return root.classList.contains("menu-open"); }
  function openMenu() {
    if (isOpen()) return;
    lastFocus = document.activeElement;
    root.classList.add("menu-open");
    drawer.removeAttribute("inert");
    for (var i = 0; i < outside.length; i++) outside[i].setAttribute("inert", "");
    menuBtn.setAttribute("aria-expanded", "true");
    var current = drawer.querySelector('[aria-current="true"]');
    setTimeout(function () { (current || closeBtn).focus({ preventScroll: true }); if (current) current.scrollIntoView({ block: "nearest" }); }, 60);
  }
  function closeMenu(restoreFocus) {
    if (!isOpen()) return;
    root.classList.remove("menu-open");
    drawer.setAttribute("inert", "");
    drawer.style.transform = "";
    for (var i = 0; i < outside.length; i++) outside[i].removeAttribute("inert");
    menuBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus !== false && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  menuBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", function () { closeMenu(); });
  backdrop.addEventListener("click", function () { closeMenu(); });
  document.addEventListener("keydown", function (e) {
    if (!isOpen()) return;
    if (e.key === "Escape") { e.preventDefault(); closeMenu(); return; }
    if (e.key === "Tab") {
      var f = drawer.querySelectorAll("a[href], button:not([disabled])");
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  /* Tapping a section closes the menu, then jumps there */
  drawer.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    if (!a) return;
    e.preventDefault();
    var target = document.getElementById(a.getAttribute("href").slice(1));
    closeMenu(false);
    if (target) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
      if (history.replaceState) history.replaceState(null, "", a.getAttribute("href"));
      var h = target.querySelector("h1, h2");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
  });
  /* Swipe the menu to the right to close it */
  var startX = null, dx = 0;
  drawer.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX; dx = 0;
  }, { passive: true });
  drawer.addEventListener("touchmove", function (e) {
    if (startX === null) return;
    dx = Math.max(0, e.touches[0].clientX - startX);
    if (dx > 8) { drawer.classList.add("dragging"); drawer.style.transform = "translateX(" + dx + "px)"; }
  }, { passive: true });
  drawer.addEventListener("touchend", function () {
    drawer.classList.remove("dragging");
    if (dx > 90) closeMenu(); else drawer.style.transform = "";
    startX = null; dx = 0;
  });

  /* Days-to-go line at the foot of the menu */
  var dc = document.getElementById("drawer-count");
  var dleft = daysUntil("2028-03-16");
  if (dc && dleft > 0) dc.textContent = dleft.toLocaleString("en-US") + " days to go";

  /* Highlight the section you're reading in the menu */
  var navLinks = drawer.querySelectorAll("[data-nav]");
  var spyIds = [];
  for (var n = 0; n < navLinks.length; n++) spyIds.push(navLinks[n].getAttribute("data-nav"));
  function markCurrent() {
    var line = window.innerHeight * 0.3, current = "top";
    for (var j = 0; j < spyIds.length; j++) {
      var el = document.getElementById(spyIds[j]);
      if (el && el.getBoundingClientRect().top <= line) current = spyIds[j];
    }
    for (var k = 0; k < navLinks.length; k++) {
      if (navLinks[k].getAttribute("data-nav") === current) navLinks[k].setAttribute("aria-current", "true");
      else navLinks[k].removeAttribute("aria-current");
    }
  }
  var spyQueued = false;
  window.addEventListener("scroll", function () {
    if (spyQueued) return; spyQueued = true;
    requestAnimationFrame(function () { spyQueued = false; markCurrent(); });
  }, { passive: true });
  markCurrent();

  /* What-if scenarios */
  var scenarios = {
    "vikand": {
      title: "Vikand declines a medical form",
      verdict: "Full refund of everything booked through HX — or the same value as credit toward a future HX voyage.",
      detail: "This is the situation the HX medical screening promise covers. It applies to the passenger concerned and everyone sharing their cabin; anyone in a different cabin is covered only if HX chooses to extend it, which is a reason for all four to share one cabin. It does not cover flights booked outside HX (the separate tickets to Buenos Aires); those are covered by travel insurance. The refund must be requested within 60 days of the decline, and the form itself must be submitted by Thu 3 Feb 2028. HX states that 99.9% of forms are accepted."
    },
    "cancel-early": {
      title: "Someone cancels, 3+ months before departure",
      verdict: "They lose the 15% deposit — about $1,587 on a $10,578 fare — and nothing more.",
      detail: "With 90 or more days' written notice, HX's charge is 15%, which is the deposit already paid. Because the deposit is 15%, the total amount at risk for the whole party during the first year after booking is the deposits only. Note: if the person shares a cabin, the remaining guests are repriced at the rate for the smaller cabin, in addition to the cancellation charge."
    },
    "cancel-late": {
      title: "Someone cancels in the last two months",
      verdict: "60–89 days out: 50% charge. 30–59 days: 75%. Under 30 days: 100%.",
      detail: "The ladder gets steep once the balance is paid on 17 Dec 2027 — which is precisely why the insurance is bought within 14 days of the deposit. If the reason is a covered medical one, standard travel insurance can pay out where HX's ladder doesn't; if it's any other reason, only Cancel For Any Reason helps, returning 50–75% when cancelled at least 48–72 hours before departure."
    },
    "health-after": {
      title: "Health changes after Vikand approval",
      verdict: "The Vikand promise does not cover this. This situation is covered by travel insurance instead.",
      detail: "The promise only pays out on a decline of the first submitted form. A health change after approval is a standard travel-insurance claim (covered reasons pay 100% of non-refundable costs) or, if the reason isn't a listed one, a Cancel For Any Reason claim at 50–75%. This is also why the policies include $1M evacuation cover: if something happens during the trip itself, the evacuation cover is the number that matters."
    },
    "change-mind": {
      title: "The trip is cancelled for a non-medical reason",
      verdict: "Without CFAR: HX's standard cancellation charges apply in full. With CFAR: 50–75% is returned.",
      detail: "If there is no medical reason and no other covered event, Cancel For Any Reason is the only cover that pays out. It applies only if it was bought within 14–21 days of the deposit and the cancellation is made at least 48–72 hours before departure. It never returns the full amount."
    },
    "hx-cancels": {
      title: "HX cancels the sailing",
      verdict: "HX's general terms do not guarantee a full refund in this situation.",
      detail: "If HX cancels for reasons beyond its control (weather, mechanical breakdown, war, acts of God — 'force majeure'), its terms say it may cancel without liability or compensation. For other cancellations or major deviations, HX refunds in proportion to the part of the trip that didn't take place — not a promised 100%. If HX can't run the trip for lack of numbers, it must say so at least 20 days before departure. Travel insurance with trip-cancellation cover is the backstop here too."
    }
  };
  var seg = document.getElementById("scenario-seg");
  var scTitle = document.getElementById("sc-title");
  var scVerdict = document.getElementById("sc-verdict");
  var scDetail = document.getElementById("sc-detail");
  function showScenario(key) {
    var s = scenarios[key];
    if (!s) return;
    scTitle.textContent = s.title;
    scVerdict.textContent = s.verdict;
    scDetail.textContent = s.detail;
    var btns = seg.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", String(btns[i].getAttribute("data-scenario") === key));
    }
  }
  seg.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) showScenario(b.getAttribute("data-scenario"));
  });
  showScenario("vikand");

  /* Cost calculator */
  var state = { party: 4, option: "hxrr", cfar: false };
  var OPTIONS = {
    hxrr: {
      name: "HX Highlights — Polar Outside, MS Fridtjof Nansen, 16 Mar 2028",
      pp: 10578,
      cruise: { 3: 31734, 4: 42312 },
      cruiseNote: "3 × $10,578 / 4 × $10,578 — indicative: HX publishes no triple or quad fare, so this is the two-sharing rate multiplied out until HX quotes it in writing.",
      depositPct: 0.15
    },
    hxbalcony: {
      name: "HX Highlights — Arctic Superior balcony (XT), 16 Mar 2028",
      pp: 12781,
      cruise: { 3: 38343, 4: 51124 },
      cruiseNote: "At $12,781 per person — same indicative caveat: multiplied from the two-sharing rate, not an HX quote.",
      depositPct: 0.15
    },
    g: {
      name: "G Adventures Antarctica Classic — Main Deck Triple, 23 Mar 2028",
      cruise: { 3: 29697, 4: [40996, 45196] },
      cruiseNote: "Three travel in the published Main Deck Triple at $9,899 pp. For four, the range runs from triple + a fourth berth in the cheapest twin (a floor — the solo supplement is unconfirmed) to two twin cabins at $11,299 pp.",
      flights: { 3: 600, 4: 800 },
      depositPct: null
    }
  };
  var INSURANCE = { 3: [1400, 1800], 4: [1700, 2200] };

  function segWire(id, attr, apply) {
    var el = document.getElementById(id);
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var btns = el.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", "false");
      b.setAttribute("aria-pressed", "true");
      apply(b.getAttribute(attr));
      render();
    });
  }
  segWire("party-seg", "data-party", function (v) { state.party = parseInt(v, 10); });
  segWire("option-seg", "data-option", function (v) { state.option = v; });
  segWire("cfar-seg", "data-cfar", function (v) { state.cfar = v === "yes"; });

  function render() {
    var opt = OPTIONS[state.option];
    var p = state.party;
    var cruise = opt.cruise[p];
    var cruiseLo = Array.isArray(cruise) ? cruise[0] : cruise;
    var cruiseHi = Array.isArray(cruise) ? cruise[1] : cruise;
    var ins = INSURANCE[p].slice();
    if (state.cfar) { ins = [Math.round(ins[0] * 1.4), Math.round(ins[1] * 1.6)]; }
    var flights = opt.flights ? opt.flights[p] : 0;
    var lo = cruiseLo + ins[0] + flights;
    var hi = cruiseHi + ins[1] + flights;

    var lines = "";
    lines += '<div class="calc-line"><span>' + opt.name + "</span><span class=\"amt\">" + range(cruiseLo, cruiseHi) + "</span></div>";
    if (flights) {
      lines += '<div class="calc-line"><span>Buenos Aires–Ushuaia flights (not included by G; HX includes its charter)</span><span class="amt">≈ ' + fmt(flights) + "</span></div>";
    }
    lines += '<div class="calc-line"><span>Travel insurance for ' + p + (state.cfar ? ", with Cancel For Any Reason added" : "") + '</span><span class="amt">≈ ' + range(ins[0], ins[1]) + "</span></div>";
    document.getElementById("calc-lines").innerHTML = lines;
    document.getElementById("calc-total").textContent = "≈ " + range(lo, hi);

    var note = opt.cruiseNote + " Insurance figures are planning brackets from published sample prices (Dad ≈ $1,100–$1,400 with $1M evacuation cover; Andy & Beth ≈ $290–$400 together; Hudson ≈ $280–$370)" + (state.cfar ? ", with the CFAR uplift of +40–60% on premiums applied." : ".") + " International flights to Buenos Aires are extra — budget $1,320–$1,630 per confirmed seat (Dad, and Hudson until his ZED eligibility is confirmed).";
    if (state.option === "g") note += " G's tips (about $10–15 per person per day) are also extra.";
    document.getElementById("calc-note").textContent = note;

    var dep = document.getElementById("calc-deposit");
    if (opt.depositPct) {
      dep.textContent = "Due at booking: just the 15% deposit — ≈ " + fmt(Math.round(cruiseLo * opt.depositPct)) + (cruiseHi !== cruiseLo ? " – " + fmt(Math.round(cruiseHi * opt.depositPct)) : "") + ". The balance isn't due until Fri 17 Dec 2027.";
    } else {
      dep.textContent = "G's deposit and final-payment terms weren't re-verified in this research — confirm them with G before relying on them.";
    }
  }
  render();

  /* ---------------------------------------------------------------
     Read aloud: uses the device's built-in voice (no account, no cost)
     --------------------------------------------------------------- */
  var synth = window.speechSynthesis;
  var listenBtns = document.querySelectorAll(".listen");
  var speaking = null; // { btn, section, token }

  function readableBlocks(section) {
    var sel = "h2, .stat, .fact, .inshort p, p, li, h3, h4, tr, summary, .calc-line, .calc-total";
    var all = section.querySelectorAll(sel);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest("[aria-hidden='true'], .sr-only, .back, .listen, button, .choices, .check-actions, .done-note, [hidden], .section-kicker, .inshort-label, .faq-tools, .faq-sources, .route-head .small")) continue;
      // skip if an ancestor is already in the list (avoid reading twice)
      var parentPicked = false;
      for (var j = 0; j < out.length; j++) { if (out[j].contains(el)) { parentPicked = true; break; } }
      if (parentPicked) continue;
      // closed FAQ answers: read the question only
      var det = el.closest("details");
      if (det && !det.open && el.tagName !== "SUMMARY") continue;
      out.push(el);
    }
    return out;
  }
  function textOf(el) {
    if (el.tagName === "TR") {
      var cells = el.querySelectorAll("th, td"), parts = [];
      for (var i = 0; i < cells.length; i++) { var t = cells[i].innerText.trim(); if (t) parts.push(t); }
      return parts.join(". ");
    }
    if (el.classList.contains("stat") || el.classList.contains("fact")) {
      var bits = el.querySelectorAll("p, dt, dd"), words = [];
      for (var k = 0; k < bits.length; k++) words.push(bits[k].innerText.trim());
      return words.join(" ");
    }
    return el.innerText.replace(/\s+/g, " ").trim();
  }
  function clearReading() {
    var r = document.querySelectorAll(".reading");
    for (var i = 0; i < r.length; i++) r[i].classList.remove("reading");
  }
  function setListenState(btn, on) {
    btn.setAttribute("aria-pressed", String(on));
    btn.querySelector(".listen-icon").textContent = on ? "⏹" : "🔊";
    btn.querySelector(".listen-label").textContent = on ? "Stop reading" : "Read aloud";
  }
  function stopReading() {
    if (speaking) { setListenState(speaking.btn, false); speaking = null; }
    if (synth) synth.cancel();
    clearReading();
  }
  function pickVoice() {
    var voices = synth.getVoices() || [];
    var lang = (document.documentElement.lang || "en").toLowerCase();
    var best = null;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i], vl = (v.lang || "").toLowerCase();
      if (vl.indexOf(lang) !== 0) continue;
      if (!best) best = v;
      if (v.localService && vl === "en-us") { best = v; break; }
    }
    return best;
  }
  function readSection(btn) {
    var section = btn.closest("section");
    var blocks = readableBlocks(section);
    var token = {};
    speaking = { btn: btn, section: section, token: token };
    setListenState(btn, true);
    var voice = pickVoice();
    var i = 0;
    function next() {
      if (!speaking || speaking.token !== token) return;
      clearReading();
      if (i >= blocks.length) { stopReading(); return; }
      var el = blocks[i++], text = textOf(el);
      if (!text) { next(); return; }
      el.classList.add("reading");
      var r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 40) el.scrollIntoView({ block: "center", behavior: "smooth" });
      // short pieces avoid a known cut-off with long utterances in some browsers
      var u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : "en-US";
      u.rate = 0.92;
      u.onend = next;
      u.onerror = function (e) { if (e.error !== "interrupted" && e.error !== "canceled") next(); };
      synth.speak(u);
    }
    synth.cancel();
    setTimeout(next, 60);
  }
  if (synth && "SpeechSynthesisUtterance" in window) {
    for (var li = 0; li < listenBtns.length; li++) {
      listenBtns[li].hidden = false;
      listenBtns[li].addEventListener("click", function () {
        var mine = speaking && speaking.btn === this;
        stopReading();
        if (!mine) readSection(this);
      });
    }
    window.addEventListener("pagehide", stopReading);
  }

  /* ---------------------------------------------------------------
     Shared checklist: ticks saved on the server for everyone,
     with this device as a fallback if the server can't be reached
     --------------------------------------------------------------- */
  var checkItems = document.querySelectorAll("[data-check]");
  var syncStatus = document.getElementById("sync-status");
  var progressCount = document.getElementById("progress-count");
  var progressFill = document.getElementById("progress-fill");
  var API = "/api/checklist";
  var LOCAL_KEY = "checklist-local";
  var shared = location.protocol === "https:" || location.hostname === "localhost";
  var steps = {};

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  function renderChecks() {
    var done = 0;
    for (var i = 0; i < checkItems.length; i++) {
      var li = checkItems[i], id = li.getAttribute("data-check");
      var st = steps[id], isDone = !!(st && st.done);
      if (isDone) done++;
      li.classList.toggle("is-done", isDone);
      var b = li.querySelector(".done-btn");
      b.setAttribute("aria-pressed", String(isDone));
      b.querySelector(".done-label").textContent = isDone ? "Done" : "Mark as done";
      var note = li.querySelector(".done-note");
      if (isDone && st.at) { note.hidden = false; note.textContent = "✓ Marked done on " + fmtDate(st.at) + ". Tap “Done” again to undo."; }
      else { note.hidden = true; note.textContent = ""; }
    }
    if (progressCount) progressCount.textContent = done + " of " + checkItems.length;
    if (progressFill) progressFill.style.width = (100 * done / checkItems.length) + "%";
  }
  function setSync(text, ok) {
    if (!syncStatus) return;
    syncStatus.textContent = text;
    syncStatus.classList.toggle("sync-bad", !ok);
  }
  function loadLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(steps)); } catch (e) {} }

  function fetchShared() {
    if (!shared || !window.fetch) {
      steps = loadLocal(); renderChecks();
      setSync("Ticks are saved on this device only (the shared list works on the live website).", false);
      return;
    }
    fetch(API, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (data) {
      steps = (data && data.steps) || {};
      saveLocal(); renderChecks();
      setSync("✓ Shared list — up to date.", true);
    }).catch(function () {
      steps = loadLocal(); renderChecks();
      setSync("Couldn't reach the shared list right now — showing the last copy saved on this device.", false);
    });
  }
  /* Changes are sent one at a time, in order, so a slow earlier reply can
     never overwrite a newer tick. While changes are waiting, only the step a
     reply is about is taken from the server; the full list is taken from the
     server once nothing is waiting. */
  var queue = Promise.resolve();
  var pending = 0;
  function toggleStep(id, done) {
    var before = steps[id];
    steps[id] = { done: done, at: new Date().toISOString() };
    saveLocal(); renderChecks();
    if (!shared || !window.fetch) return;
    pending++;
    setSync("Saving…", true);
    queue = queue.then(function () {
      return fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: id, done: done })
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (data) {
        pending--;
        var server = (data && data.steps) || {};
        if (pending === 0) steps = server;
        else if (server[id]) steps[id] = server[id];
        saveLocal(); renderChecks();
        if (pending === 0) setSync("✓ Saved — everyone will see this.", true);
      }).catch(function () {
        pending--;
        if (before === undefined) delete steps[id]; else steps[id] = before;
        saveLocal(); renderChecks();
        setSync("Sorry — that didn't save. Please check your connection and try again.", false);
      });
    });
  }
  for (var ci = 0; ci < checkItems.length; ci++) {
    checkItems[ci].querySelector(".done-btn").addEventListener("click", function () {
      var li = this.closest("[data-check]");
      toggleStep(li.getAttribute("data-check"), this.getAttribute("aria-pressed") !== "true");
    });
  }
  if (checkItems.length) {
    fetchShared();
    document.addEventListener("visibilitychange", function () { if (!document.hidden && pending === 0) fetchShared(); });
  }

  /* ---------------------------------------------------------------
     "New since your last visit" + footer list of updates
     --------------------------------------------------------------- */
  var UPDATES = (window.TRIP_UPDATES || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  function niceDay(iso) {
    var d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
  }
  var log = document.getElementById("updates-log");
  if (log) {
    for (var ui = 0; ui < UPDATES.length; ui++) {
      for (var uj = 0; uj < UPDATES[ui].items.length; uj++) {
        var row = document.createElement("li");
        var strong = document.createElement("strong");
        strong.textContent = niceDay(UPDATES[ui].date) + ": ";
        row.appendChild(strong);
        row.appendChild(document.createTextNode(UPDATES[ui].items[uj]));
        log.appendChild(row);
      }
    }
  }
  var wn = document.getElementById("whatsnew");
  if (wn && UPDATES.length) {
    var latest = UPDATES[0].date, seen = null;
    try { seen = localStorage.getItem("updates-seen"); } catch (e) {}
    var markSeen = function () { try { localStorage.setItem("updates-seen", latest); } catch (e) {} };
    // Returning visitors from before this feature existed have other saved settings.
    var returning = false;
    try { returning = !!(localStorage.getItem("textsize") || localStorage.getItem(LOCAL_KEY)); } catch (e) {}
    if (!seen && !returning) {
      markSeen(); // first visit: everything is new, so no banner
    } else if (!seen || seen < latest) {
      var list = document.getElementById("whatsnew-list");
      for (var wi = 0; wi < UPDATES.length; wi++) {
        if (seen && UPDATES[wi].date <= seen) break;
        if (!seen && wi > 0) break;
        for (var wj = 0; wj < UPDATES[wi].items.length; wj++) {
          var item = document.createElement("li");
          item.textContent = UPDATES[wi].items[wj];
          list.appendChild(item);
        }
      }
      wn.hidden = false;
      document.getElementById("whatsnew-ok").addEventListener("click", function () {
        markSeen(); wn.hidden = true;
      });
    }
  }

  /* ---------------------------------------------------------------
     FAQ: open / close all answers
     --------------------------------------------------------------- */
  var faqToggle = document.getElementById("faq-toggle");
  if (faqToggle) {
    var qas = document.querySelectorAll(".faq details");
    var syncFaqBtn = function () {
      var allOpen = true;
      for (var i = 0; i < qas.length; i++) if (!qas[i].open) allOpen = false;
      faqToggle.textContent = allOpen ? "Close all answers" : "Open all answers";
    };
    faqToggle.addEventListener("click", function () {
      var open = faqToggle.textContent.indexOf("Open") === 0;
      for (var i = 0; i < qas.length; i++) qas[i].open = open;
      syncFaqBtn();
    });
    for (var qi = 0; qi < qas.length; qi++) qas[qi].addEventListener("toggle", syncFaqBtn);
  }

  /* ---------------------------------------------------------------
     Offline copy (service worker) — only on the real website
     --------------------------------------------------------------- */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
})();
