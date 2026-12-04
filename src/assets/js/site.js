/* Tompkins Software Systems site script. No dependencies, no tracking. */
(function () {
  "use strict";

  /* Motion can be turned down from the header (the "Reduce motion" switch); it is kept in this
     browser and set on <html data-calm> before the page paints (see head.html). */
  var calmOn = function () { return document.documentElement.hasAttribute("data-calm"); };
  var motionOff = function () { return calmOn() || !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); };
  var TO = "admin@tompkinssoftwaresystems.com";

  /* ---- Configuration -------------------------------------------------------
     Set these when the mailing list and contact form providers are chosen.
     Leave them empty and the forms explain that the channel is not open yet.
     Both expect a plain HTML form POST (Buttondown, Mailchimp, Formspree and
     similar services all accept one). */
  var NEWSLETTER_ENDPOINT = "";
  var CONTACT_ENDPOINT = "";

  /* ---- Mobile navigation --------------------------------------------------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.querySelector(".label").textContent = open ? "Close" : "Menu";
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.querySelector(".label").textContent = "Menu";
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.querySelector(".label").textContent = "Menu";
        toggle.focus();
      }
    });
  }

  /* ---- Forms --------------------------------------------------------------- */
  function wireForm(form, endpoint, pendingMessage, okMessage) {
    if (!form) return;
    var status = form.querySelector(".form-status");
    var button = form.querySelector("button[type=submit]");

    function say(text) {
      if (!status) return;
      status.textContent = text;
      status.hidden = false;
    }

    if (!endpoint && form.hasAttribute("data-compose")) {
      // No server yet: write the email for the visitor and open their email app with it,
      // and show the same text with a copy button in case no email app opens.
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var hp = form.querySelector(".hp input");
        if (hp && hp.value) return;
        if (form.checkValidity && !form.checkValidity()) { if (form.reportValidity) form.reportValidity(); return; }
        var mail = composeMail(form);
        showCompose(form, mail);
        var body = mail.body.length > 1800 ? mail.body.slice(0, 1800) + "\n\n(The rest did not fit. It is on the page to copy.)" : mail.body;
        window.location.href = "mailto:" + TO + "?subject=" + encodeURIComponent(mail.subject) + "&body=" + encodeURIComponent(body);
      });
      return;
    }
    if (!endpoint) {
      // Channel not open yet: keep the form visible so the page reads correctly,
      // but do not pretend to send anything.
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        say(pendingMessage);
      });
      return;
    }

    form.setAttribute("action", endpoint);
    form.setAttribute("method", "post");
    form.addEventListener("submit", function (e) {
      // Honeypot: real people never fill this field.
      var hp = form.querySelector(".hp input");
      if (hp && hp.value) { e.preventDefault(); return; }
      if (!window.fetch) return; // plain POST fallback
      e.preventDefault();
      if (button) button.disabled = true;
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (r.ok) { form.reset(); say(okMessage); }
          else { say("Something went wrong on our side. Please try again in a few minutes."); }
        })
        .catch(function () { say("Could not reach the server. Please check your connection and try again."); })
        .then(function () { if (button) button.disabled = false; });
    });
  }

  // The email a form turns into: one "Question: answer" line per field, in the order asked.
  function labelFor(el) {
    var lab = el.id && el.form.querySelector('label[for="' + el.id + '"]');
    var t = lab ? lab.textContent : (el.getAttribute("aria-label") || el.name);
    return t.replace(/\(optional\)|Optional/gi, "").replace(/^\s*\d+\s*/, "").replace(/\s+/g, " ").trim();
  }
  function composeMail(form) {
    var lines = [], seen = {}, who = "";
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.closest(".hp") || el.type === "submit" || el.type === "button" || seen[el.name]) return;
      var label, value;
      if (el.type === "radio" || el.type === "checkbox") {
        seen[el.name] = true;
        var group = form.querySelectorAll('input[name="' + el.name + '"]:checked');
        var fs = el.closest("fieldset"), lg = fs && fs.querySelector("legend");
        label = lg ? lg.textContent.replace(/^\s*\d+\s*/, "").replace(/\s+/g, " ").trim() : el.name;
        value = Array.prototype.map.call(group, function (g) { return g.value; }).join(", ");
      } else {
        label = labelFor(el); value = (el.value || "").trim();
      }
      if (!value) return;
      if (el.name === "organization" && value) who = value;
      if (el.name === "name" && value && !who) who = value;
      lines.push(label + ": " + (value.indexOf("\n") >= 0 ? "\n" + value : value));
    });
    var subject = (form.getAttribute("data-subject") || "A message from the TSS site") + (who ? ", " + who : "");
    return { subject: subject, body: lines.join("\n\n") + "\n\n(Sent from " + location.hostname + location.pathname + ")" };
  }
  function showCompose(form, mail) {
    var box = form.parentNode.querySelector(".compose");
    if (!box) { box = document.createElement("div"); box.className = "compose"; form.parentNode.insertBefore(box, form.nextSibling); }
    box.innerHTML = "";
    var p = document.createElement("p");
    p.innerHTML = "<strong>Your email app should open with this filled in. Press Send there.</strong> If nothing opened, copy it and send it to <a href=\"mailto:" + TO + "\">" + TO + "</a>.";
    var ta = document.createElement("textarea"); ta.readOnly = true; ta.value = "Subject: " + mail.subject + "\n\n" + mail.body; ta.setAttribute("aria-label", "Your message, ready to copy");
    var row = document.createElement("div"); row.className = "actions";
    var copy = document.createElement("button"); copy.type = "button"; copy.className = "btn btn-primary btn-small"; copy.textContent = "Copy it";
    copy.addEventListener("click", function () {
      var done = function () { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy it"; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand("copy"); done(); });
      else { ta.select(); document.execCommand("copy"); done(); }
    });
    var again = document.createElement("a"); again.className = "btn btn-outline btn-small"; again.textContent = "Open my email app again";
    again.href = "mailto:" + TO + "?subject=" + encodeURIComponent(mail.subject) + "&body=" + encodeURIComponent(mail.body.slice(0, 1800));
    row.appendChild(copy); row.appendChild(again);
    box.appendChild(p); box.appendChild(ta); box.appendChild(row);
    box.setAttribute("tabindex", "-1"); box.focus({ preventScroll: true });
    box.scrollIntoView({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" });
  }

  // A page can carry more than one newsletter form (a family page, and a planned app's card).
  Array.prototype.forEach.call(document.querySelectorAll("form[data-form=newsletter]"), function (f) {
    wireForm(
      f,
      NEWSLETTER_ENDPOINT,
      "The mailing list is not open yet. The first issue goes out after the company launch; check back here.",
      "Thanks. Check your inbox for a confirmation email."
    );
  });
  wireForm(document.querySelector("form[data-form=start]"), CONTACT_ENDPOINT, "", "Thanks. We read every request and usually reply within three business days.");
  wireForm(
    document.querySelector("form[data-form=contact]"),
    CONTACT_ENDPOINT,
    "This form is not connected yet. Please email your message to admin@tompkinssoftwaresystems.com; what you typed is still here to copy.",
    "Thanks. We read every message and usually reply within three business days."
  );

  /* ---- Contact form prefilled from the sample apps on the home page -------- */
  var contactForm = document.querySelector("form[data-form=contact]");
  if (contactForm && window.URLSearchParams) {
    var params = new URLSearchParams(window.location.search);
    var draft = params.get("draft"), topic = params.get("topic");
    var msg = contactForm.querySelector("textarea[name=message]");
    var sel = contactForm.querySelector("select[name=topic]");
    if (draft && msg && !msg.value) msg.value = draft;
    if (topic && sel) {
      var want = topic === "idea" ? "An idea I want built" : "Custom build";
      Array.prototype.forEach.call(sel.options, function (o) { if (o.text.indexOf(want) === 0) sel.value = o.value || o.text; });
    }
    if (draft && msg) msg.style.minHeight = "16rem";
  }

  /* ---- Start a build: filled in from a sample app on the Try page (?for=works&draft=...) ---- */
  var startForm = document.querySelector("form[data-form=start]");
  if (startForm && window.URLSearchParams) {
    var sp = new URLSearchParams(window.location.search);
    var forId = sp.get("for") || (sp.get("topic") === "idea" ? "idea" : ""), sDraft = sp.get("draft");
    if (forId) { var r = startForm.querySelector('input[name="for"][data-id="' + forId + '"]'); if (r) r.checked = true; }
    var need = startForm.querySelector("textarea[name=need]");
    if (sDraft && need && !need.value) need.value = sDraft;
  }
  // The name typed into the home page's sample ("Put your name on it") waits in this tab for the form
  if (startForm) {
    try {
      var orgField = startForm.querySelector("input[name=organization]"), orgName = sessionStorage.getItem("tss-org");
      if (orgField && orgName && !orgField.value) orgField.value = orgName;
    } catch (e) {}
  }

  /* ---- Motion: things fade in as they arrive and out as they leave; the map drifts; a reading line ---- */
  // On touch phones the fade-ins and the parallax stay off (site.css shows everything at once), so
  // nothing moves inside the page while a swipe moves the page; the reading line stays.
  var onScrollHooks = [];
  var reduceMotion = motionOff();
  var touchPhone = window.matchMedia && window.matchMedia("(max-width: 879px) and (hover: none) and (pointer: coarse)").matches;
  if (!reduceMotion && !touchPhone) {
    var REVEAL = ".card, .feat-grid > li, .values > li, .sectors > li, .screens-grid figure, .checklist > li, .sidebar-note, .facts dl > div, .section-head, .demo-copy, .demo .panel, .phero-shots, .phero-phones, .grp, .how-list > li, .prose > h2, .callout, .spec, .fam-rules > li, .fam-where dl > div";
    var items = document.querySelectorAll(REVEAL), counts = [];
    Array.prototype.forEach.call(items, function (el) {
      if (el.closest("#try")) return;
      el.classList.add("rv");
      var parent = el.parentNode, entry = null;
      for (var i = 0; i < counts.length; i++) if (counts[i].p === parent) entry = counts[i];
      if (!entry) { entry = { p: parent, n: 0 }; counts.push(entry); }
      el.style.setProperty("--i", entry.n % 6); entry.n++;
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.classList.toggle("in", en.isIntersecting); });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { io.observe(el); });
    } else { Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { el.classList.add("in"); }); }

    var bands = document.querySelectorAll(".band-dark");
    var parallax = function () {
      if (calmOn()) return;
      Array.prototype.forEach.call(bands, function (b) { var r = b.getBoundingClientRect(); if (r.bottom > 0 && r.top < window.innerHeight) b.style.setProperty("--py", Math.round((r.top - window.innerHeight / 2) * -0.12) + "px"); });
    };
    onScrollHooks.push(parallax);
  }
  if (!reduceMotion) {
    var header = document.querySelector(".site-header"), line = null;
    if (header) { line = document.createElement("div"); line.className = "read-line"; header.appendChild(line); }
    if (line) onScrollHooks.push(function () {
      var y = window.scrollY || window.pageYOffset, h = document.documentElement.scrollHeight - window.innerHeight;
      line.style.width = (h > 0 ? Math.min(100, y / h * 100) : 0) + "%";
    });
  }
  if (onScrollHooks.length) {
    var ticking = false;
    var onScroll = function () { ticking = false; onScrollHooks.forEach(function (f) { f(); }); };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* ---- Product cards and section labels draw in once, the first time they are seen ---- */
  // Used by the home page and the products page. With reduced motion the CSS shows them at once.
  var seenEls = document.querySelectorAll("[data-seen], .prod, .probono, .gift, .fam-card");
  if (seenEls.length) {
    if ("IntersectionObserver" in window) {
      var seenIo = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("seen"); seenIo.unobserve(en.target); } }); }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
      Array.prototype.forEach.call(seenEls, function (e) { seenIo.observe(e); });
    } else { Array.prototype.forEach.call(seenEls, function (e) { e.classList.add("seen"); }); }
  }

  /* ---- Headlines marked data-words arrive a word at a time (the home page, the sample apps) ---- */
  if (!motionOff()) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-words]"), function (el) {
      var n = 0;
      function split(text, into) {
        text.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement("span"); w.className = "w"; w.style.setProperty("--i", n++); w.textContent = part; into.appendChild(w);
        });
      }
      Array.prototype.slice.call(el.childNodes).forEach(function (node) {
        if (node.nodeType === 3) { var frag = document.createDocumentFragment(); split(node.textContent, frag); el.replaceChild(frag, node); }
        else if (node.nodeType === 1 && node.tagName !== "BR") { var inner = node.textContent; node.textContent = ""; split(inner, node); }
      });
      el.classList.add("words");
    });
  }

  /* ---- Swipe rows: on phones, card groups scroll sideways, with dots below ---- */
  Array.prototype.forEach.call(document.querySelectorAll(".swipe"), function (row) {
    var items = Array.prototype.filter.call(row.children, function (c) { return c.nodeType === 1; });
    if (items.length < 2) return;
    var smooth = !motionOff();
    var dots = document.createElement("div");
    dots.className = "swipe-dots";
    var pad = function () { return parseFloat(getComputedStyle(row).paddingLeft) || 0; };
    items.forEach(function (item, i) {
      var b = document.createElement("button");
      var t = item.querySelector(".fam-name, h3, strong, b, figcaption");
      b.type = "button";
      b.setAttribute("aria-label", (t ? t.textContent.trim() : "Item " + (i + 1)) + ", " + (i + 1) + " of " + items.length);
      b.addEventListener("click", function () { row.scrollTo({ left: item.offsetLeft - pad(), behavior: smooth ? "smooth" : "auto" }); });
      dots.appendChild(b);
    });
    row.parentNode.insertBefore(dots, row.nextSibling);
    var mark = function () {
      var x = row.scrollLeft, best = 0, bestD = Infinity;
      if (x >= row.scrollWidth - row.clientWidth - 4) best = items.length - 1;
      else items.forEach(function (item, i) { var d = Math.abs(item.offsetLeft - pad() - x); if (d < bestD) { bestD = d; best = i; } });
      Array.prototype.forEach.call(dots.children, function (b, i) { b.setAttribute("aria-current", i === best ? "true" : "false"); });
    };
    var queued = false;
    row.addEventListener("scroll", function () {
      if (queued) return; queued = true;
      requestAnimationFrame(function () { queued = false; mark(); });
    }, { passive: true });
    mark();
  });

  /* ---- Footer: on phones each column heading folds its links away until it is tapped ---- */
  var foot = document.querySelector(".site-footer:not(.site-footer-min)");
  var phoneFoot = window.matchMedia && window.matchMedia("(max-width: 639px)");
  if (foot && phoneFoot) {
    var groups = [];
    Array.prototype.forEach.call(foot.querySelectorAll(".footer-col h3"), function (h, i) {
      var list = h.nextElementSibling;
      if (!list || list.tagName !== "UL") return;
      if (!list.id) list.id = "footer-links-" + (i + 1);
      groups.push({ h: h, list: list, inner: h.innerHTML, text: h.textContent.trim() });
    });
    var fold = function (phone) {
      groups.forEach(function (g) {
        var has = g.h.querySelector("button");
        if (phone && !has) {
          g.h.textContent = "";
          var b = document.createElement("button"), label = document.createElement("span");
          b.type = "button"; b.className = "f-toggle"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", g.list.id);
          label.textContent = g.text; b.appendChild(label);
          b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
          b.addEventListener("click", function () { var open = b.getAttribute("aria-expanded") === "true"; b.setAttribute("aria-expanded", open ? "false" : "true"); g.list.hidden = open; });
          g.h.appendChild(b); g.list.hidden = true;
        } else if (!phone && has) {
          g.h.innerHTML = g.inner; g.list.hidden = false;
        }
      });
      foot.classList.toggle("folded", !!phone);
    };
    fold(phoneFoot.matches);
    var onFold = function (e) { fold(e.matches); };
    if (phoneFoot.addEventListener) phoneFoot.addEventListener("change", onFold); else if (phoneFoot.addListener) phoneFoot.addListener(onFold);
  }

  /* ---- The motion switch in the header ---- */
  var calmBtns = document.querySelectorAll("[data-calm-toggle]");
  var paintCalm = function () { Array.prototype.forEach.call(calmBtns, function (b) { b.setAttribute("aria-pressed", calmOn() ? "true" : "false"); }); };
  paintCalm();
  Array.prototype.forEach.call(calmBtns, function (b) {
    b.addEventListener("click", function () {
      var on = !calmOn();
      if (on) document.documentElement.setAttribute("data-calm", ""); else document.documentElement.removeAttribute("data-calm");
      try { localStorage.setItem("tss-calm", on ? "1" : "0"); } catch (e) {}
      paintCalm();
      if (on) {
        Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { el.classList.add("in"); });
        Array.prototype.forEach.call(document.querySelectorAll(".band-dark"), function (el) { el.style.removeProperty("--py"); });
      }
      document.dispatchEvent(new CustomEvent("tss:calm", { detail: on }));
    });
  });
  window.TSS = { motionOff: motionOff };

  /* ---- Footer year ----------------------------------------------------------- */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
