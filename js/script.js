/* =================================================================
   RISE DEVELOPERS — interactions
   ================================================================= */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- overlay helpers: counted scroll-lock + focus trap ---------- */
  var lockCount = 0;
  function lockScroll() { lockCount++; document.body.style.overflow = "hidden"; }
  function unlockScroll() { lockCount = Math.max(0, lockCount - 1); if (lockCount === 0) document.body.style.overflow = ""; }
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function trapFocus(container, e) {
    if (e.key !== "Tab" || !container) return;
    var f = $$(FOCUSABLE, container).filter(function (el) { return el.offsetWidth || el.offsetHeight || el === document.activeElement; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- year ---------- */
  var yEl = $("#year"); if (yEl) yEl.textContent = new Date().getFullYear();

  /* ---------- nav scrolled state + scroll progress ---------- */
  var nav = $("#nav");
  var progress = $("#progressBar");
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle("scrolled", y > 40);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var burger = $("#burger");
  var mmenu = $("#mobileMenu");
  var menuPrevFocus = null;
  function setMenu(open, restoreFocus) {
    document.body.classList.toggle("menu-open", open);
    if (burger) burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (mmenu) mmenu.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      menuPrevFocus = document.activeElement;
      lockScroll();
      var firstLink = mmenu && $("a", mmenu);
      if (firstLink) firstLink.focus();
    } else {
      unlockScroll();
      if (restoreFocus !== false && menuPrevFocus && menuPrevFocus.focus) menuPrevFocus.focus();
      menuPrevFocus = null;
    }
  }
  if (burger) burger.addEventListener("click", function () {
    setMenu(!document.body.classList.contains("menu-open"));
  });
  /* close on link tap without yanking focus back to the burger (let the anchor land) */
  if (mmenu) $$("a", mmenu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false, false); }); });
  document.addEventListener("keydown", function (e) {
    if (!document.body.classList.contains("menu-open")) return;
    if (e.key === "Escape") { setMenu(false); return; }
    trapFocus(mmenu, e);
  });

  /* ---------- reveal on scroll (robust: also handles instant #hash jumps) ---------- */
  var revs = $$("[data-rv]");
  var statNums = $$(".stat__num");
  function fireCounters(scope) {
    $$(".stat__num", scope).forEach(function (n) {
      if (n.getAttribute("data-done")) return;
      n.setAttribute("data-done", "1");
      animateCount(n);
    });
  }
  if (reduceMotion) {
    revs.forEach(function (el) { el.classList.add("in"); });
    statNums.forEach(function (n) { n.setAttribute("data-done", "1"); n.textContent = n.getAttribute("data-count") + (n.getAttribute("data-suffix") || ""); });
  } else {
    var revTick = false;
    function revealVisible() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      revs.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.9 && r.bottom > -10) {
          el.classList.add("in");
          if (el.querySelector && el.querySelector(".stat__num")) fireCounters(el);
        }
      });
    }
    function onRev() { if (revTick) return; revTick = true; requestAnimationFrame(function () { revealVisible(); revTick = false; }); }
    window.addEventListener("scroll", onRev, { passive: true });
    window.addEventListener("resize", onRev);
    window.addEventListener("load", function () { setTimeout(revealVisible, 40); });
    window.addEventListener("hashchange", function () { setTimeout(revealVisible, 80); });
    revealVisible();
  }

  /* ---------- hero title rise (trigger after paint) ---------- */
  var heroTitle = $(".hero__title");
  if (heroTitle) {
    if (reduceMotion) { heroTitle.classList.add("in"); }
    else { requestAnimationFrame(function () { setTimeout(function () { heroTitle.classList.add("in"); }, 220); }); }
  }

  /* ---------- active nav link ---------- */
  var sections = ["studio", "services", "work", "process", "why"];
  var linkMap = {};
  $$(".nav__links a").forEach(function (a) {
    var id = a.getAttribute("href").replace("#", "");
    linkMap[id] = a;
  });
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          sections.forEach(function (id) { if (linkMap[id]) linkMap[id].classList.remove("active"); });
          var cur = linkMap[en.target.id];
          if (cur) cur.classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (id) { var el = document.getElementById(id); if (el) so.observe(el); });
  }

  /* ---------- service hover images ---------- */
  $$(".svc").forEach(function (svc) {
    var img = svc.getAttribute("data-img");
    var media = $(".svc__media", svc);
    if (img && media) media.style.backgroundImage = "url('" + img + "')";
  });

  /* ---------- stat counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var dur = 1400, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    }
    requestAnimationFrame(step);
  }

  /* ================= BOOKING FORM ================= */
  var form = $("#bookingForm");
  if (form) {
    /* segmented buttons */
    $$(".seg__opt", form).forEach(function (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () {
        var group = btn.getAttribute("data-group");
        $$('.seg__opt[data-group="' + group + '"]', form).forEach(function (b) {
          b.setAttribute("aria-pressed", "false");
        });
        btn.setAttribute("aria-pressed", "true");
        var hidden = $("#f-" + group);
        if (hidden) hidden.value = btn.getAttribute("data-value");
        var fs = btn.closest(".field");
        if (fs) fs.classList.remove("invalid");
        updateBrief();
      });
    });

    /* live brief */
    var briefList = $("#briefList");
    var briefFill = $("#briefFill");
    var briefPct = $("#briefPct");
    var trackFields = ["service", "propertyType", "location", "budget", "timeline"];
    function valueFor(name) {
      var hidden = $("#f-" + name);
      if (hidden && hidden.value) return hidden.value;
      var el = form.elements[name];
      return el && el.value ? el.value : "";
    }
    function updateBrief() {
      var filled = 0;
      trackFields.forEach(function (name) {
        var v = valueFor(name);
        var dd = $('[data-slot="' + name + '"]', briefList);
        if (dd) {
          dd.textContent = v || "—";
          dd.setAttribute("data-filled", v ? "1" : "0");
        }
        if (v) filled++;
      });
      var pct = Math.round((filled / trackFields.length) * 100);
      if (briefFill) briefFill.style.width = pct + "%";
      if (briefPct) briefPct.textContent = pct;
    }
    ["f-location", "f-propertyType"].forEach(function (id) {
      var el = $("#" + id); if (el) el.addEventListener("input", updateBrief);
    });
    var typeSel = $("#f-propertyType"); if (typeSel) typeSel.addEventListener("change", updateBrief);

    /* reference number (stable per visit) */
    function makeRef() {
      var n = Math.floor(1000 + Math.random() * 9000);
      return "RISE-" + new Date().getFullYear() + "-" + n;
    }
    var sessionRef = makeRef();
    var briefRef = $("#briefRef"); if (briefRef) briefRef.textContent = sessionRef;

    /* validation */
    function setErr(field, msg) {
      field.classList.add("invalid");
      var e = $("[data-err]", field);
      if (e) e.textContent = msg;
      var ctrl = $("input, select, textarea", field);
      if (ctrl) ctrl.setAttribute("aria-invalid", "true");
    }
    function clearErr(field) {
      field.classList.remove("invalid");
      var e = $("[data-err]", field);
      if (e) e.textContent = "";
      var ctrl = $("input, select, textarea", field);
      if (ctrl) ctrl.removeAttribute("aria-invalid");
    }
    $$("input, textarea, select", form).forEach(function (inp) {
      inp.addEventListener("input", function () {
        var f = inp.closest(".field"); if (f) clearErr(f);
      });
    });

    function validate() {
      var ok = true;
      var name = $("#f-name"), phone = $("#f-phone"), email = $("#f-email"), service = $("#f-service");
      if (!name.value.trim()) { setErr(name.closest(".field"), "Please enter your name."); ok = false; }
      var digits = phone.value.replace(/[^\d]/g, "");
      if (digits.length < 7) { setErr(phone.closest(".field"), "Enter a valid phone number."); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { setErr(email.closest(".field"), "Enter a valid email."); ok = false; }
      if (!service.value) {
        var sfield = service.closest(".field");
        setErr(sfield, "Pick at least one service.");
        ok = false;
      }
      return ok;
    }

    /* success overlay */
    var success = $("#success");
    var successClose = $("#successClose");
    var successPrevFocus = null;
    function openSuccess() {
      successPrevFocus = document.activeElement;
      if (success) { success.classList.add("show"); success.setAttribute("aria-hidden", "false"); }
      lockScroll();
      if (successClose) successClose.focus();
    }
    function closeSuccess() {
      if (success) { success.classList.remove("show"); success.setAttribute("aria-hidden", "true"); }
      unlockScroll();
      if (successPrevFocus && successPrevFocus.focus) successPrevFocus.focus();
      successPrevFocus = null;
    }
    if (successClose) successClose.addEventListener("click", closeSuccess);
    if (success) success.addEventListener("click", function (e) { if (e.target === success) closeSuccess(); });
    document.addEventListener("keydown", function (e) {
      if (!success || !success.classList.contains("show")) return;
      if (e.key === "Escape") { closeSuccess(); return; }
      trapFocus($(".success__card", success), e);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) {
        var firstBad = $(".field.invalid");
        if (firstBad) {
          var focusEl = $("input:not([type=hidden]), select, textarea, .seg__opt", firstBad);
          if (focusEl) focusEl.focus();
          else firstBad.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }
        return;
      }
      var nm = ($("#f-name").value.trim().split(" ")[0]) || "there";
      var sName = $("#successName"); if (sName) sName.textContent = nm;
      var sRef = $("#successRef"); if (sRef) sRef.textContent = sessionRef;
      openSuccess();
      form.reset();
      $$(".seg__opt", form).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      $$('input[type="hidden"]', form).forEach(function (h) { h.value = ""; });
      sessionRef = makeRef();
      if (briefRef) briefRef.textContent = "RISE-" + new Date().getFullYear() + "-····";
      updateBrief();
    });

    updateBrief();
  }

  /* ================= LIGHTBOX ================= */
  var cards = $$(".gcard");
  var lb = $("#lightbox");
  if (lb && cards.length) {
    var lbImg = $("#lbImg"), lbCapTxt = $("#lbCap span"), lbCapMeta = $("#lbCap i");
    var idx = 0;
    var data = cards.map(function (c) {
      return {
        src: c.getAttribute("data-full"),
        cap: c.getAttribute("data-cap"),
        meta: c.getAttribute("data-meta"),
        alt: (c.querySelector("img") || {}).alt || ""
      };
    });
    function show(i) {
      idx = (i + data.length) % data.length;
      var d = data[idx];
      lbImg.src = d.src; lbImg.alt = d.alt;
      if (lbCapTxt) lbCapTxt.textContent = d.cap;
      if (lbCapMeta) lbCapMeta.textContent = d.meta;
    }
    var lbPrevFocus = null;
    function open(i) {
      lbPrevFocus = document.activeElement;
      show(i); lb.classList.add("show"); lb.setAttribute("aria-hidden", "false"); lockScroll();
      var c = $("#lbClose"); if (c) c.focus();
    }
    function close() {
      lb.classList.remove("show"); lb.setAttribute("aria-hidden", "true"); unlockScroll();
      if (lbPrevFocus && lbPrevFocus.focus) lbPrevFocus.focus();
      lbPrevFocus = null;
    }
    cards.forEach(function (c, i) {
      c.setAttribute("role", "button");
      c.setAttribute("tabindex", "0");
      c.setAttribute("aria-label", "View project: " + (c.getAttribute("data-cap") || "image"));
      c.addEventListener("click", function () { open(i); });
      c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); } });
    });
    var lbClose = $("#lbClose"), lbPrev = $("#lbPrev"), lbNext = $("#lbNext");
    if (lbClose) lbClose.addEventListener("click", close);
    if (lbPrev) lbPrev.addEventListener("click", function () { show(idx - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("show")) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
      else trapFocus(lb, e);
    });
  }
})();
