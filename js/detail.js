/* App detail page renderer with masked same-origin download buttons, RTL bidi safety & live counts */
(function () {
  "use strict";

  var ui = window.FokshUI;
  var apps = window.FOKSH_APPS || [];

  function findApp() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("id") || "";
    return apps.find(function (a) { return a.id === id; }) || null;
  }

  function openLightbox(src, caption) {
    var lb = document.getElementById("lightbox");
    var img = document.getElementById("lightboxImg");
    var cap = document.getElementById("lightboxCaption");
    if (!lb || !img || !cap) return;
    var clean = ui.safeUrl(src);
    if (!clean) return;
    img.setAttribute("src", clean);
    img.setAttribute("alt", caption || "");
    cap.textContent = caption || "";
    lb.hidden = false;
    var closeBtn = document.getElementById("lightboxClose");
    if (closeBtn) closeBtn.focus();
  }

  function initLightbox() {
    var lb = document.getElementById("lightbox");
    var img = document.getElementById("lightboxImg");
    var closeBtn = document.getElementById("lightboxClose");
    if (!lb) return;
    function close() {
      lb.hidden = true;
      if (img) img.removeAttribute("src");
    }
    if (closeBtn) closeBtn.addEventListener("click", close);
    lb.addEventListener("click", function (ev) { if (ev.target === lb) close(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !lb.hidden) close();
    });
  }

  function buildReqRow(label, value, isLtr) {
    return ui.el("div", { class: "req-row" }, [
      ui.el("dt", { text: label }),
      isLtr
        ? ui.el("dd", { class: "bidi-ltr mono", dir: "ltr", text: value || "—" })
        : ui.el("dd", { bidi: value || "—" })
    ]);
  }

  function renderApp(app) {
    var root = document.getElementById("detailRoot");
    if (!root) return;
    while (root.firstChild) root.removeChild(root.firstChild);

    var dict = ui.t();
    document.title = "𝔉𝔒𝔎𝔖ℌ — " + app.title;

    var plat = dict.platforms[app.platform] || { full: app.platform };
    var statusPill = app.statusType === "ready" ? "pill pill-ready" : "pill pill-soon";
    var totalDl = ui.getAppDownloads(app);

    var badges = [
      ui.el("span", { class: "pill pill-accent", text: plat.full }),
      ui.el("span", { class: statusPill, text: app.status }),
      ui.el("span", { class: "pill mono", dir: "ltr", text: app.version || "—" }),
      ui.el("span", { class: "pill", bidi: app.license || "—" })
    ];
    if (totalDl !== null) {
      badges.push(ui.el("span", { class: "pill pill-dl" }, [
        "عدد التحميلات: ",
        ui.el("bdi", { class: "mono", dir: "ltr", text: totalDl.toLocaleString("en-US") })
      ]));
    }

    var downloads = ui.getNormalizedDownloads(app);
    var actionNodes = downloads.map(function (d, idx) {
      var c = ui.getAssetDownloads(app, idx);
      var children = [ui.el("span", { bidi: d.label || dict.labels.download })];
      if (c !== null) {
        children.push(ui.el("bdi", { class: "dl-badge-num", dir: "ltr", text: "(" + c.toLocaleString("en-US") + ")" }));
      }
      return ui.el("a", {
        class: "btn btn-primary",
        href: d.url
      }, children);
    });

    if (!actionNodes.length) {
      actionNodes.push(ui.el("button", {
        class: "btn btn-glass btn-disabled",
        type: "button",
        disabled: "disabled",
        text: dict.labels.downloadSoon
      }));
    }

    actionNodes.push(ui.el("a", {
      class: "btn btn-wa",
      href: ui.buildWhatsAppUrl(app.whatsappMessage || ("السلام عليكم، أستفسر عن: " + app.title)),
      target: "_blank",
      rel: "noopener noreferrer",
      text: "تواصل واتساب"
    }));

    root.appendChild(ui.el("section", { class: "detail-hero" }, [
      ui.el("div", {}, [
        ui.el("div", { class: "badges-row" }, badges),
        ui.el("h1", { class: "detail-title", bidi: app.title }),
        ui.el("p", { class: "section-sub", bidi: app.summary }),
        ui.el("div", { class: "show-actions dl-group" }, actionNodes),
        app.demoNote ? ui.el("div", { class: "detail-notice", bidi: app.demoNote }) : null
      ]),
      ui.el("div", { class: "detail-poster" }, [
        ui.el("img", { src: app.cover, alt: app.title })
      ])
    ]));

    var specs = app.specs || {};
    var specsRows = [
      buildReqRow("نظام التشغيل", specs.os, false),
      buildReqRow("بيئة التشغيل", specs.runtime, false),
      buildReqRow("نوع الملف", specs.fileType, true),
      buildReqRow("الحجم", specs.size, true),
      buildReqRow("آخر تحديث", specs.updated, true)
    ];
    if (totalDl !== null) {
      specsRows.push(buildReqRow("إجمالي التحميلات", totalDl.toLocaleString("en-US"), true));
    }

    root.appendChild(ui.el("section", { class: "detail-grid-single" }, [
      ui.el("article", { class: "glass-panel" }, [
        ui.el("h2", { text: dict.labels.systemReqs }),
        ui.el("dl", { class: "req-list" }, specsRows)
      ])
    ]));

    if (app.walkthrough && app.walkthrough.length) {
      root.appendChild(ui.el("section", {}, [
        ui.el("h2", { text: dict.labels.walkthrough }),
        ui.el("div", { class: "walkthrough-grid" }, app.walkthrough.map(function (m) {
          return ui.el("article", { class: "module-card" }, [
            ui.el("div", { class: "module-num", text: m.num || "•" }),
            ui.el("h3", { bidi: m.title }),
            ui.el("p", { class: "drawer-desc", bidi: m.desc }),
            m.points && m.points.length
              ? ui.el("ul", { class: "drawer-features" }, m.points.map(function (p) { return ui.el("li", { bidi: p }); }))
              : null
          ]);
        }))
      ]));
    }

    if (app.gallery && app.gallery.length) {
      root.appendChild(ui.el("section", {}, [
        ui.el("h2", { text: dict.labels.gallery }),
        ui.el("div", { class: "gallery-grid" }, app.gallery.map(function (g) {
          var btn = ui.el("button", { class: "gallery-item", type: "button" }, [
            ui.el("img", { src: g.src, alt: g.caption || app.title, loading: "lazy" }),
            ui.el("div", { class: "gallery-caption", bidi: g.caption || "" })
          ]);
          btn.addEventListener("click", function () { openLightbox(g.src, g.caption || app.title); });
          return btn;
        }))
      ]));
    }
  }

  function renderMissing() {
    var root = document.getElementById("detailRoot");
    if (!root) return;
    var dict = ui.t();
    root.appendChild(ui.el("section", { class: "not-found" }, [
      ui.el("div", { class: "not-found-code gradient-fox", text: "404" }),
      ui.el("h1", { text: dict.labels.notFoundApp }),
      ui.el("p", { class: "drawer-desc", text: dict.labels.notFoundDesc }),
      ui.el("a", { class: "btn btn-primary", href: "browse.html", text: "العودة لمستعرض التطبيقات" })
    ]));
  }

  document.addEventListener("DOMContentLoaded", function () {
    ui.initCommon();
    initLightbox();
    var app = findApp();
    if (!app) {
      renderMissing();
      return;
    }
    renderApp(app);
    ui.loadDownloadCounts().then(function (map) {
      if (map) renderApp(app);
    });
  });
})();
