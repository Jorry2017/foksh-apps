/* Shared safe DOM helpers, URL sanitizer, RTL bidi isolator, theme toggle, and same-origin stats loader */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var BIDI_TOKEN_RE = /((?:\.[A-Za-z0-9]+|[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*)(?:\s*(?:\/|\+|–|-)\s*(?:\.[A-Za-z0-9]+|[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*))*(?:\s+(?:[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*))*)/g;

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
    if (
      trimmed.startsWith("/api/") ||
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("./") ||
      trimmed.startsWith("app.html") ||
      trimmed.startsWith("browse.html") ||
      trimmed.startsWith("index.html") ||
      trimmed.startsWith("#")
    ) {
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

  /* Safely isolates Latin/extension/version runs inside <bdi dir="ltr"> */
  function appendBidi(node, text) {
    var str = String(text === null || text === undefined ? "" : text);
    if (!str) return node;
    if (!/[A-Za-z]/.test(str) && str.indexOf(".") === -1) {
      node.appendChild(document.createTextNode(str));
      return node;
    }
    var last = 0;
    BIDI_TOKEN_RE.lastIndex = 0;
    var match;
    while ((match = BIDI_TOKEN_RE.exec(str)) !== null) {
      var tok = match[0];
      if (!/[A-Za-z]/.test(tok) && !tok.startsWith(".")) continue;
      if (match.index > last) {
        node.appendChild(document.createTextNode(str.slice(last, match.index)));
      }
      var bdi = document.createElement("bdi");
      bdi.setAttribute("dir", "ltr");
      bdi.className = "bidi-ltr";
      bdi.textContent = tok;
      node.appendChild(bdi);
      last = match.index + tok.length;
    }
    if (last < str.length) {
      node.appendChild(document.createTextNode(str.slice(last)));
    }
    return node;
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
        } else if (k === "bidi") {
          appendBidi(node, v);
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

    initVisitorCounter();
  }

  /* Track 1 visit per browser session from ANY page; display count where #visitorCounter exists */
  var VISIT_SESSION_KEY = "foksh_visit_counted_v1";

  function initVisitorCounter() {
    if (typeof fetch !== "function") return;
    var alreadyCounted = false;
    try {
      alreadyCounted = sessionStorage.getItem(VISIT_SESSION_KEY) === "1";
    } catch (e) { /* ignore */ }

    var pill = document.getElementById("visitorCounter");
    var numEl = document.getElementById("visitorCount");

    if (alreadyCounted && (!pill || !numEl)) return;

    var method = alreadyCounted ? "GET" : "POST";
    fetch("/api/visits", {
      method: method,
      headers: { Accept: "application/json" }
    })
      .then(function (res) {
        var ctype = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || ctype.indexOf("application/json") === -1) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data.count !== "number") return;
        if (!alreadyCounted) {
          try { sessionStorage.setItem(VISIT_SESSION_KEY, "1"); } catch (e) { /* ignore */ }
        }
        if (pill && numEl) {
          numEl.textContent = data.count.toLocaleString("en-US");
          pill.hidden = false;
        }
      })
      .catch(function () { /* silent fallback on static local preview */ });
  }

  document.addEventListener("DOMContentLoaded", initCommon);

  /* Same-origin cached download counts from /api/stats (zero third-party URLs exposed) */
  var CACHE_KEY = "foksh_dl_stats_v2";
  var CACHE_TTL = 5 * 60 * 1000;
  var countsMap = null;
  var countsPromise = null;

  function loadDownloadCounts() {
    if (countsPromise) return countsPromise;
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.ts && (Date.now() - parsed.ts < CACHE_TTL) && parsed.counts) {
          countsMap = parsed.counts;
          countsPromise = Promise.resolve(countsMap);
          return countsPromise;
        }
      }
    } catch (e) { /* ignore storage errors */ }

    if (typeof fetch !== "function") {
      countsPromise = Promise.resolve(null);
      return countsPromise;
    }

    countsPromise = fetch("/api/stats", { headers: { Accept: "application/json" } })
      .then(function (res) {
        var ctype = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || ctype.indexOf("application/json") === -1) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.counts || typeof data.counts !== "object") return null;
        countsMap = data.counts;
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), counts: countsMap }));
        } catch (e) { /* ignore */ }
        return countsMap;
      })
      .catch(function () {
        return null;
      });
    return countsPromise;
  }

  function getAppDownloads(app) {
    if (!countsMap || !app || !countsMap[app.id]) return null;
    var val = countsMap[app.id].total;
    return typeof val === "number" ? val : null;
  }

  function getAssetDownloads(app, idx) {
    if (!countsMap || !app || !countsMap[app.id] || !Array.isArray(countsMap[app.id].files)) return null;
    var val = countsMap[app.id].files[idx];
    return typeof val === "number" ? val : null;
  }

  function getNormalizedDownloads(app) {
    if (!app) return [];
    if (Array.isArray(app.downloads) && app.downloads.length) {
      return app.downloads.filter(function (d) { return d && safeUrl(d.url); });
    }
    var single = safeUrl(app.downloadUrl);
    return single ? [{ label: "تحميل مباشر", url: single }] : [];
  }

  window.FokshUI = {
    t: t,
    el: el,
    appendBidi: appendBidi,
    safeUrl: safeUrl,
    svgIcon: svgIcon,
    buildWhatsAppUrl: buildWhatsAppUrl,
    copyText: copyText,
    showToast: showToast,
    initCommon: initCommon,
    loadDownloadCounts: loadDownloadCounts,
    getAppDownloads: getAppDownloads,
    getAssetDownloads: getAssetDownloads,
    getNormalizedDownloads: getNormalizedDownloads
  };
})();
