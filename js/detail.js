/* App detail page renderer (clean user-facing view without technical security jargon) */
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
    var closeBtn = document.getElementById("lightboxClose");
    if (!lb) return;
    function close() { lb.hidden = true; }
    if (closeBtn) closeBtn.addEventListener("click", close);
    lb.addEventListener("click", function (ev) { if (ev.target === lb) close(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !lb.hidden) close();
    });
  }

  function buildReqRow(label, value, isMono) {
    return ui.el("div", { class: "req-row" }, [
      ui.el("dt", { text: label }),
      ui.el("dd", { class: isMono ? "mono" : "", text: value || "—" })
    ]);
  }

  function renderApp(app) {
    var root = document.getElementById("detailRoot");
    if (!root) return;
    var dict = ui.t();
    document.title = "𝔉𝔒𝔎𝔖ℌ — " + app.title;

    var plat = dict.platforms[app.platform] || { full: app.platform };
    var statusPill = app.statusType === "ready" ? "pill pill-ready" : "pill pill-soon";
    var dlUrl = ui.safeUrl(app.downloadUrl);

    var downloadControl = dlUrl
      ? ui.el("a", {
          class: "btn btn-primary",
          href: dlUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          text: dict.labels.download
        })
      : ui.el("button", {
          class: "btn btn-glass btn-disabled",
          type: "button",
          disabled: "disabled",
          text: dict.labels.downloadSoon
        });

    var waBtn = ui.el("a", {
      class: "btn btn-wa",
      href: ui.buildWhatsAppUrl(app.whatsappMessage || ("السلام عليكم، أستفسر عن: " + app.title)),
      target: "_blank",
      rel: "noopener noreferrer",
      text: "تواصل واتساب"
    });

    root.appendChild(ui.el("section", { class: "detail-hero" }, [
      ui.el("div", {}, [
        ui.el("div", { class: "badges-row" }, [
          ui.el("span", { class: "pill pill-accent", text: plat.full }),
          ui.el("span", { class: statusPill, text: app.status }),
          ui.el("span", { class: "pill mono", text: app.version || "—" }),
          ui.el("span", { class: "pill", text: app.license || "—" })
        ]),
        ui.el("h1", { class: "detail-title", text: app.title }),
        ui.el("p", { class: "section-sub", text: app.summary }),
        ui.el("div", { class: "show-actions" }, [downloadControl, waBtn]),
        app.demoNote ? ui.el("div", { class: "detail-notice", text: app.demoNote }) : null
      ]),
      ui.el("div", { class: "detail-poster" }, [
        ui.el("img", { src: app.cover, alt: app.title })
      ])
    ]));

    var specs = app.specs || {};
    var specsCard = ui.el("article", { class: "glass-panel" }, [
      ui.el("h2", { text: dict.labels.systemReqs }),
      ui.el("dl", { class: "req-list" }, [
        buildReqRow("نظام التشغيل", specs.os, false),
        buildReqRow("بيئة التشغيل", specs.runtime, false),
        buildReqRow("نوع الملف", specs.fileType, true),
        buildReqRow("الحجم التقريبي", specs.size, false),
        buildReqRow("آخر تحديث", specs.updated, true)
      ])
    ]);

    root.appendChild(ui.el("section", { class: "detail-grid-single" }, [specsCard]));

    if (app.walkthrough && app.walkthrough.length) {
      root.appendChild(ui.el("section", {}, [
        ui.el("h2", { text: dict.labels.walkthrough }),
        ui.el("div", { class: "walkthrough-grid" }, app.walkthrough.map(function (m) {
          return ui.el("article", { class: "module-card" }, [
            ui.el("div", { class: "module-num", text: m.num || "•" }),
            ui.el("h3", { text: m.title }),
            ui.el("p", { class: "drawer-desc", text: m.desc }),
            m.points && m.points.length
              ? ui.el("ul", { class: "drawer-features" }, m.points.map(function (p) { return ui.el("li", { text: p }); }))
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
            ui.el("div", { class: "gallery-caption", text: g.caption || "" })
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
    if (app) renderApp(app);
    else renderMissing();
  });
})();
