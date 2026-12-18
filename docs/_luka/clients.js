(function () {
  "use strict";
  // Extra client logos for the "Наши клиенты" block (added after leaving Framer)
  var LOGOS = [
    { src: "/_luka/electric-transport.svg", alt: "Electric Transport" }
  ];
  var css = document.createElement("style");
  css.textContent = "[data-luka-logo]{flex-shrink:0;height:52px;display:flex;align-items:center}" +
    "[data-luka-logo] img{height:100%;width:auto;display:block}" +
    "@media (max-width:809px){[data-luka-logo]{height:40px}}";
  document.head.appendChild(css);

  function add() {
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
  var t = null;
  function schedule() { if (!t) t = setTimeout(function () { t = null; add(); }, 100); }
  function start() {
    add();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
