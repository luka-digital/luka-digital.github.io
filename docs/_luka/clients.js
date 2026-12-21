(function () {
  "use strict";
  // Client logos added after leaving Framer:
  //  - the running logo line (ticker) on the home page: grey on white
  //  - "Наши клиенты" rows on the service pages: white on black
  var LOGOS = [
    { src: "/_luka/electric-transport.svg?v=3", alt: "Electric Transport", ratio: 536 / 120.5, tick: 40, row: 40, rowMobile: 30, line: 0 },
    { src: "/_luka/gac-aion.svg?v=3", alt: "GAC AION", ratio: 7.907, tick: 24, row: 24, rowMobile: 18, line: 1 },
    { src: "/_luka/ecorodals.svg?v=1", alt: "Ecorodals", ratio: 585 / 264, tick: 54, row: 50, rowMobile: 36, line: 1 }
  ];
  // Logos removed from the home page ticker (GO, ПКТУ)
  var HIDE_IN_TICKER = [".framer-13n5y9t", ".framer-18vx84r"];

  var rules = ["[data-luka-logo]{flex-shrink:0;display:flex;align-items:center}",
    // client rows wrap onto a new line instead of being cut off at the screen edges
    'section[data-framer-name="Works"]>[data-framer-name="Logos"]{flex-wrap:wrap!important;max-width:100%!important;height:auto!important;row-gap:32px!important}',
    "[data-luka-logo] img{height:100%;width:auto;display:block}",
    "[data-luka-tick]{flex-shrink:0;background-color:var(--token-08867b6d-2db6-4cb8-b620-f16e46ff9a3e,rgb(90,98,114));" +
    "-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}",
    HIDE_IN_TICKER.map(function (c) { return 'ul>li>[data-framer-name="Logos"]>' + c; }).join(",") + "{display:none!important}"];
  var mobile = [];
  LOGOS.forEach(function (l, i) {
    rules.push('[data-luka-logo="' + i + '"]{height:' + l.row + "px}");
    rules.push('[data-luka-tick="' + i + '"]{height:' + l.tick + "px}");
    mobile.push('[data-luka-logo="' + i + '"]{height:' + l.rowMobile + "px}");
  });
  rules.push("@media (max-width:809px){" + mobile.join("") + "}");
  var css = document.createElement("style");
  css.textContent = rules.join("");
  document.head.appendChild(css);

  function addRows() {
    var secs = document.querySelectorAll('section[data-framer-name="Works"]');
    for (var i = 0; i < secs.length; i++) {
      var rows = secs[i].querySelectorAll(':scope > [data-framer-name="Logos"]');
      if (!rows.length) continue;
      LOGOS.forEach(function (l, n) {
        var row = rows[l.line] || rows[0];
        if (secs[i].querySelector('[data-luka-logo="' + n + '"]')) return;
        var d = document.createElement("div");
        d.setAttribute("data-luka-logo", String(n));
        var img = new Image();
        img.src = l.src; img.alt = l.alt; img.loading = "lazy";
        d.appendChild(img);
        row.appendChild(d);
      });
    }
  }

  function addTicker() {
    var uls = document.querySelectorAll("ul");
    for (var i = 0; i < uls.length; i++) {
      var ul = uls[i];
      var groups = ul.querySelectorAll(':scope > li > [data-framer-name="Logos"]');
      if (!groups.length) continue;
      for (var g = 0; g < groups.length; g++) {
        var L = groups[g];
        if (L.querySelector("[data-luka-tick]")) continue;
        LOGOS.forEach(function (l, n) {
          var d = document.createElement("div");
          d.setAttribute("data-luka-tick", String(n));
          d.setAttribute("role", "img");
          d.setAttribute("aria-label", l.alt);
          d.style.aspectRatio = String(l.ratio);
          d.style.webkitMaskImage = d.style.maskImage = "url(" + l.src + ")";
          L.appendChild(d);
        });
        L.style.width = "max-content";
      }
      fixLoop(ul);
    }
  }

  // The ticker measured its loop distance before our changes; correct it.
  function fixLoop(ul) {
    var li = ul.children[0];
    if (!li || !ul.getAnimations) return;
    var gap = parseFloat(getComputedStyle(ul).columnGap) || 0;
    var D = Math.round(li.getBoundingClientRect().width + gap);
    if (!D) return;
    ul.getAnimations().forEach(function (a) {
      if (!a.effect || !a.effect.getKeyframes) return;
      var k = a.effect.getKeyframes();
      var m = String(k[k.length - 1].transform || "").match(/translateX\((-?[\d.]+)px\)/);
      if (!m) return;
      var old = Math.abs(parseFloat(m[1]));
      if (!old || Math.abs(old - D) < 1) return;
      var dur = a.effect.getTiming().duration;
      a.effect.setKeyframes([{ transform: "translateX(0px)" }, { transform: "translateX(-" + D + "px)" }]);
      if (typeof dur === "number") a.effect.updateTiming({ duration: dur * D / old });
    });
  }

  // Home page video carousel: every video plays again and again without stopping
  function loopVideos() {
    var vids = document.querySelectorAll("ul video");
    for (var i = 0; i < vids.length; i++) {
      var v = vids[i];
      if (!v.loop) {
        v.loop = true;
        if (v.ended) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      }
    }
  }

  // Logos removed from the whole site (GO, ПКТУ). They are recognised by the shape of
  // their SVG (aspect ratio + number of paths), so every page and screen size is covered.
  var REMOVED = [{ ratio: 70.684 / 52, paths: 4 }, { ratio: 158.703 / 32.018, paths: 6 }];
  function isRemoved(svgEl) {
    var src = svgEl;
    var use = svgEl.querySelector("use");
    if (use) {
      var id = (use.getAttribute("href") || use.getAttribute("xlink:href") || "").replace("#", "");
      src = id && document.getElementById(id);
    }
    if (!src) return false;
    var vb = (src.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !vb[3]) return false;
    var r = vb[2] / vb[3], n = src.querySelectorAll("path").length;
    return REMOVED.some(function (x) { return n === x.paths && Math.abs(r - x.ratio) < 0.01; });
  }
  function hideRemoved() {
    var groups = document.querySelectorAll('[data-framer-name="Logos"]');
    for (var i = 0; i < groups.length; i++) {
      var kids = groups[i].children;
      for (var k = 0; k < kids.length; k++) {
        var c = kids[k];
        if (c.hasAttribute("data-luka-hidden") || c.hasAttribute("data-luka-logo") || c.hasAttribute("data-luka-tick")) continue;
        var svg = c.querySelector("svg");
        if (svg && isRemoved(svg)) { c.style.display = "none"; c.setAttribute("data-luka-hidden", "1"); }
      }
    }
  }

  function add() { hideRemoved(); addRows(); addTicker(); loopVideos(); }
  var t = null;
  function schedule() { if (!t) t = setTimeout(function () { t = null; add(); }, 100); }
  function start() {
    add();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    setInterval(add, 1500);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
