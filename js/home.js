/* App browser renderer (browse.html): URL ?platform= & ?q=, quick search, grid/ledger, drawer */
(function () {
  "use strict";

  var ui = window.FokshUI;
  var apps = window.FOKSH_APPS || [];
  var activeFilter = "all";
  var searchQuery = "";
  var viewMode = "grid";

  var PLATFORM_META = {
    all: {
      title: "جميع التطبيقات والإصدارات",
      sub: "تصفّح برامج آكسيس، ويندوز، وأندرويد بهوية بصرية منظمة."
    },
    windows: {
      title: "تطبيقات ويندوز",
      sub: "برامج وأدوات سطح المكتب المصممة لتجربة استخدام سريعة وعصرية."
    },
    access: {
      title: "تطبيقات آكسيس",
      sub: "قواعد بيانات وأنظمة مكتبية مطوّرة بواجهات حديثة وتنظيم عملي."
    },
    android: {
      title: "تطبيقات أندرويد",
      sub: "تطبيقات هاتف عملية بواجهات عربية سلسة وتجربة خفيفة."
    },
    custom: {
      title: "تطوير خاص حسب الطلب",
      sub: "حلول مصممة خصيصاً وفق طبيعة عملك على المنصة الأنسب."
    }
  };

  function getFiltered() {
    var q = searchQuery.trim().toLowerCase();
    return apps.filter(function (app) {
      var matchPlat = activeFilter === "all" || app.platform === activeFilter;
      if (!matchPlat) return false;
      if (!q) return true;
      var hay = [app.title, app.summary, app.platform, (app.features || []).join(" ")].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function syncUrl() {
    var params = new URLSearchParams();
    if (activeFilter && activeFilter !== "all") params.set("platform", activeFilter);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    var qs = params.toString();
    var nextUrl = qs ? "browse.html?" + qs : "browse.html";
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", nextUrl);
    }
  }

  function syncHeaderAndNav() {
    var meta = PLATFORM_META[activeFilter] || PLATFORM_META.all;
    var titleEl = document.getElementById("browseTitle");
    var subEl = document.getElementById("browseSubtitle");
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.sub;
    document.title = activeFilter === "all" ? "𝔉𝔒𝔎𝔖ℌ" : "𝔉𝔒𝔎𝔖ℌ — " + meta.title;

    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === activeFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-nav-platform]").forEach(function (link) {
      var active = link.getAttribute("data-nav-platform") === activeFilter;
      link.classList.toggle("is-active", active);
    });
  }

  function openDrawer(app) {
    var backdrop = document.getElementById("drawerBackdrop");
    var content = document.getElementById("drawerContent");
    if (!backdrop || !content) return;
    while (content.firstChild) content.removeChild(content.firstChild);

    var dict = ui.t();
    var plat = dict.platforms[app.platform] || { full: app.platform };
    var statusPill = app.statusType === "ready" ? "pill pill-ready" : "pill pill-soon";
    var dlUrl = ui.safeUrl(app.downloadUrl);

    content.appendChild(ui.el("div", { class: "drawer-head" }, [
      ui.el("div", { class: "badges-row" }, [
        ui.el("span", { class: "pill pill-accent", text: plat.full }),
        ui.el("span", { class: statusPill, text: app.status })
      ]),
      ui.el("button", { class: "btn btn-glass btn-sm", type: "button", id: "drawerCloseBtn", text: dict.labels.close })
    ]));

    content.appendChild(ui.el("div", { class: "drawer-cover" }, [
      ui.el("img", { src: app.cover, alt: app.title })
    ]));

    content.appendChild(ui.el("h2", { class: "drawer-title", text: app.title }));
    content.appendChild(ui.el("p", { class: "drawer-desc", text: app.summary }));

    var specs = app.specs || {};
    content.appendChild(ui.el("dl", { class: "req-list" }, [
      ui.el("div", { class: "req-row" }, [ui.el("dt", { text: "الإصدار" }), ui.el("dd", { class: "mono", text: app.version || "—" })]),
      ui.el("div", { class: "req-row" }, [ui.el("dt", { text: "نظام التشغيل" }), ui.el("dd", { text: specs.os || "—" })]),
      ui.el("div", { class: "req-row" }, [ui.el("dt", { text: "بيئة التشغيل" }), ui.el("dd", { text: specs.runtime || "—" })]),
      ui.el("div", { class: "req-row" }, [ui.el("dt", { text: "الترخيص" }), ui.el("dd", { text: app.license || "—" })])
    ]));

    if (app.features && app.features.length) {
      content.appendChild(ui.el("ul", { class: "drawer-features" },
        app.features.map(function (f) { return ui.el("li", { text: f }); })
      ));
    }

    var actions = [
      ui.el("a", {
        class: "btn btn-primary",
        href: "app.html?id=" + encodeURIComponent(app.id),
        text: "فتح الصفحة الكاملة"
      }),
      ui.el("a", {
        class: "btn btn-wa",
        href: ui.buildWhatsAppUrl(app.whatsappMessage || ("السلام عليكم، أستفسر عن: " + app.title)),
        target: "_blank",
        rel: "noopener noreferrer",
        text: "واتساب بخصوص هذا التطبيق"
      })
    ];
    if (dlUrl) {
      actions.splice(1, 0, ui.el("a", {
        class: "btn btn-glass",
        href: dlUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        text: dict.labels.download
      }));
    }

    content.appendChild(ui.el("div", { class: "drawer-actions" }, actions));
    backdrop.hidden = false;

    var closeBtn = document.getElementById("drawerCloseBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeDrawer);
      closeBtn.focus();
    }
  }

  function closeDrawer() {
    var backdrop = document.getElementById("drawerBackdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function renderShowCard(app, index, total) {
    var dict = ui.t();
    var plat = dict.platforms[app.platform] || { label: app.platform };
    var statusPill = app.statusType === "ready" ? "pill pill-ready" : "pill pill-soon";
    var spanClass = total === 1 ? "span-6" : (app.span || (index % 2 === 0 ? "span-7" : "span-5"));

    var quickBtn = ui.el("button", { class: "btn btn-primary btn-sm", type: "button", text: dict.labels.quickView });
    quickBtn.addEventListener("click", function () { openDrawer(app); });

    var fullLink = ui.el("a", {
      class: "btn btn-glass btn-sm",
      href: "app.html?id=" + encodeURIComponent(app.id),
      text: "التفاصيل"
    });

    var waLink = ui.el("a", {
      class: "btn btn-wa btn-sm",
      href: ui.buildWhatsAppUrl(app.whatsappMessage || ("السلام عليكم، أستفسر عن: " + app.title)),
      target: "_blank",
      rel: "noopener noreferrer",
      text: dict.labels.whatsappOrder
    });

    return ui.el("article", { class: "show-card " + spanClass }, [
      ui.el("img", { class: "show-media", src: app.cover, alt: app.title, loading: "lazy" }),
      ui.el("div", { class: "show-scrim", "aria-hidden": "true" }),
      ui.el("div", { class: "show-top-bar" }, [
        ui.el("span", { class: "pill pill-accent", text: plat.label }),
        ui.el("span", { class: statusPill, text: app.status })
      ]),
      ui.el("div", { class: "show-content" }, [
        ui.el("h3", { class: "show-title", text: app.title }),
        ui.el("p", { class: "show-summary", text: app.summary }),
        ui.el("div", { class: "show-actions" }, [quickBtn, fullLink, waLink])
      ])
    ]);
  }

  function renderLedger(list) {
    var dict = ui.t();
    var thead = ui.el("thead", {}, [
      ui.el("tr", {}, [
        ui.el("th", { text: "التطبيق" }),
        ui.el("th", { text: "المنصة" }),
        ui.el("th", { text: "الإصدار" }),
        ui.el("th", { text: "الحالة" }),
        ui.el("th", { text: "الترخيص" }),
        ui.el("th", { text: "إجراء" })
      ])
    ]);

    var tbody = ui.el("tbody", {}, list.map(function (app) {
      var plat = dict.platforms[app.platform] || { label: app.platform };
      var statusPill = app.statusType === "ready" ? "pill pill-ready" : "pill pill-soon";
      var btn = ui.el("button", { class: "btn btn-primary btn-sm", type: "button", text: "معاينة" });
      btn.addEventListener("click", function () { openDrawer(app); });

      return ui.el("tr", {}, [
        ui.el("td", {}, [
          ui.el("div", { class: "ledger-app-cell" }, [
            ui.el("img", { class: "ledger-mini-img", src: app.cover, alt: "" }),
            ui.el("span", { text: app.title })
          ])
        ]),
        ui.el("td", {}, [ui.el("span", { class: "pill pill-accent", text: plat.label })]),
        ui.el("td", {}, [ui.el("span", { class: "mono", text: app.version || "—" })]),
        ui.el("td", {}, [ui.el("span", { class: statusPill, text: app.status })]),
        ui.el("td", { text: app.license || "—" }),
        ui.el("td", {}, [
          ui.el("div", { class: "ledger-actions" }, [
            btn,
            ui.el("a", {
              class: "btn btn-glass btn-sm",
              href: "app.html?id=" + encodeURIComponent(app.id),
              text: "صفحة"
            })
          ])
        ])
      ]);
    }));

    return ui.el("div", { class: "ledger-wrap" }, [
      ui.el("table", { class: "ledger-table" }, [thead, tbody])
    ]);
  }

  function renderCatalog() {
    var grid = document.getElementById("catalogGrid");
    var ledger = document.getElementById("catalogLedger");
    var empty = document.getElementById("emptyState");
    if (!grid || !ledger) return;

    while (grid.firstChild) grid.removeChild(grid.firstChild);
    while (ledger.firstChild) ledger.removeChild(ledger.firstChild);

    syncHeaderAndNav();

    var filtered = getFiltered();
    if (!filtered.length) {
      grid.hidden = true;
      ledger.hidden = true;
      if (empty) empty.hidden = false;
      return;
    }

    if (empty) empty.hidden = true;
    if (viewMode === "grid") {
      grid.hidden = false;
      ledger.hidden = true;
      filtered.forEach(function (app, idx) {
        grid.appendChild(renderShowCard(app, idx, filtered.length));
      });
    } else {
      grid.hidden = true;
      ledger.hidden = false;
      ledger.appendChild(renderLedger(filtered));
    }
  }

  function readInitialParams() {
    var params = new URLSearchParams(window.location.search);
    var p = (params.get("platform") || "all").toLowerCase();
    activeFilter = PLATFORM_META[p] ? p : "all";
    searchQuery = params.get("q") || "";

    var navSearchInput = document.getElementById("navSearchInput");
    if (navSearchInput && searchQuery) {
      navSearchInput.value = searchQuery;
    }
  }

  function initControls() {
    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.getAttribute("data-filter") || "all";
        syncUrl();
        renderCatalog();
      });
    });

    document.querySelectorAll("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        viewMode = btn.getAttribute("data-view") || "grid";
        document.querySelectorAll("[data-view]").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderCatalog();
      });
    });

    var navSearchInput = document.getElementById("navSearchInput");
    if (navSearchInput) {
      navSearchInput.addEventListener("input", function () {
        searchQuery = navSearchInput.value || "";
        syncUrl();
        renderCatalog();
      });
    }

    var backdrop = document.getElementById("drawerBackdrop");
    if (backdrop) {
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) closeDrawer();
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeDrawer();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    ui.initCommon();
    readInitialParams();
    initControls();
    renderCatalog();
  });
})();
