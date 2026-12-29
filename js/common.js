/* Shared safe DOM helpers, URL sanitizer, theme toggles, clipboard, and WhatsApp links */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function getLang() {
    var cfg = window.FOKSH_CONFIG || {};
    return cfg.defaultLang && window.FOKSH_I18N[cfg.defaultLang] ? cfg.defaultLang : "ar";
  }

  function t() {
    return window.FOKSH_I18N[getLang()];
  }

  function safeUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    var trimmed = raw.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("assets/") || trimmed.startsWith("./") || trimmed.startsWith("app.html") || trimmed.startsWith("index.html") || trimmed.startsWith("#")) {
      return trimmed;
    }
    try {
      var parsed = new URL(trimmed, window.location.origin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch (e) {
      return "";
    }
    return "";
  }

  function buildWhatsAppUrl(message) {
    var cfg = window.FOKSH_CONFIG || {};
    var phone = String(cfg.whatsapp || "").replace(/\D/g, "");
    var base = "https://wa.me/" + phone;
    if (!message) return base;
    return base + "?text=" + encodeURIComponent(message);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") {
          node.className = String(v);
        } else if (k === "text") {
          node.textContent = String(v);
        } else if (k === "href") {
          var clean = safeUrl(String(v));
          if (clean) node.setAttribute("href", clean);
        } else if (k === "src") {
          var cleanSrc = safeUrl(String(v));
          if (cleanSrc) node.setAttribute("src", cleanSrc);
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children && children.length) {
      children.forEach(function (c) {
        if (!c) return;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function svgIcon(pathD, className) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (className) svg.setAttribute("class", className);
    (Array.isArray(pathD) ? pathD : [pathD]).forEach(function (d) {
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  function showToast(text) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2200);
  }

  function copyText(value) {
    var msg = t().labels.copied;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {
        showToast(msg);
      }).catch(function () {
        fallbackCopy(value, msg);
      });
    } else {
      fallbackCopy(value, msg);
    }
  }

  function fallbackCopy(value, msg) {
    var area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.className = "sr-only";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast(msg);
    } catch (e) {
      showToast(value);
    }
    document.body.removeChild(area);
  }

  function syncThemeButtons() {
    var current = document.documentElement.getAttribute("data-theme") || "dark";
    var dict = t();
    var nextLabel = current === "dark" ? dict.themeLight : dict.themeDark;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(current === "light"));
      var labelSpan = btn.querySelector("[data-theme-label]");
      if (labelSpan) labelSpan.textContent = nextLabel;
      else btn.textContent = nextLabel;
    });
  }

  function initCommon() {
    if (initCommon._done) return;
    initCommon._done = true;
    syncThemeButtons();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "dark";
        var next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try {
          localStorage.setItem("foksh_theme", next);
        } catch (e) { /* ignore */ }
        syncThemeButtons();
      });
    });

    var copyPhoneBtn = document.getElementById("copyPhoneBtn");
    if (copyPhoneBtn) {
      copyPhoneBtn.addEventListener("click", function () {
        copyText((window.FOKSH_CONFIG && window.FOKSH_CONFIG.whatsappDisplay) || "+962 78 781 8180");
      });
    }

    document.querySelectorAll("[data-footer-year]").forEach(function (node) {
      node.textContent = (window.FOKSH_CONFIG && window.FOKSH_CONFIG.year) || "2026";
    });

    var navSearchForm = document.getElementById("navSearchForm");
    var navSearchInput = document.getElementById("navSearchInput");
    if (navSearchForm && navSearchInput) {
      navSearchForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var q = (navSearchInput.value || "").trim();
        var isBrowse = Boolean(document.getElementById("catalogGrid"));
        if (!isBrowse) {
          var target = q ? "browse.html?q=" + encodeURIComponent(q) : "browse.html";
          window.location.href = target;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", initCommon);

  window.FokshUI = {
    t: t,
    el: el,
    safeUrl: safeUrl,
    svgIcon: svgIcon,
    buildWhatsAppUrl: buildWhatsAppUrl,
    copyText: copyText,
    showToast: showToast,
    initCommon: initCommon
  };
})();
