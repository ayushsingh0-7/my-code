/**
 * Aura Store — Zero-Flash Light / Dark Theme Controller
 * - Runs synchronously in <head> to prevent theme flash on load
 * - Detects system prefers-color-scheme on first visit
 * - Persists explicit choice in localStorage ("aura_theme_v1")
 * - Syncs instantaneously across all pages and open tabs
 * - Injects a single accessible Sun / Moon toggle button into the header
 */
(function () {
  "use strict";

  var STORAGE_KEY = "aura_theme_v1";
  var root = document.documentElement;
  var mql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getSavedTheme() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch {
      return null;
    }
  }

  function getSystemTheme() {
    return mql && mql.matches ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    var mode = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", mode);
    root.style.colorScheme = mode;
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        /* ignore private mode errors */
      }
    }
    syncToggleButtons(mode);
  }

  var SUN_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' +
    "</svg>";

  var MOON_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
    "</svg>";

  function syncToggleButtons(mode) {
    var isDark = mode === "dark";
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
      btn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
    }
  }

  function injectToggle() {
    if (document.querySelector("[data-theme-toggle]")) {
      syncToggleButtons(root.getAttribute("data-theme") || "light");
      return;
    }
    var container = document.querySelector(".header-actions") || document.querySelector(".header-main");
    if (!container) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn theme-toggle-btn";
    btn.setAttribute("data-theme-toggle", "");
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });

    var hamburger = container.querySelector(".hamburger-btn");
    if (hamburger) container.insertBefore(btn, hamburger);
    else container.appendChild(btn);

    syncToggleButtons(root.getAttribute("data-theme") || "light");
  }

  // Apply immediately in <head> before first paint (zero flash)
  applyTheme(getSavedTheme() || getSystemTheme(), false);

  // React to OS theme changes only when user has not set an explicit preference
  if (mql && typeof mql.addEventListener === "function") {
    mql.addEventListener("change", function (e) {
      if (!getSavedTheme()) applyTheme(e.matches ? "dark" : "light", false);
    });
  }

  // Keep multiple open tabs synchronized instantaneously
  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
      applyTheme(e.newValue, false);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectToggle);
  } else {
    injectToggle();
  }

  window.AuraTheme = {
    get: function () { return root.getAttribute("data-theme") || "light"; },
    set: function (mode) { applyTheme(mode, true); },
    toggle: function () { applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true); }
  };
})();
