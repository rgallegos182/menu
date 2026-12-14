/* Smart Groceries SV — Instalación como app (PWA) */
(function () {
  "use strict";

  var DISMISS_KEY = "sg-install-dismissed";
  var DISMISS_DAYS = 7;
  var deferred = null;   // evento beforeinstallprompt (Android, Chrome, Edge)
  var shownThisVisit = false;

  function $(s) { return document.querySelector(s); }

  var framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }
  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function dismissedRecently() {
    try {
      var t = +localStorage.getItem(DISMISS_KEY) || 0;
      return Date.now() - t < DISMISS_DAYS * 864e5;
    } catch (e) { return false; }
  }
  function remember() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* sin almacenamiento */ }
  }
  /** Se puede ofrecer la instalación en este navegador. */
  function canInstall() {
    if (framed || isStandalone()) return false;
    return !!deferred || isIOS();
  }

  function open() {
    if (!canInstall()) return;
    $("#install-android").hidden = !deferred;
    $("#install-ios").hidden = !!deferred || !isIOS();
    var m = $("#install-modal");
    m.hidden = false;
    var c = m.querySelector("[data-close]");
    if (c) c.focus();
    shownThisVisit = true;
  }
  function close(rememberIt) {
    $("#install-modal").hidden = true;
    if (rememberIt) remember();
  }
  function updateChip() {
    $("#btn-install").hidden = !canInstall();
  }

  /** Muestra la ventana automáticamente (una vez por visita, y no si la cerraron hace poco). */
  function suggest(delay) {
    if (shownThisVisit || !canInstall() || dismissedRecently()) return;
    setTimeout(function () {
      var busy = !$("#loading").hidden || Array.prototype.some.call(document.querySelectorAll(".modal"), function (m) { return !m.hidden; });
      if (!busy && !shownThisVisit && canInstall()) open();
    }, delay || 1500);
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    updateChip();
    suggest(4000);
  });
  window.addEventListener("appinstalled", function () {
    deferred = null;
    close(false);
    updateChip();
  });

  document.addEventListener("DOMContentLoaded", init);
  if (document.readyState !== "loading") init();
  var started = false;
  function init() {
    if (started) return;
    started = true;
    $("#btn-install").addEventListener("click", open);
    $("#install-later").addEventListener("click", function () { close(true); });
    $("#install-modal").addEventListener("click", function (e) {
      if (e.target === e.currentTarget || e.target.closest("[data-close]")) close(true);
    });
    $("#install-go").addEventListener("click", function () {
      if (!deferred) return;
      var ev = deferred;
      deferred = null;
      ev.prompt();
      ev.userChoice.then(function (choice) {
        close(choice && choice.outcome !== "accepted");
        updateChip();
      }, function () { close(false); updateChip(); });
    });
    updateChip();
    if (isIOS()) suggest(5000);

    // Guarda la app para usarla sin conexión (solo en un sitio web normal).
    var secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if ("serviceWorker" in navigator && secure && !framed) {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sin modo sin conexión */ });
    }
  }

  window.SG_PWA = { suggest: function () { suggest(2500); }, open: open };
})();
