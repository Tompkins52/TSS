/* The home page: a system that builds itself in the opening, and How a build goes as a scroll story.
   No dependencies. With reduced motion (the phone's setting or the header's switch) everything shows
   finished and nothing moves on its own. */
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
            '<div class="a-tbl"><div class="a-tr h"><span>No.</span><span class="w-cell">Type</span><span>Address</span><span>Status</span></div>' +
              '<div class="a-tr" data-b><b>2026-0139</b><span class="w-cell">Fence</span><span>118 Birch Ct<small>M. Alvarez</small></span><span class="pill ok">Approved</span></div>' +
              '<div class="a-tr" data-b><b>2026-0140</b><span class="w-cell">Deck</span><span>42 Lakeview Dr<small>T. Brennan, $135</small></span><span class="pill">Received</span></div>' +
              '<div class="a-tr" data-b><b>2026-0141</b><span class="w-cell">Sign</span><span>300 Main St<small>Site plan missing</small></span><span class="pill warn">Needs info</span></div>' +
              '<div class="a-tr w-only" data-b><b>2026-0142</b><span class="w-cell">Garage sale</span><span>7 Pine St<small>D. Kowalski</small></span><span class="pill ok">Approved</span></div>' +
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
            "</div></div></div>" }
    ];

    /* ---- Size: the apps are drawn at a fixed size and scaled to the window ---- */
    var size = "";
    function fit() {
      var w = screen.clientWidth;
      if (!w) return;
      var next = w < 470 ? "narrow" : "wide";
      if (next !== size) {
        size = next; stage.setAttribute("data-size", size);
        if (building) finishNow();
      }
      canvas.style.setProperty("--k", (w / (size === "narrow" ? 340 : 560)).toFixed(4));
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
    function setLive(live) { stateEl.classList.toggle("building", !live); stateEl.querySelector("b").textContent = live ? "Live" : "Building"; }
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
      var cw = size === "narrow" ? 340 : 560, ch = size === "narrow" ? 230 : 350;
      var cr = canvas.getBoundingClientRect(), k = cr.width / cw;
      bp.setAttribute("viewBox", "0 0 " + cw + " " + ch);
      bp.classList.remove("draw", "fade");
      while (bp.firstChild) bp.removeChild(bp.firstChild);
      var parts = [app].concat(Array.prototype.slice.call(app.querySelectorAll("[data-b]")));
      parts.forEach(function (el, i) {
        if (!el.getClientRects().length) return;
        var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        var x = (r.left - cr.left) / k, y = (r.top - cr.top) / k, w = r.width / k, h = r.height / k;
        if (w < 2 || h < 2) return;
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

    /* ---- One scene: blueprint, parts, numbers, live ---- */
    function build(i, animate) {
      clearAll();
      current = i; label(i);
      appBox.innerHTML = SCENES[i].html;
      var app = appBox.querySelector(".app");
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
     2. How a build goes: the papers fill in as the page scrolls (wide screens, motion on)
     ===================================================================== */
  var how = document.querySelector(".how"), track = how && how.querySelector("[data-how]");
  if (!how || !track) return;
  var steps = how.querySelectorAll(".how-steps li");
  var papers = how.querySelectorAll("[data-paper]");
  var weekEl = how.querySelector("[data-week]"), weekBar = how.querySelector("[data-weekbar]"), needEl = how.querySelector("[data-need]");
  var CUTS = [0, 0.26, 0.54, 0.84, 1];
  var live = false, ticking = false;

  function wanted() { return window.innerWidth >= 880 && window.innerHeight >= 560 && !motionOff(); }
  function setAll(on) {
    Array.prototype.forEach.call(how.querySelectorAll("[data-at]"), function (el) { el.classList.toggle("on", on); });
  }
  function paint() {
    ticking = false;
    if (!live) return;
    var r = track.getBoundingClientRect();
    var total = track.offsetHeight - (window.innerHeight - 67);
    var p = clamp((67 - r.top) / Math.max(1, total), 0, 1);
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
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  function setup() {
    var want = wanted();
    if (want === live) { if (live) paint(); return; }
    live = want;
    how.classList.toggle("how-live", live);
    if (live) { window.addEventListener("scroll", onScroll, { passive: true }); paint(); }
    else {
      window.removeEventListener("scroll", onScroll);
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
      if (!live) return;
      var n = +li.getAttribute("data-step");
      var total = track.offsetHeight - (window.innerHeight - 67);
      var top = track.getBoundingClientRect().top + window.scrollY - 67;
      window.scrollTo({ top: top + total * (CUTS[n - 1] + 0.02), behavior: "smooth" });
    });
  });
  window.addEventListener("resize", setup);
  document.addEventListener("tss:calm", setup);
  setup();
})();
