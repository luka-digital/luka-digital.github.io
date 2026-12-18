(function () {
  "use strict";
  // Extra client logos (added after leaving Framer):
  //  - "Наши клиенты" rows on the service pages (white logos on black)
  //  - the running logo line (ticker) on the home page (grey logos on white)
  var LOGOS = [
    { src: "/_luka/electric-transport.svg", alt: "Electric Transport", ratio: 615.5 / 327 }
  ];
  var css = document.createElement("style");
  css.textContent = "[data-luka-logo]{flex-shrink:0;height:52px;display:flex;align-items:center}" +
    "[data-luka-logo] img{height:100%;width:auto;display:block}" +
    "@media (max-width:809px){[data-luka-logo]{height:40px}}" +
    "[data-luka-tick]{flex-shrink:0;height:50px;background-color:var(--token-08867b6d-2db6-4cb8-b620-f16e46ff9a3e,rgb(90,98,114));" +
    "-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}";
  document.head.appendChild(css);

  function addRows() {
    var secs = document.querySelectorAll('section[data-framer-name="Works"]');
    for (var i = 0; i < secs.length; i++) {
      var row = secs[i].querySelector(':scope > [data-framer-name="Logos"]');
      if (!row || row.querySelector("[data-luka-logo]")) continue;
      LOGOS.forEach(function (l) {
        var d = document.createElement("div");
        d.setAttribute("data-luka-logo", "1");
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
        LOGOS.forEach(function (l) {
          var d = document.createElement("div");
          d.setAttribute("data-luka-tick", "1");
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

  // The ticker measured its loop distance before our logo was added; correct it.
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

  function add() { addRows(); addTicker(); }
  var t = null;
  function schedule() { if (!t) t = setTimeout(function () { t = null; add(); }, 100); }
  function start() {
    add();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    setInterval(add, 1500);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
