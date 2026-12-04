/* The home page: a system that builds itself in the opening (under the visitor's own name, if they
   type one), How a build goes as a story you scroll or drag through, the wall of sample apps, and the
   way each section arrives on a phone. No dependencies. With reduced motion (the phone's setting or
   the header's switch) everything shows finished and nothing moves on its own. */
(function () {
  "use strict";

  var motionOff = function () {
    return window.TSS ? window.TSS.motionOff() : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function money2(n) { return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* =====================================================================
     1. The stage
     ===================================================================== */
  var stage = document.querySelector("[data-stage]");
  if (stage) (function () {
    var screen = stage.querySelector("[data-screen]"), canvas = stage.querySelector("[data-canvas]");
    var appBox = stage.querySelector("[data-app]"), bp = stage.querySelector("[data-bp]");
    var specEl = stage.querySelector("[data-spec]"), stateEl = stage.querySelector("[data-state]");
    var logo = stage.querySelector("[data-logo]"), shield = stage.querySelector("[data-shield]");
    var tabsEl = stage.querySelector("[data-tabs]"), pauseBtn = stage.querySelector("[data-pause]"), useLink = stage.querySelector("[data-use]");
    var tryBase = useLink.getAttribute("href").replace(/#.*$/, "");
    var DUR = 6400, SVG = "http://www.w3.org/2000/svg";

    var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    function week(rows) {
      var h = '<span></span>' + DAYS.map(function (d) { return '<span class="d">' + d + "</span>"; }).join("");
      rows.forEach(function (r) {
        h += '<span class="s">' + r[0] + "</span>";
        for (var d = 0; d < 7; d++) {
          var b = r[1][d];
          h += b ? '<span class="bk' + (b[2] ? " held" : "") + '"><b>' + b[0] + "</b><span>" + b[1] + "</span></span>" : '<span class="c"></span>';
        }
      });
      return h;
    }
    var sub = 1850 + 6 * 240 + 180, tax = sub * 7.25 / 100;

    var SCENES = [
      { id: "works", code: "SYS-01", kind: "Work orders", sector: "Public works", html: appBox.innerHTML },
      { id: "gov", code: "SYS-03", kind: "Permit desk", sector: "Local government", html:
        '<div class="app sc-gov" data-scene="gov">' +
          '<div class="a-top" data-b><span class="a-ic"></span><b>Permit desk</b><span class="a-who">Clerk\'s office</span><span class="a-clock">9:15 AM</span></div>' +
          '<div class="a-body"><div class="a-side" data-b><span class="a-sh">Permits</span><span class="a-nv">Apply (resident)</span><span class="a-nv on">Queue (clerk)</span><span class="a-nv">Fee table</span></div>' +
          '<div class="a-main">' +
            '<div class="a-head" data-b><h3>Queue</h3><span class="a-sum"><b data-count="4">4</b> applications this week</span><span class="a-btn solid w-only">Review next</span></div>' +
            '<div class="a-kpis w-only"><div class="a-kpi" data-b><small>Approved</small><b data-count="2">2</b></div><div class="a-kpi" data-b><small>Waiting</small><b data-count="2">2</b></div><div class="a-kpi" data-b><small>Fees</small><b data-count="285" data-pre="$">$285</b></div></div>' +
            '<div class="a-tbl" data-clip><div class="a-tr h"><span>No.</span><span class="w-cell">Type</span><span>Address</span><span>Status</span></div>' +
              '<div class="a-tr" data-b><b>2026-0139</b><span class="w-cell">Fence</span><span>118 Birch Ct<small>M. Alvarez</small></span><span class="pill ok">Approved</span></div>' +
              '<div class="a-tr" data-b><b>2026-0140</b><span class="w-cell">Deck</span><span>42 Lakeview Dr<small>T. Brennan, $135</small></span><span class="pill">Received</span></div>' +
              '<div class="a-tr" data-b><b>2026-0141</b><span class="w-cell">Sign</span><span>300 Main St<small>Site plan missing</small></span><span class="pill warn">Needs info</span></div>' +
              '<div class="a-tr" data-b><b>2026-0142</b><span class="w-cell">Garage sale</span><span>7 Pine St<small>D. Kowalski</small></span><span class="pill ok">Approved</span></div>' +
              '<div class="a-tr n-row" data-b><b>2026-0143</b><span class="w-cell">Pool</span><span>15 Elm St<small>R. Osei, $150</small></span><span class="pill">Received</span></div>' +
              '<div class="a-tr n-row" data-b><b>2026-0144</b><span class="w-cell">Driveway</span><span>9 Cedar Ave<small>L. Novak</small></span><span class="pill ok">Approved</span></div>' +
              '<div class="a-tr n-row" data-b><b>2026-0145</b><span class="w-cell">Block party</span><span>Maple St<small>Street closure form</small></span><span class="pill warn">Needs info</span></div>' +
            "</div></div></div></div>" },
      { id: "park", code: "SYS-04", kind: "Reservations", sector: "Park district", html:
        '<div class="app sc-park" data-scene="park">' +
          '<div class="a-top" data-b><span class="a-ic"></span><b>Park district reservations</b><span class="a-who">Front desk</span><span class="a-clock">4:05 PM</span></div>' +
          '<div class="a-body"><div class="a-side" data-b><span class="a-sh">Reservations</span><span class="a-nv on">This week</span><span class="a-nv">Book a space</span><span class="a-nv">Rates</span></div>' +
          '<div class="a-main">' +
            '<div class="a-head" data-b><h3>This week</h3><span class="a-sum"><b data-count="4">4</b> bookings, <b data-count="290" data-pre="$">$290</b> in fees</span><span class="a-btn solid w-only">Book a space</span></div>' +
            '<div class="a-week" data-b>' + week([
              ["Room A", { 0: ["Garden club", "6-8 pm"] }],
              ["Room B", { 2: ["Story time", "10-noon", true] }],
              ["Pavilion", { 5: ["Reunion", "1-3 pm"] }],
              ["Ball field 1", { 5: ["Hawks game", "9-11 am"] }]
            ]) + "</div>" +
            '<div class="a-note w-only" data-b>Room B on Wednesday is held until the deposit comes in.</div>' +
            '<div class="a-list n-list" data-clip>' +
              '<div class="a-li" data-b><b>Garden club</b><span>Room A</span><small>Mon, 6 to 8 pm</small><span class="pill ok">Paid</span></div>' +
              '<div class="a-li" data-b><b>Story time</b><span>Room B</span><small>Wed, 10 to noon</small><span class="pill warn">Held</span></div>' +
              '<div class="a-li" data-b><b>Hawks game</b><span>Ball field 1</span><small>Sat, 9 to 11 am</small><span class="pill ok">Paid</span></div>' +
              '<div class="a-li" data-b><b>Reunion</b><span>Pavilion</span><small>Sat, 1 to 3 pm</small><span class="pill ok">Paid</span></div>' +
            "</div>" +
          "</div></div></div>" },
      { id: "biz", code: "SYS-05", kind: "Estimates", sector: "Small business", html:
        '<div class="app sc-biz" data-scene="biz">' +
          '<div class="a-top" data-b><span class="a-ic"></span><b>Hart Electric estimates</b><span class="a-who">Hart Electric</span><span class="a-clock">2:30 PM</span></div>' +
          '<div class="a-body"><div class="a-side" data-b><span class="a-sh">Office</span><span class="a-nv on">New estimate</span><span class="a-nv">Recent</span></div>' +
          '<div class="a-main">' +
            '<div class="a-head" data-b><h3>Estimate #1043</h3><span class="a-btn solid">Send it</span></div>' +
            '<div class="a-meta" data-b><span>For <b>Lakeside Dental</b></span><span class="w-only">Job <b>Panel upgrade and six new circuits</b></span></div>' +
            '<div class="a-est" data-b><div class="a-ln h"><span>Item</span><span>Qty</span><span>Amount</span></div>' +
              '<div class="a-ln" data-b><span>200 A panel, parts and labor</span><span>1</span><span>' + money2(1850) + "</span></div>" +
              '<div class="a-ln" data-b><span>20 A circuit, each</span><span>6</span><span>' + money2(1440) + "</span></div>" +
              '<div class="a-ln" data-b><span>Permit and inspection</span><span>1</span><span>' + money2(180) + "</span></div>" +
              '<div class="a-ln w-only" data-b><span>Tax 7.25%</span><span></span><span>' + money2(tax) + "</span></div>" +
              '<div class="a-ln t" data-b><span>Total</span><span></span><span data-count="' + (sub + tax) + '" data-money>' + money2(sub + tax) + "</span></div>" +
            "</div>" +
            '<div class="a-note w-only" data-b>Valid for 30 days. Reply to this message to accept.</div>' +
            '<div class="a-list n-list" data-clip>' +
              '<div class="a-li" data-b><b>#1042</b><span>Oak Street Bakery</span><small>Two new outlets</small><span class="pill ok">Accepted</span></div>' +
              '<div class="a-li" data-b><b>#1041</b><span>Prairie City Library</span><small>Lighting, reading room</small><span class="pill">Sent</span></div>' +
              '<div class="a-li" data-b><b>#1040</b><span>Lakeside Dental</span><small>Service call</small><span class="pill ok">Accepted</span></div>' +
            "</div>" +
            "</div></div></div>" }
    ];

    /* ---- Size: the apps are drawn at a fixed size and scaled to the window. On a phone the
       canvas is 340 wide and as tall as the first screen has room for, so the opening fills
       the screen on a short phone and a tall one alike. ---- */
    var size = "", CH = 350;
    var introEl = stage.closest(".intro"), grid = introEl && introEl.querySelector(".intro-grid");
    var snapMQ = window.matchMedia ? window.matchMedia("(max-width: 879px) and (orientation: portrait) and (min-height: 560px) and (hover: none) and (pointer: coarse)") : { matches: false };
    var baseH = window.innerHeight, baseW = window.innerWidth;
    function narrowHeight(k) {
      if (!snapMQ.matches || !grid) return 230;
      var cs = getComputedStyle(introEl);
      var other = grid.offsetHeight - screen.offsetHeight;   // everything in the opening but the screen itself
      var room = baseH - 67 - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - other;
      return Math.round(clamp(room / k, 230, 440));
    }
    function fit() {
      var w = screen.clientWidth;
      if (!w) return;
      if (window.innerWidth !== baseW) { baseW = window.innerWidth; baseH = window.innerHeight; }   // turned, not the keyboard
      var next = w < 470 ? "narrow" : "wide";
      var k = w / (next === "narrow" ? 340 : 560);
      if (next !== size) {
        size = next; stage.setAttribute("data-size", size);
        if (building) finishNow();
      }
      var h = size === "narrow" ? narrowHeight(k) : 350;
      if (Math.abs(h - CH) >= 2) {
        CH = h; stage.style.setProperty("--ch", CH);
        stage.toggleAttribute("data-tall", size === "narrow" && CH >= 300);
        if (building) finishNow();
      }
      canvas.style.setProperty("--k", k.toFixed(4));
    }

    /* ---- Tabs ---- */
    var tabs = SCENES.map(function (sc, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "stage-tab"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<span class="mlabel">' + sc.code + "</span><b>" + sc.sector + "</b><small>" + sc.kind + '</small><i class="prog" aria-hidden="true"></i>';
      b.setAttribute("aria-label", sc.sector + ": " + sc.kind);
      b.addEventListener("click", function () { picked = true; go(i, true); });
      tabsEl.appendChild(b);
      return b;
    });
    tabsEl.hidden = false;

    /* ---- State ---- */
    var current = 0, building = false, timers = [], nextTimer = null, sceneT0 = 0, remaining = DUR;
    var userPaused = false, offscreen = false, introDone = false, picked = false;
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function clearAll() { timers.forEach(clearTimeout); timers = []; clearTimeout(nextTimer); nextTimer = null; }
    function setLive(live) {
      stateEl.classList.toggle("building", !live); stateEl.querySelector("b").textContent = live ? "Live" : "Building";
      stage.classList.toggle("is-live", live);
    }
    function label(i) {
      var sc = SCENES[i];
      specEl.textContent = sc.code + " / " + sc.kind + " / " + sc.sector;
      useLink.href = tryBase + "#try-" + sc.id;
      useLink.textContent = "Use the " + sc.kind.toLowerCase() + " sample";
      tabs.forEach(function (t, j) { t.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    }
    function runProgress(ms) {
      tabs.forEach(function (t) { t.querySelector(".prog").classList.remove("run"); });
      if (motionOff()) return;
      var p = tabs[current].querySelector(".prog");
      p.style.setProperty("--dur", ms + "ms");
      void p.offsetWidth; p.classList.add("run");
    }

    /* ---- The blueprint: an outline for each part, drawn before the part arrives ---- */
    function blueprint(app) {
      var cw = size === "narrow" ? 340 : 560, ch = CH;
      var cr = canvas.getBoundingClientRect(), k = cr.width / cw;
      bp.setAttribute("viewBox", "0 0 " + cw + " " + ch);
      bp.classList.remove("draw", "fade");
      while (bp.firstChild) bp.removeChild(bp.firstChild);
      var parts = [app].concat(Array.prototype.slice.call(app.querySelectorAll("[data-b]")));
      parts.forEach(function (el, i) {
        if (!el.getClientRects().length) return;
        var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        var top = r.top, bottom = r.bottom, clip = el.parentNode && el.parentNode.closest ? el.parentNode.closest("[data-clip]") : null;
        if (clip) { var c = clip.getBoundingClientRect(); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
        var x = (r.left - cr.left) / k, y = (top - cr.top) / k, w = r.width / k, h = (bottom - top) / k;
        if (w < 2 || h < 4) return;
        var rect = document.createElementNS(SVG, "rect");
        var rx = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, 10);
        rect.setAttribute("x", x.toFixed(1)); rect.setAttribute("y", y.toFixed(1));
        rect.setAttribute("width", w.toFixed(1)); rect.setAttribute("height", h.toFixed(1));
        rect.setAttribute("rx", rx);
        rect.style.setProperty("--len", Math.ceil(2 * (w + h)));
        rect.style.setProperty("--d", i * 26);
        bp.appendChild(rect);
      });
      var ar = app.getBoundingClientRect();
      var t = document.createElementNS(SVG, "text");
      t.setAttribute("x", ((ar.left - cr.left) / k + 2).toFixed(1)); t.setAttribute("y", ((ar.top - cr.top) / k - 4).toFixed(1));
      t.textContent = SCENES[current].code + " / drawing";
      bp.appendChild(t);
      void bp.getBoundingClientRect();
      bp.classList.add("draw");
    }

    function countUp(app) {
      Array.prototype.forEach.call(app.querySelectorAll("[data-count]"), function (el) {
        var to = parseFloat(el.getAttribute("data-count")), pre = el.getAttribute("data-pre") || "", money = el.hasAttribute("data-money");
        var fmt = function (v) { return money ? money2(v) : pre + Math.round(v).toLocaleString("en-US"); };
        var t0 = performance.now(), dur = 900;
        (function step(now) {
          var p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt(p < 1 ? to * e : to);
          if (p < 1 && building) requestAnimationFrame(step); else el.textContent = fmt(to);
        })(t0);
      });
    }

    function finishNow() {
      clearAll();
      building = false;
      var app = appBox.querySelector(".app");
      if (app) { app.classList.remove("building", "go", "leaving"); countUpDone(app); }
      bp.classList.remove("draw"); bp.classList.add("fade");
      setLive(true);
    }
    function countUpDone(app) {
      Array.prototype.forEach.call(app.querySelectorAll("[data-count]"), function (el) {
        var to = parseFloat(el.getAttribute("data-count"));
        el.textContent = el.hasAttribute("data-money") ? money2(to) : (el.getAttribute("data-pre") || "") + Math.round(to).toLocaleString("en-US");
      });
    }

    /* ---- The visitor's own name on the system. It stays in this browser tab (sessionStorage),
       so the Start a build form can fill in the organization; nothing is sent anywhere. ---- */
    var org = "";
    try { org = (sessionStorage.getItem("tss-org") || "").replace(/\s+/g, " ").trim().slice(0, 26); } catch (e) {}
    function applyName(app) {
      if (!org || !app) return;
      var sc = SCENES[current], b = app.querySelector(".a-top b"), who = app.querySelector(".a-who");
      if (b) b.textContent = org + " " + sc.kind.toLowerCase();
      if (who && sc.id === "biz") who.textContent = org;
      app.classList.add("named");
    }

    /* ---- One scene: blueprint, parts, numbers, live ---- */
    function build(i, animate) {
      clearAll();
      current = i; label(i);
      appBox.innerHTML = SCENES[i].html;
      var app = appBox.querySelector(".app");
      applyName(app);
      if (!animate) {
        building = false; bp.classList.remove("draw"); bp.classList.add("fade");
        setLive(true); runProgress(0);
        return;
      }
      building = true; setLive(false);
      blueprint(app);
      Array.prototype.forEach.call(app.querySelectorAll("[data-b]"), function (el, n) { el.style.setProperty("--d", n * 52); });
      app.classList.add("building");
      later(function () { app.classList.add("go"); }, 620);
      later(function () { countUp(app); }, 900);
      later(function () { bp.classList.add("fade"); }, 1750);
      later(function () { building = false; setLive(true); }, 2150);
      later(function () { app.classList.remove("building", "go"); }, 2600);
      sceneT0 = performance.now(); remaining = DUR;
      runProgress(DUR);
      schedule();
    }
    function schedule() {
      clearTimeout(nextTimer); nextTimer = null;
      if (userPaused || offscreen || motionOff()) return;
      sceneT0 = performance.now();
      nextTimer = setTimeout(advance, remaining);
    }
    function advance() {
      var app = appBox.querySelector(".app");
      if (app) app.classList.add("leaving");
      later(function () { build((current + 1) % SCENES.length, true); }, 320);
    }
    function hold() {
      if (!nextTimer) return;
      clearTimeout(nextTimer); nextTimer = null;
      remaining = Math.max(400, remaining - (performance.now() - sceneT0));
    }
    function go(i, fromUser) {
      if (fromUser && i === current && !building) return;
      build(i, !motionOff());
    }

    /* ---- Pause (anything that moves for more than five seconds must be stoppable) ---- */
    pauseBtn.addEventListener("click", function () {
      userPaused = !userPaused;
      pauseBtn.setAttribute("aria-pressed", userPaused ? "true" : "false");
      pauseBtn.querySelector("span").textContent = userPaused ? "Play" : "Pause";
      stage.classList.toggle("paused", userPaused);
      if (userPaused) hold(); else schedule();
    });

    /* ---- Put your name on it ---- */
    var nameForm = stage.querySelector("[data-name-form]"), nameInput = nameForm && nameForm.querySelector("input"), namedEl = stage.querySelector("[data-named]");
    var startLink = introEl && introEl.querySelector(".intro-actions a");
    function showNamed() {
      if (!namedEl) return;
      namedEl.textContent = "";
      if (!org) { namedEl.hidden = true; return; }
      var b = document.createElement("b"); b.textContent = org;
      namedEl.appendChild(document.createTextNode("Built for ")); namedEl.appendChild(b);
      namedEl.appendChild(document.createTextNode(" in a few seconds. The real one starts with "));
      var a = document.createElement("a"); a.href = startLink ? startLink.getAttribute("href") : "start.html"; a.textContent = "one conversation";
      namedEl.appendChild(a); namedEl.appendChild(document.createTextNode("."));
      namedEl.hidden = false;
    }
    if (nameForm && nameInput) {
      if (org) { nameInput.value = org; showNamed(); }
      nameForm.addEventListener("submit", function (e) {
        e.preventDefault();
        org = nameInput.value.replace(/\s+/g, " ").trim().slice(0, 26);
        try { if (org) sessionStorage.setItem("tss-org", org); else sessionStorage.removeItem("tss-org"); } catch (err) {}
        nameInput.blur(); picked = true; showNamed();
        fit();   // the line under the field takes room; the canvas gives it up
        if (introDone) build(current, !motionOff());
      });
      nameInput.addEventListener("focus", hold);
      nameInput.addEventListener("blur", function () { if (introDone) schedule(); });
    }

    /* ---- Only run while it can be seen ---- */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          offscreen = !e.isIntersecting;
          stage.classList.toggle("paused", userPaused || offscreen);
          if (offscreen) hold(); else if (introDone) schedule();
        });
      }, { threshold: 0.2 }).observe(stage);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) hold(); else if (introDone && !offscreen) schedule();
    });

    /* ---- The shield: three pieces fly in, lock, catch the light, and land in the title bar ---- */
    function intro(done) {
      if (motionOff() || !shield.animate) { logo.classList.add("on"); done(); return; }
      shield.classList.add("run");
      var ease = "cubic-bezier(0.2, 0.8, 0.2, 1)";
      var l3 = shield.querySelector(".sh3"), l2 = shield.querySelector(".sh2"), l1 = shield.querySelector(".sh1");
      l3.animate([{ transform: "translate3d(-90px, -30px, 140px) rotateY(-75deg) rotateZ(-16deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 760, easing: ease, fill: "both" });
      l2.animate([{ transform: "translate3d(95px, -60px, 80px) rotateX(55deg) rotateZ(20deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 760, delay: 110, easing: ease, fill: "both" });
      l1.animate([{ transform: "translate3d(0, 110px, 160px) rotateX(-65deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 760, delay: 220, easing: ease, fill: "both" });
      shield.animate([{ transform: "scale(1)" }, { transform: "scale(1.07)" }, { transform: "scale(1)" }], { duration: 260, delay: 960, easing: "ease-out" });
      var g = shield.querySelector(".glint");
      if (g && g.animate) g.animate([{ transform: "skewX(-18deg) translateX(0px)" }, { transform: "skewX(-18deg) translateX(175px)" }], { duration: 560, delay: 1040, easing: "ease-in-out", fill: "both" });
      setTimeout(function () {
        var s = shield.getBoundingClientRect(), t = logo.getBoundingClientRect();
        var dx = (t.left + t.width / 2) - (s.left + s.width / 2), dy = (t.top + t.height / 2) - (s.top + s.height / 2);
        var k = t.height / s.height;
        var a = shield.animate([{ transform: "translate(0, 0) scale(1)", opacity: 1 }, { transform: "translate(" + dx + "px, " + dy + "px) scale(" + k + ")", opacity: 1 }], { duration: 620, easing: "cubic-bezier(0.6, 0, 0.3, 1)", fill: "forwards" });
        var fin = function () { shield.classList.remove("run"); logo.classList.add("on"); a.cancel(); };
        a.onfinish = fin;
        setTimeout(done, 260);
      }, 1700);
    }

    /* ---- Tilt toward the pointer (mouse only) ---- */
    var intro_ = stage.closest(".intro"), frame = stage.querySelector(".stage-frame");
    if (finePointer && intro_) {
      var raf = 0, px = 0, py = 0;
      intro_.addEventListener("mousemove", function (e) {
        px = e.clientX; py = e.clientY;
        if (raf || motionOff()) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = frame.getBoundingClientRect();
          var nx = clamp((px - (r.left + r.width / 2)) / r.width, -1, 1), ny = clamp((py - (r.top + r.height / 2)) / r.height, -1, 1);
          frame.style.setProperty("--ry", (nx * 6).toFixed(2) + "deg");
          frame.style.setProperty("--rx", (-ny * 5).toFixed(2) + "deg");
          frame.style.setProperty("--mx", ((px - r.left) / r.width * 100).toFixed(1) + "%");
          frame.style.setProperty("--my", ((py - r.top) / r.height * 100).toFixed(1) + "%");
        });
      });
      intro_.addEventListener("mouseleave", function () { frame.style.setProperty("--ry", "0deg"); frame.style.setProperty("--rx", "0deg"); });
    }

    /* ---- The motion switch, turned while the page is open ---- */
    document.addEventListener("tss:calm", function (e) {
      if (e.detail) {
        finishNow(); clearTimeout(nextTimer); nextTimer = null; runProgress(0);
        pauseBtn.hidden = true; logo.classList.add("on");
        frame.style.setProperty("--ry", "0deg"); frame.style.setProperty("--rx", "0deg");
      } else {
        pauseBtn.hidden = false; remaining = DUR; build(current, true);
      }
    });

    /* ---- Boot ---- */
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(screen); else window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", function () { setTimeout(fit, 250); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("load", fit);
    label(0);
    if (motionOff()) {
      logo.classList.add("on"); introDone = true;
      build(0, false);
    } else {
      pauseBtn.hidden = false;
      var app0 = appBox.querySelector(".app");
      if (app0) app0.classList.add("pre");
      setLive(false);
      intro(function () { introDone = true; if (!picked) build(0, true); });
    }
  })();

  /* =====================================================================
     2. Sections arrive (touch phones): the page snaps a section at a time there, so each
        section's pieces come in once, as it lands. Desktop keeps the site's own fade-ins.
     ===================================================================== */
  var root = document.documentElement;
  var touchPhone = window.matchMedia && window.matchMedia("(max-width: 879px) and (hover: none) and (pointer: coarse)").matches;
  var sections = document.querySelectorAll("main > section");
  if (touchPhone && !motionOff() && "IntersectionObserver" in window) {
    root.classList.add("js-arrive");
    var arriveIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("arrived"); arriveIo.unobserve(e.target); } });
    }, { rootMargin: "-30% 0px -30% 0px" });
    Array.prototype.forEach.call(sections, function (sec, i) { if (i === 0) sec.classList.add("arrived"); else arriveIo.observe(sec); });
    document.addEventListener("tss:calm", function (e) {
      if (e.detail) Array.prototype.forEach.call(sections, function (sec) { sec.classList.add("arrived"); });
    });
  }

  /* =====================================================================
     3. The wall of sample apps drifts only while it is on screen
     ===================================================================== */
  var wall = document.querySelector("[data-wall]");
  if (wall && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { wall.classList.toggle("run", e.isIntersecting && !motionOff()); });
    }, { threshold: 0.05 }).observe(wall);
    document.addEventListener("tss:calm", function (e) { if (e.detail) wall.classList.remove("run"); });
  }

  /* =====================================================================
     4. How a build goes. One story, three ways to read it:
        "scroll": wide screens. The section pins and the page's own scrolling moves the build along.
        "scrub":  phones and narrow screens. It plays once when it arrives, and a slider drags it
                  from the first call to the live system.
        "":       reduced motion. Every paper shows finished.
     ===================================================================== */
  var how = document.querySelector(".how"), track = how && how.querySelector("[data-how]");
  if (!how || !track) return;
  var steps = how.querySelectorAll(".how-steps li");
  var papers = how.querySelectorAll("[data-paper]");
  var weekEl = how.querySelector("[data-week]"), weekBar = how.querySelector("[data-weekbar]"), needEl = how.querySelector("[data-need]");
  var scrub = how.querySelector("[data-scrub]"), range = scrub && scrub.querySelector("input");
  var CUTS = [0, 0.26, 0.54, 0.84, 1];
  var mode = null, ticking = false, autoRaf = 0, played = false;

  function wanted() {
    if (motionOff()) return "";
    return window.innerWidth >= 880 && window.innerHeight >= 560 ? "scroll" : (range ? "scrub" : "");
  }
  function setAll(on) {
    Array.prototype.forEach.call(how.querySelectorAll("[data-at]"), function (el) { el.classList.toggle("on", on); });
  }
  function render(p) {
    var phase = p < CUTS[1] ? 1 : p < CUTS[2] ? 2 : p < CUTS[3] ? 3 : 4;
    var sub = clamp((p - CUTS[phase - 1]) / (CUTS[phase] - CUTS[phase - 1]), 0, 1);
    if (how.getAttribute("data-phase") !== String(phase)) how.setAttribute("data-phase", phase);
    Array.prototype.forEach.call(steps, function (li) {
      var n = +li.getAttribute("data-step");
      li.classList.toggle("now", n === phase);
      li.classList.toggle("done", n < phase);
    });
    Array.prototype.forEach.call(papers, function (pp) {
      var n = +pp.getAttribute("data-paper");
      Array.prototype.forEach.call(pp.querySelectorAll("[data-at]"), function (el) {
        var on = n < phase || (n === phase && sub >= parseFloat(el.getAttribute("data-at")));
        el.classList.toggle("on", on);
      });
    });
    var wk = phase < 3 ? 1 : phase > 3 ? 8 : clamp(1 + Math.floor(sub * 8), 1, 8);
    if (weekEl) weekEl.textContent = wk;
    if (weekBar) weekBar.style.width = (wk / 8 * 100) + "%";
    if (needEl) needEl.textContent = wk >= 3 && wk <= 5 ? "The fee table" : "Nothing";
    if (range) range.style.setProperty("--p", (p * 100).toFixed(1) + "%");
  }
  function paint() {
    ticking = false;
    if (mode !== "scroll") return;
    var r = track.getBoundingClientRect();
    var total = track.offsetHeight - (window.innerHeight - 67);
    render(clamp((67 - r.top) / Math.max(1, total), 0, 1));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }

  // The slider: plays through once on arrival, then it is the visitor's to drag
  function stopAuto() { if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; } }
  function setP(p) { if (range) range.value = Math.round(p * 1000); render(p); }
  function play(from, to, ms) {
    stopAuto();
    var t0 = performance.now();
    (function step(now) {
      var q = clamp((now - t0) / ms, 0, 1);
      setP(from + (to - from) * q);
      autoRaf = q < 1 && mode === "scrub" ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  if (range) {
    range.addEventListener("input", function () { stopAuto(); render(range.value / 1000); });
    ["pointerdown", "keydown"].forEach(function (ev) { range.addEventListener(ev, stopAuto); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && mode === "scrub" && !played) { played = true; setTimeout(function () { if (mode === "scrub") play(0, 1, 9000); }, 500); }
        });
      }, { threshold: 0.6 }).observe(how.querySelector(".how-desk") || how);
    }
  }

  function setup() {
    var want = wanted();
    if (want === mode) { if (mode === "scroll") paint(); return; }
    stopAuto();
    if (mode === "scroll") window.removeEventListener("scroll", onScroll);
    mode = want;
    how.classList.toggle("how-live", mode !== "");
    how.classList.toggle("how-scrub", mode === "scrub");
    if (scrub) scrub.hidden = mode !== "scrub";
    if (mode === "scroll") { window.addEventListener("scroll", onScroll, { passive: true }); paint(); }
    else if (mode === "scrub") { setP(played ? 1 : 0); }
    else {
      how.removeAttribute("data-phase");
      setAll(true);
      if (weekEl) weekEl.textContent = "8";
      if (weekBar) weekBar.style.width = "100%";
      if (needEl) needEl.textContent = "Nothing";
      Array.prototype.forEach.call(steps, function (li) { li.classList.remove("now", "done"); });
    }
  }
  // A step in the list takes you to its paper
  Array.prototype.forEach.call(steps, function (li) {
    li.addEventListener("click", function () {
      var n = +li.getAttribute("data-step");
      if (mode === "scroll") {
        var total = track.offsetHeight - (window.innerHeight - 67);
        var top = track.getBoundingClientRect().top + window.scrollY - 67;
        window.scrollTo({ top: top + total * (CUTS[n - 1] + 0.02), behavior: "smooth" });
      } else if (mode === "scrub") {
        played = true;
        play(CUTS[n - 1], n === 3 ? 1 : CUTS[n] - 0.005, n === 3 ? 4200 : 2200);
      }
    });
  });
  window.addEventListener("resize", setup);
  document.addEventListener("tss:calm", setup);
  setup();
})();
