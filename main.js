/* UI: language switch, scroll reveal, typed role line, then start the 3D scene. */
(function () {
  "use strict";

  var STORE_KEY = "rm-portfolio-lang";
  var root = document.documentElement;
  var langBtn = document.getElementById("lang");
  var roleEl = document.getElementById("role-text");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ROLES = {
    en: [
      "Front-end developer in progress",
      "Learning data analysis",
      "Arabic \u21c4 English localization",
      "Building one project at a time"
    ],
    ar: [
      "\u0645\u0637\u0648\u0651\u0631 \u0648\u0627\u062c\u0647\u0627\u062a \u062a\u062d\u062a \u0627\u0644\u062a\u062f\u0631\u064a\u0628",
      "\u0628\u062a\u0639\u0644\u0645 \u062a\u062d\u0644\u064a\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a",
      "\u0645\u0631\u0627\u062c\u0639\u0629 \u0639\u0631\u0628\u064a \u21c4 \u0625\u0646\u062c\u0644\u064a\u0632\u064a",
      "\u0628\u0628\u0646\u064a \u0645\u0634\u0631\u0648\u0639 \u0648\u0631\u0627 \u0645\u0634\u0631\u0648\u0639"
    ]
  };

  /* ---------- language ---------- */
  function applyLang(lang) {
    var isAr = lang === "ar";
    root.setAttribute("lang", isAr ? "ar" : "en");
    root.setAttribute("dir", isAr ? "rtl" : "ltr");

    var nodes = document.querySelectorAll("[data-en][data-ar]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var text = el.getAttribute(isAr ? "data-ar" : "data-en");
      if (text !== null) el.textContent = text;
    }

    document.title = isAr ? "\u0631\u0628\u064a\u0639 \u0645\u062d\u0645\u0648\u062f \u2014 Rabea Mahmoud" : "Rabea Mahmoud \u2014 \u0631\u0628\u064a\u0639 \u0645\u062d\u0645\u0648\u062f";

    // the button offers the other language
    var label = langBtn && langBtn.querySelector(".lang-on");
    if (label) label.textContent = isAr ? "EN" : "\u0639";
    if (langBtn) langBtn.setAttribute("aria-label", isAr ? "Switch to English" : "\u062a\u0628\u062f\u064a\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629");

    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* private mode */ }

    restartRoles(lang);
    if (window.__rmScene && window.__rmScene.relayout) window.__rmScene.relayout();
  }

  var saved = null;
  try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* ignore */ }
  applyLang(saved === "en" ? "en" : "ar");

  langBtn.addEventListener("click", function () {
    applyLang(root.getAttribute("lang") === "ar" ? "en" : "ar");
  });

  /* ---------- typed role line ---------- */
  var roleTimer = null;
  var roleIndex = 0;

  function restartRoles(lang) {
    if (!roleEl) return;
    if (roleTimer) { clearTimeout(roleTimer); roleTimer = null; }
    roleIndex = 0;
    var list = ROLES[lang] || ROLES.en;
    roleEl.textContent = list[0];
    if (reduceMotion) return;
    var hold = 2600;

    function typeOut(text, done) {
      var i = text.length;
      (function step() {
        i--;
        roleEl.textContent = text.slice(0, Math.max(i, 0));
        if (i > 0) roleTimer = setTimeout(step, 26);
        else done();
      })();
    }

    function typeIn(text, done) {
      var i = 0;
      (function step() {
        i++;
        roleEl.textContent = text.slice(0, i);
        if (i < text.length) roleTimer = setTimeout(step, 42);
        else done();
      })();
    }

    function loop() {
      roleTimer = setTimeout(function () {
        typeOut(list[roleIndex], function () {
          roleIndex = (roleIndex + 1) % list.length;
          roleTimer = setTimeout(function () {
            typeIn(list[roleIndex], function () {
              loop();
            });
          }, 220);
        });
      }, hold);
    }
    loop();
  }

  /* ---------- reveal on scroll ---------- */
  var revealNodes = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var parent = entry.target.parentElement;
          var group = parent ? parent.querySelectorAll(":scope > .reveal") : [];
          var index = Array.prototype.indexOf.call(group, entry.target);
          if (index > 0) entry.target.style.transitionDelay = Math.min(index, 3) * 80 + "ms";
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    for (var i = 0; i < revealNodes.length; i++) io.observe(revealNodes[i]);
  } else {
    for (var j = 0; j < revealNodes.length; j++) revealNodes[j].classList.add("in");
  }

  /* ---------- motion ---------- */
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var wideScreen = window.innerWidth > 900;

  function rafThrottle(fn) {
    var queued = false;
    return function (e) {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        fn(e);
      });
    };
  }

  // reading progress line
  var bar = document.getElementById("progress");
  function updateProgress() {
    if (!bar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)).toFixed(4) + ")";
  }
  if (bar) {
    window.addEventListener("scroll", rafThrottle(updateProgress), { passive: true });
    window.addEventListener("resize", rafThrottle(updateProgress), { passive: true });
    updateProgress();
  }

  // hero copy comes in on its own, a beat after the first paint
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.body.classList.add("hero-ready");
    });
  });

  // cards tilt a little and carry a mint spotlight under the pointer
  function initCardMotion() {
    if (!finePointer || reduceMotion || !wideScreen) return;
    var nodes = document.querySelectorAll(".card, .project, .skills-col");
    Array.prototype.forEach.call(nodes, function (el) {
      el.classList.add("tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        el.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - py) * 6).toFixed(2) + "deg");
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  // the primary button leans toward the cursor, a few pixels
  function initMagnet() {
    if (!finePointer || reduceMotion || !wideScreen) return;
    var nodes = document.querySelectorAll(".btn-primary");
    Array.prototype.forEach.call(nodes, function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = "translate(" + (dx * 6).toFixed(1) + "px," + (dy * 5 - 2).toFixed(1) + "px)";
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  initCardMotion();
  initMagnet();

  /* ---------- start the scene once the page is up ---------- */
  function startScene() {
    import("./scene.js").then(function (mod) {
      mod.init(document.getElementById("scene"), document.getElementById("hero-panel"));
    }).catch(function (err) {
      // The poster stays. A failed scene must never leave an empty panel.
      if (window.console) console.warn("3D scene unavailable:", err && err.message);
    });
  }

  window.addEventListener("load", function () {
    setTimeout(startScene, 120);
  });
})();
