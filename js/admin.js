/* 𝔉𝔒𝔎𝔖ℌ Admin Panel Client Logic
 * - Strictly safe DOM construction via createElement + textContent.
 * - Zero hardcoded secrets/passwords; server verifies scrypt hash + HttpOnly HMAC cookie + CSRF.
 * - Atomic save of data/apps.js, api/_catalog.js, and uploaded cover images in one Git commit.
 */
(function () {
  "use strict";

  var PLAT_LABELS = {
    access: "آكسيس",
    windows: "ويندوز",
    android: "أندرويد",
    custom: "تطوير خاص"
  };

  var MAX_IMAGE_BYTES = 2800000;

  var state = {
    csrf: "",
    commitSha: "",
    defaultTag: "Access",
    config: null,
    apps: [],
    catalog: {},
    releases: [],
    requestsList: [],
    commentsPending: [],
    commentsApproved: [],
    secLogs: [],
    secBlocked: [],
    pendingUploads: {}, // appId -> { appId, dataUrl, fileName, size }
    selectedIndex: 0,
    activeTab: "apps",
    sideFilter: "all",
    sideSearch: "",
    dirty: false,
    saving: false
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = String(v);
        else if (k === "text") node.textContent = String(v);
        else if (k === "value") node.value = String(v);
        else node.setAttribute(k, String(v));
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

  function showToast(msg) {
    var t = byId("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () { t.hidden = true; }, 2600);
  }

  function showGlobalError(msg) {
    var box = byId("globalAlert");
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = "";
      return;
    }
    box.textContent = msg;
    box.hidden = false;
  }

  function setDirty(flag) {
    state.dirty = Boolean(flag);
    var badge = byId("dirtyBadge");
    if (badge) badge.hidden = !state.dirty;
  }

  function setSyncStatus() {
    // Status pill intentionally removed from header for a cleaner UI.
  }

  function formatBytes(n) {
    var num = Number(n || 0);
    if (num >= 1024 * 1024) return (num / (1024 * 1024)).toFixed(2) + " MB";
    if (num >= 1024) return (num / 1024).toFixed(1) + " KB";
    return num + " B";
  }

  function syncThemeButtons() {
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var nextLabel = cur === "dark" ? "فاتح" : "داكن";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var lbl = btn.querySelector("[data-theme-label]");
      if (lbl) lbl.textContent = nextLabel;
      else btn.textContent = nextLabel;
    });
  }

  function initTheme() {
    syncThemeButtons();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") || "dark";
        var next = cur === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("foksh_theme", next); } catch (e) { /* ignore */ }
        syncThemeButtons();
      });
    });
  }

  function apiFetch(url, options) {
    var opts = options || {};
    var headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
    if (opts.method && opts.method !== "GET" && state.csrf) {
      headers["X-CSRF-Token"] = state.csrf;
    }
    return fetch(url, Object.assign({ credentials: "same-origin" }, opts, { headers: headers }))
      .then(function (res) {
        var ctype = (res.headers.get("content-type") || "").toLowerCase();
        var parse = ctype.indexOf("application/json") !== -1
          ? res.json().catch(function () { return {}; })
          : Promise.resolve({});
        return parse.then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        });
      });
  }

  function showScreen(name) {
    byId("bootScreen").hidden = name !== "boot";
    byId("loginScreen").hidden = name !== "login";
    byId("adminApp").hidden = name !== "app";
  }

  function checkSession() {
    showScreen("boot");
    apiFetch("/api/admin/login", { method: "GET" })
      .then(function (res) {
        if (!res.ok) {
          byId("setupNotice").textContent = "تعذّر الاتصال بخادم الإدارة حالياً.";
          byId("setupNotice").hidden = false;
          showScreen("login");
          return;
        }
        if (res.data.authenticated) {
          state.csrf = res.data.csrf || "";
          enterDashboard();
        } else {
          byId("setupNotice").hidden = true;
          showScreen("login");
        }
      })
      .catch(function () {
        byId("setupNotice").textContent = "تعذّر الوصول إلى خادم التحقق حالياً.";
        byId("setupNotice").hidden = false;
        showScreen("login");
      });
  }

  function enterDashboard() {
    showScreen("app");
    showGlobalError("");
    loadState();
    loadReleases();
    loadRequests();
    loadComments();
    loadSecurity();
  }

  function loadRequests() {
    return apiFetch("/api/admin/requests", { method: "GET" }).then(function (res) {
      if (!res.ok) {
        state.requestsList = [];
        updateRequestsBadge();
        renderRequestsPanel((res.data && res.data.error) || "تعذّر تحميل الطلبات حالياً.");
        return;
      }
      if (res.data && res.data.unavailable) {
        state.requestsList = [];
        updateRequestsBadge();
        renderRequestsPanel("نظام الطلبات غير مفعّل حالياً.");
        return;
      }
      state.requestsList = Array.isArray(res.data.requests) ? res.data.requests : [];
      updateRequestsBadge();
      renderRequestsPanel("");
    });
  }

  function updateRequestsBadge() {
    var badge = byId("newRequestsBadge");
    if (!badge) return;
    var n = state.requestsList.filter(function (r) { return r.status === "new"; }).length;
    badge.textContent = String(n);
    badge.hidden = n <= 0;
    syncSectionMenu();
  }

  function updateAppsCountBadge() {
    var badge = byId("appsCountBadge");
    if (!badge) return;
    badge.textContent = String(state.apps.length);
    badge.hidden = state.apps.length <= 0;
    syncSectionMenu();
  }

  function requestAction(action, id) {
    apiFetch("/api/admin/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: action, id: id })
    }).then(function (res) {
      if (!res.ok) {
        showToast((res.data && res.data.error) || "تعذّر تنفيذ الإجراء.");
        return;
      }
      var msg = action === "mark_done" ? "تم تعليم الطلب كمكتمل."
        : (action === "mark_new" ? "تمت إعادة الطلب إلى جديد."
          : (action === "ban_ip" ? "تم حظر عنوان IP." : "تم حذف الطلب."));
      showToast(msg);
      loadRequests();
      if (action === "ban_ip") loadSecurity();
    }).catch(function () {
      showToast("تعذّر الاتصال بالخادم.");
    });
  }

  function renderRequestsPanel(errText) {
    var box = byId("requestsContainer");
    if (!box) return;
    clearNode(box);
    if (errText) {
      box.appendChild(el("div", { class: "alert-box alert-warn", text: errText }));
      return;
    }
    if (!state.requestsList.length) {
      box.appendChild(el("p", { class: "editor-sub", text: "لا توجد طلبات جديدة حتى الآن." }));
      return;
    }

    var platLabels = { access: "آكسيس", windows: "ويندوز", android: "أندرويد", other: "استشارة / غير محدد" };
    state.requestsList.forEach(function (req) {
      var isDone = req.status === "done";
      var chips = [
        el("span", { class: isDone ? "sec-pill sec-ok" : "sec-pill sec-warn", text: isDone ? "مكتمل" : "جديد" }),
        el("span", { class: "sec-meta-chip", text: platLabels[req.platform] || req.platform || "—" }),
        el("span", { class: "sec-meta-chip mono", dir: "ltr", text: req.contact || "—" })
      ];
      if (req.meta) {
        if (req.meta.ip) chips.push(el("span", { class: "sec-meta-chip mono", dir: "ltr", text: "IP: " + req.meta.ip }));
        var loc = formatLocation(req.meta);
        if (loc) chips.push(el("span", { class: "sec-meta-chip", text: loc }));
        if (req.meta.device) chips.push(el("span", { class: "sec-meta-chip", dir: "ltr", text: req.meta.device }));
      }
      if (req.ipBlocked) chips.push(el("span", { class: "sec-meta-chip sec-meta-banned", text: "محظور" }));

      var actions = [];
      var toggleBtn = el("button", {
        class: isDone ? "btn btn-glass btn-sm" : "btn btn-primary btn-sm",
        type: "button",
        text: isDone ? "إعادة كـ جديد" : "تعليم كمكتمل"
      });
      toggleBtn.addEventListener("click", function () {
        requestAction(isDone ? "mark_new" : "mark_done", req.id);
      });
      actions.push(toggleBtn);

      var delBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حذف" });
      delBtn.addEventListener("click", function () {
        if (window.confirm("هل تريد حذف هذا الطلب؟")) requestAction("delete", req.id);
      });
      actions.push(delBtn);

      if (req.meta && req.meta.ip && req.meta.ip !== "unknown" && !req.ipBlocked) {
        var banBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حظر IP" });
        banBtn.addEventListener("click", function () {
          if (window.confirm("هل تريد حظر عنوان IP (" + req.meta.ip + ") من التفاعل؟")) {
            requestAction("ban_ip", req.id);
          }
        });
        actions.push(banBtn);
      }

      box.appendChild(el("div", { class: "mod-comment-card" }, [
        el("div", { class: "mod-comment-head" }, [
          el("strong", { text: (req.title || "طلب جديد") + " — " + (req.name || "") }),
          el("span", { class: "field-hint mono", dir: "ltr", text: formatDateTime(req.createdAt) })
        ]),
        el("div", { class: "mod-meta-row" }, chips),
        el("p", { class: "mod-comment-text", text: req.details || "" }),
        el("div", { class: "mod-comment-actions" }, actions)
      ]));
    });
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      var pad = function (n) { return String(n).padStart(2, "0"); };
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    } catch (e) {
      return String(iso).slice(0, 16).replace("T", " ");
    }
  }

  function formatLocation(meta) {
    if (!meta) return "";
    var parts = [];
    if (meta.country) parts.push(meta.country);
    if (meta.city) parts.push(meta.city);
    else if (meta.region) parts.push(meta.region);
    return parts.join(" · ");
  }

  function loadSecurity() {
    return apiFetch("/api/admin/security", { method: "GET" }).then(function (res) {
      if (!res.ok) {
        state.secLogs = [];
        state.secBlocked = [];
        renderSecurityPanel((res.data && res.data.error) || "تعذّر تحميل سجل الأمان حالياً.");
        return;
      }
      if (res.data && res.data.unavailable) {
        state.secLogs = [];
        state.secBlocked = [];
        renderSecurityPanel("سجل الأمان غير مفعّل حالياً.");
        return;
      }
      state.secLogs = Array.isArray(res.data.logs) ? res.data.logs : [];
      state.secBlocked = Array.isArray(res.data.blocked) ? res.data.blocked : [];
      renderSecurityPanel("");
    });
  }

  function securityAction(payload, okMsg) {
    apiFetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) {
        showToast((res.data && res.data.error) || "تعذّر تنفيذ الإجراء.");
        return;
      }
      showToast(okMsg);
      loadSecurity();
      loadComments();
    }).catch(function () {
      showToast("تعذّر الاتصال بالخادم.");
    });
  }

  function renderSecurityPanel(errText) {
    var box = byId("securityContainer");
    if (!box) return;
    clearNode(box);
    if (errText) {
      box.appendChild(el("div", { class: "alert-box alert-warn", text: errText }));
      return;
    }

    var statusLabels = {
      success: { text: "دخول ناجح", cls: "sec-pill sec-ok" },
      failed: { text: "كلمة مرور خاطئة", cls: "sec-pill sec-bad" },
      rate_limited: { text: "محظور مؤقتاً", cls: "sec-pill sec-warn" }
    };

    var logsBlock = el("div", { class: "release-block" }, [
      el("div", { class: "release-head" }, [
        el("h3", { class: "mod-group-title", text: "محاولات الدخول (" + state.secLogs.length + " / 200)" })
      ])
    ]);

    if (!state.secLogs.length) {
      logsBlock.appendChild(el("p", { class: "editor-sub", text: "لا توجد محاولات مسجّلة بعد." }));
    } else {
      var rows = state.secLogs.map(function (entry) {
        var st = statusLabels[entry.status] || { text: entry.status || "—", cls: "sec-pill" };
        var loc = formatLocation(entry) || "—";
        return el("tr", {}, [
          el("td", {}, [el("span", { class: st.cls, text: st.text })]),
          el("td", { class: "mono", dir: "ltr", text: entry.ip || "—" }),
          el("td", { text: loc }),
          el("td", { dir: "ltr", text: entry.device || "—" }),
          el("td", { class: "mono", dir: "ltr", text: formatDateTime(entry.at) })
        ]);
      });
      logsBlock.appendChild(el("div", { class: "sec-table-wrap" }, [
        el("table", { class: "release-assets-table" }, [
          el("thead", {}, [el("tr", {}, [
            el("th", { text: "الحالة" }),
            el("th", { text: "IP" }),
            el("th", { text: "الموقع" }),
            el("th", { text: "الجهاز" }),
            el("th", { text: "الوقت" })
          ])]),
          el("tbody", {}, rows)
        ])
      ]));
    }

    var blockedBlock = el("div", { class: "release-block" }, [
      el("div", { class: "release-head" }, [
        el("h3", { class: "mod-group-title", text: "عناوين IP المحظورة من التفاعل (" + state.secBlocked.length + ")" })
      ])
    ]);

    if (!state.secBlocked.length) {
      blockedBlock.appendChild(el("p", { class: "editor-sub", text: "لا توجد عناوين محظورة حالياً." }));
    } else {
      var bRows = state.secBlocked.map(function (b) {
        var unbanBtn = el("button", { class: "btn btn-glass btn-sm", type: "button", text: "فك الحظر" });
        unbanBtn.addEventListener("click", function () {
          securityAction({ action: "unblock", id: b.id }, "تم فك الحظر بنجاح.");
        });
        return el("tr", {}, [
          el("td", { class: "mono", dir: "ltr", text: b.ip || "—" }),
          el("td", { text: formatLocation(b) || "—" }),
          el("td", { text: b.reason || "—" }),
          el("td", { class: "mono", dir: "ltr", text: formatDateTime(b.blockedAt) }),
          el("td", {}, [unbanBtn])
        ]);
      });
      blockedBlock.appendChild(el("div", { class: "sec-table-wrap" }, [
        el("table", { class: "release-assets-table" }, [
          el("thead", {}, [el("tr", {}, [
            el("th", { text: "IP" }),
            el("th", { text: "الموقع" }),
            el("th", { text: "السبب" }),
            el("th", { text: "تاريخ الحظر" }),
            el("th", { text: "إجراء" })
          ])]),
          el("tbody", {}, bRows)
        ])
      ]));
    }

    box.appendChild(logsBlock);
    box.appendChild(blockedBlock);
  }

  function loadComments() {
    return apiFetch("/api/admin/comments", { method: "GET" }).then(function (res) {
      if (!res.ok) {
        state.commentsPending = [];
        state.commentsApproved = [];
        renderCommentsPanel((res.data && res.data.error) || "تعذّر تحميل التعليقات حالياً.");
        return;
      }
      if (res.data && res.data.unavailable) {
        state.commentsPending = [];
        state.commentsApproved = [];
        updateCommentsBadge();
        renderCommentsPanel("نظام التعليقات غير مفعّل بعد على الخادم.");
        return;
      }
      state.commentsPending = Array.isArray(res.data.pending) ? res.data.pending : [];
      state.commentsApproved = Array.isArray(res.data.approved) ? res.data.approved : [];
      updateCommentsBadge();
      renderCommentsPanel("");
    });
  }

  function updateCommentsBadge() {
    var badge = byId("pendingCommentsBadge");
    if (!badge) return;
    var n = state.commentsPending.length;
    badge.textContent = String(n);
    badge.hidden = n <= 0;
    syncSectionMenu();
  }

  function moderateComment(action, commentId) {
    apiFetch("/api/admin/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: action, commentId: commentId })
    }).then(function (res) {
      if (!res.ok) {
        showToast((res.data && res.data.error) || "تعذّر تنفيذ الإجراء.");
        return;
      }
      showToast(
        action === "approve" ? "تمت الموافقة ونشر التعليق."
          : (action === "ban_ip" ? "تم حظر عنوان IP من التعليق والتقييم." : "تم حذف التعليق.")
      );
      loadComments();
      if (action === "ban_ip") loadSecurity();
    }).catch(function () {
      showToast("تعذّر الاتصال بالخادم.");
    });
  }

  function appTitleById(id) {
    var match = state.apps.find(function (a) { return a.id === id; });
    return match ? match.title : id;
  }

  function renderCommentsPanel(errText) {
    var box = byId("commentsContainer");
    if (!box) return;
    clearNode(box);
    if (errText) {
      box.appendChild(el("div", { class: "alert-box alert-warn", text: errText }));
      return;
    }

    function buildGroup(titleText, list, showApprove) {
      var group = el("div", { class: "release-block" }, [
        el("h3", { class: "mod-group-title", text: titleText + " (" + list.length + ")" })
      ]);
      if (!list.length) {
        group.appendChild(el("p", { class: "editor-sub", text: "لا توجد تعليقات في هذه القائمة." }));
        return group;
      }
      list.forEach(function (c) {
        var actions = [];
        if (showApprove) {
          var appBtn = el("button", { class: "btn btn-primary btn-sm", type: "button", text: "موافقة ونشر" });
          appBtn.addEventListener("click", function () { moderateComment("approve", c.id); });
          actions.push(appBtn);
        }
        var delBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حذف" });
        delBtn.addEventListener("click", function () {
          if (window.confirm("هل تريد حذف هذا التعليق؟")) moderateComment("delete", c.id);
        });
        actions.push(delBtn);

        var metaRow = null;
        if (c.meta && typeof c.meta === "object") {
          var chips = [];
          if (c.meta.ip) chips.push(el("span", { class: "sec-meta-chip mono", dir: "ltr", text: "IP: " + c.meta.ip }));
          var loc = formatLocation(c.meta);
          if (loc) chips.push(el("span", { class: "sec-meta-chip", text: loc }));
          if (c.meta.device) chips.push(el("span", { class: "sec-meta-chip", dir: "ltr", text: c.meta.device }));
          if (c.ipBlocked) chips.push(el("span", { class: "sec-meta-chip sec-meta-banned", text: "محظور" }));
          if (chips.length) metaRow = el("div", { class: "mod-meta-row" }, chips);

          if (c.meta.ip && c.meta.ip !== "unknown" && !c.ipBlocked) {
            var banBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حظر IP" });
            banBtn.addEventListener("click", function () {
              if (window.confirm("هل تريد حظر عنوان IP (" + c.meta.ip + ") من التعليق والتقييم؟")) {
                moderateComment("ban_ip", c.id);
              }
            });
            actions.push(banBtn);
          }
        }

        group.appendChild(el("div", { class: "mod-comment-card" }, [
          el("div", { class: "mod-comment-head" }, [
            el("span", { text: (c.name || "زائر") + " · " + appTitleById(c.appId) }),
            el("span", { class: "field-hint mono", dir: "ltr", text: formatDateTime(c.createdAt) })
          ]),
          metaRow,
          el("p", { class: "mod-comment-text", text: c.text || "" }),
          el("div", { class: "mod-comment-actions" }, actions)
        ]));
      });
      return group;
    }

    box.appendChild(buildGroup("بانتظار الموافقة", state.commentsPending, true));
    box.appendChild(buildGroup("التعليقات المنشورة", state.commentsApproved, false));
  }

  function loadState() {
    setSyncStatus("جارٍ تحميل البيانات...");
    return apiFetch("/api/admin/state", { method: "GET" }).then(function (res) {
      if (res.status === 401) {
        state.csrf = "";
        showScreen("login");
        return;
      }
      if (!res.ok) {
        setSyncStatus("خطأ في التحميل");
        showGlobalError((res.data && res.data.error) || "تعذّر تحميل بيانات المستودع.");
        return;
      }
      state.commitSha = res.data.commitSha || "";
      state.defaultTag = res.data.defaultTag || "Access";
      state.config = res.data.config || {};
      state.apps = Array.isArray(res.data.apps) ? res.data.apps : [];
      state.catalog = res.data.catalog && typeof res.data.catalog === "object" ? res.data.catalog : {};
      state.pendingUploads = {};
      if (state.selectedIndex >= state.apps.length) state.selectedIndex = Math.max(0, state.apps.length - 1);
      setDirty(false);
      updateAppsCountBadge();
      showGlobalError("");
      renderAll();
    });
  }

  function loadReleases() {
    return apiFetch("/api/admin/releases", { method: "GET" }).then(function (res) {
      if (!res.ok) {
        state.releases = [];
        renderReleasesPanel((res.data && res.data.error) || "تعذّر جلب قائمة الإصدارات.");
        return;
      }
      state.releases = Array.isArray(res.data.releases) ? res.data.releases : [];
      renderReleasesPanel("");
      if (state.activeTab === "apps") renderDownloadsList();
    });
  }

  function getSelectedApp() {
    return state.apps[state.selectedIndex] || null;
  }

  function renameAppId(app, newId) {
    var oldId = app.id;
    var clean = String(newId || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (clean === oldId || !clean) return;
    var exists = state.apps.some(function (a, i) { return i !== state.selectedIndex && a.id === clean; });
    if (exists) {
      showToast("هذا المعرّف مستخدم بالفعل لتطبيق آخر.");
      byId("fId").value = oldId;
      return;
    }
    var oldCat = state.catalog[oldId] || [];
    delete state.catalog[oldId];
    state.catalog[clean] = oldCat;
    if (state.pendingUploads[oldId]) {
      state.pendingUploads[clean] = Object.assign({}, state.pendingUploads[oldId], { appId: clean });
      delete state.pendingUploads[oldId];
    }
    app.id = clean;
    if (Array.isArray(app.downloads)) {
      app.downloads.forEach(function (d, idx) {
        d.url = "/api/download?id=" + clean + "&f=" + idx;
      });
    }
    byId("editorIdPreview").textContent = clean;
    setDirty(true);
    renderAppsList();
  }

  function renderAll() {
    switchTab(state.activeTab);
    renderAppsList();
    renderAppEditor();
    renderSettingsPanel();
    renderReleasesPanel("");
  }

  var TAB_LABELS = {
    apps: "التطبيقات",
    requests: "الطلبات",
    comments: "التعليقات",
    security: "الأمان",
    settings: "الإعدادات",
    releases: "الإصدارات"
  };

  function setSectionMenuOpen(open) {
    var menu = byId("sectionMenu");
    var trigger = byId("sectionMenuBtn");
    if (!menu || !trigger) return;
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(Boolean(open)));
  }

  function syncSectionMenu() {
    var label = byId("sectionMenuLabel");
    var badge = byId("sectionMenuBadge");
    var alertBadge = byId("sectionMenuAlert");
    if (!label || !badge || !alertBadge) return;

    var tab = state.activeTab || "apps";
    label.textContent = TAB_LABELS[tab] || "التطبيقات";

    var newReqs = state.requestsList.filter(function (r) { return r.status === "new"; }).length;
    var pendingCm = state.commentsPending.length;
    var curCount = 0;
    var muted = true;
    if (tab === "apps") {
      curCount = state.apps.length;
      muted = true;
    } else if (tab === "requests") {
      curCount = newReqs;
      muted = false;
    } else if (tab === "comments") {
      curCount = pendingCm;
      muted = false;
    }

    badge.textContent = String(curCount);
    badge.hidden = curCount <= 0;
    badge.classList.toggle("tab-badge-muted", muted);

    var otherAlerts = (tab === "requests" ? 0 : newReqs) + (tab === "comments" ? 0 : pendingCm);
    alertBadge.textContent = String(otherAlerts);
    alertBadge.hidden = otherAlerts <= 0;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    var isApps = tab === "apps";
    var isReq = tab === "requests";
    var isComments = tab === "comments";
    var isSec = tab === "security";
    var isSettings = tab === "settings";
    var isRel = tab === "releases";

    byId("tabAppsBtn").classList.toggle("is-active", isApps);
    byId("tabAppsBtn").setAttribute("aria-selected", String(isApps));
    byId("tabRequestsBtn").classList.toggle("is-active", isReq);
    byId("tabRequestsBtn").setAttribute("aria-selected", String(isReq));
    byId("tabCommentsBtn").classList.toggle("is-active", isComments);
    byId("tabCommentsBtn").setAttribute("aria-selected", String(isComments));
    byId("tabSecurityBtn").classList.toggle("is-active", isSec);
    byId("tabSecurityBtn").setAttribute("aria-selected", String(isSec));
    byId("tabSettingsBtn").classList.toggle("is-active", isSettings);
    byId("tabSettingsBtn").setAttribute("aria-selected", String(isSettings));
    byId("tabReleasesBtn").classList.toggle("is-active", isRel);
    byId("tabReleasesBtn").setAttribute("aria-selected", String(isRel));

    byId("appsSidebarControls").hidden = !isApps;
    byId("appsList").hidden = !isApps;
    byId("appEditorPanel").hidden = !isApps || !getSelectedApp();
    byId("requestsPanel").hidden = !isReq;
    byId("commentsPanel").hidden = !isComments;
    byId("securityPanel").hidden = !isSec;
    byId("settingsPanel").hidden = !isSettings;
    byId("releasesPanel").hidden = !isRel;

    syncSectionMenu();
    setSectionMenuOpen(false);
  }

  function renderAppsList() {
    var list = byId("appsList");
    clearNode(list);
    var q = state.sideSearch.trim().toLowerCase();
    state.apps.forEach(function (app, idx) {
      if (state.sideFilter !== "all" && app.platform !== state.sideFilter) return;
      if (q && (app.title + " " + app.id + " " + (app.summary || "")).toLowerCase().indexOf(q) === -1) return;

      var pending = state.pendingUploads[app.id];
      var thumbSrc = pending ? pending.dataUrl : (app.cover || "assets/foksh-emblem.jpg");
      var item = el("button", {
        class: "app-list-item" + (idx === state.selectedIndex ? " is-active" : ""),
        type: "button"
      }, [
        el("img", { class: "app-list-thumb", src: thumbSrc, alt: "" }),
        el("span", { class: "app-list-meta" }, [
          el("span", { class: "app-list-title", text: app.title || app.id }),
          el("span", {
            class: "app-list-sub",
            text: (PLAT_LABELS[app.platform] || app.platform) + " • " + (app.version || "—")
          })
        ])
      ]);
      item.addEventListener("click", function () {
        state.selectedIndex = idx;
        state.activeTab = "apps";
        switchTab("apps");
        renderAppsList();
        renderAppEditor();
      });
      list.appendChild(item);
    });
  }

  function renderAppEditor() {
    var app = getSelectedApp();
    var panel = byId("appEditorPanel");
    if (!app) {
      panel.hidden = true;
      return;
    }
    if (state.activeTab === "apps") panel.hidden = false;

    byId("editorHeading").textContent = app.title || "تطبيق جديد";
    byId("editorIdPreview").textContent = app.id;
    byId("fId").value = app.id || "";
    byId("fTitle").value = app.title || "";
    byId("fPlatform").value = app.platform || "access";
    byId("fSpan").value = app.span || "span-6";
    byId("fStatusType").value = app.statusType || "ready";
    byId("fStatus").value = app.status || "";
    byId("fVersion").value = app.version || "";
    byId("fLicense").value = app.license || "";
    byId("fSummary").value = app.summary || "";
    byId("fDemoNote").value = app.demoNote || "";
    byId("fCover").value = app.cover || "";

    var pending = state.pendingUploads[app.id];
    var preview = byId("coverPreview");
    if (pending) {
      preview.setAttribute("src", pending.dataUrl);
      byId("coverUploadState").textContent = "جاهز للرفع مع الحفظ: " + pending.fileName + " (" + formatBytes(pending.size) + ")";
    } else if (app.cover) {
      preview.setAttribute("src", app.cover);
      byId("coverUploadState").textContent = "";
    } else {
      preview.removeAttribute("src");
      byId("coverUploadState").textContent = "اختر صورة غلاف من جهازك قبل النشر.";
    }

    var specs = app.specs || {};
    byId("fOs").value = specs.os || "";
    byId("fRuntime").value = specs.runtime || "";
    byId("fFileType").value = specs.fileType || "";
    byId("fSize").value = specs.size || "";
    byId("fUpdated").value = specs.updated || "";

    byId("fFeatures").value = (Array.isArray(app.features) ? app.features : []).join("\n");
    byId("fWhatsappMsg").value = app.whatsappMessage || "";

    renderDownloadsList();
    renderWalkList();
  }

  function renderDownloadsList() {
    var box = byId("downloadsList");
    clearNode(box);
    var app = getSelectedApp();
    if (!app) return;

    var catList = Array.isArray(state.catalog[app.id]) ? state.catalog[app.id] : [];
    state.catalog[app.id] = catList;
    if (!Array.isArray(app.downloads)) app.downloads = [];

    var tagOptions = state.releases.map(function (r) { return r.tag; });
    if (tagOptions.indexOf(state.defaultTag) === -1) tagOptions.unshift(state.defaultTag);

    if (!catList.length) {
      box.appendChild(el("div", { class: "field-hint", text: "لا توجد ملفات تحميل مرتبطة حالياً. اضغط «+ إضافة ملف تحميل»." }));
      return;
    }

    catList.forEach(function (entry, idx) {
      if (!app.downloads[idx]) {
        app.downloads[idx] = { label: "تحميل مباشر", url: "/api/download?id=" + app.id + "&f=" + idx };
      }
      var dlObj = app.downloads[idx];
      var currentTag = entry.tag || state.defaultTag;
      if (tagOptions.indexOf(currentTag) === -1) tagOptions.push(currentTag);

      var tagSelect = el("select", { class: "admin-input admin-input-sm mono", dir: "ltr" },
        tagOptions.map(function (t) {
          var opt = el("option", { value: t, text: t });
          if (t === currentTag) opt.selected = true;
          return opt;
        })
      );

      var labelInput = el("input", {
        class: "admin-input admin-input-sm",
        type: "text",
        value: dlObj.label || "",
        placeholder: "مثال: تحميل مباشر (.zip)"
      });

      var assetInput = el("input", {
        class: "admin-input admin-input-sm mono",
        type: "text",
        dir: "ltr",
        value: entry.asset || "",
        placeholder: "App.File.-.2026.zip"
      });

      var filenameInput = el("input", {
        class: "admin-input admin-input-sm mono",
        type: "text",
        dir: "ltr",
        value: entry.filename || "",
        placeholder: "App File - 2026.zip"
      });

      // Asset quick picker from GitHub Releases
      var matchedRel = state.releases.find(function (r) { return r.tag === currentTag; });
      var picker = null;
      if (matchedRel && matchedRel.assets.length) {
        picker = el("select", { class: "admin-input admin-input-sm mono", dir: "ltr" }, [
          el("option", { value: "", text: "— اختر من Release (" + currentTag + ") —" })
        ].concat(matchedRel.assets.map(function (a) {
          return el("option", { value: a.name, text: a.name + " (" + formatBytes(a.size) + ")" });
        })));
        picker.addEventListener("change", function () {
          if (!picker.value) return;
          entry.asset = picker.value;
          assetInput.value = picker.value;
          if (!entry.filename) {
            entry.filename = picker.value.replace(/\.-?\./g, " - ").replace(/\./g, " ").replace(/ (\w+)$/, ".$1");
            filenameInput.value = entry.filename;
          }
          setDirty(true);
        });
      }

      tagSelect.addEventListener("change", function () {
        entry.tag = tagSelect.value;
        setDirty(true);
        renderDownloadsList();
      });
      labelInput.addEventListener("input", function () {
        dlObj.label = labelInput.value;
        setDirty(true);
      });
      assetInput.addEventListener("input", function () {
        entry.asset = assetInput.value.trim();
        setDirty(true);
      });
      filenameInput.addEventListener("input", function () {
        entry.filename = filenameInput.value;
        setDirty(true);
      });

      var removeBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حذف الملف" });
      removeBtn.addEventListener("click", function () {
        catList.splice(idx, 1);
        app.downloads.splice(idx, 1);
        app.downloads.forEach(function (d, i) { d.url = "/api/download?id=" + app.id + "&f=" + i; });
        setDirty(true);
        renderDownloadsList();
      });

      box.appendChild(el("div", { class: "dynamic-row" }, [
        el("div", { class: "dynamic-row-grid" }, [
          el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "نص الزر" }), labelInput]),
          el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "Release Tag" }), tagSelect]),
          el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "اسم الملف للمستخدم" }), filenameInput])
        ]),
        el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "اسم الملف المرفوع (Asset Name)" }), assetInput]),
        picker ? el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "اختيار سريع من الملفات المرفوعة" }), picker]) : null,
        el("div", { class: "dynamic-row-actions" }, [
          el("span", { class: "field-hint mono", dir: "ltr", text: "/api/download?id=" + app.id + "&f=" + idx }),
          removeBtn
        ])
      ]));
    });
  }

  function renderWalkList() {
    var box = byId("walkList");
    clearNode(box);
    var app = getSelectedApp();
    if (!app) return;
    if (!Array.isArray(app.walkthrough)) app.walkthrough = [];

    if (!app.walkthrough.length) {
      box.appendChild(el("div", { class: "field-hint", text: "لا توجد أقسام شرح مضافة بعد." }));
      return;
    }

    app.walkthrough.forEach(function (m, idx) {
      var numIn = el("input", { class: "admin-input admin-input-sm mono", dir: "ltr", type: "text", value: m.num || String(idx + 1).padStart(2, "0") });
      var titleIn = el("input", { class: "admin-input admin-input-sm", type: "text", value: m.title || "", placeholder: "عنوان القسم" });
      var descIn = el("textarea", { class: "admin-input admin-textarea", rows: "2", value: m.desc || "", placeholder: "وصف موجز" });
      descIn.value = m.desc || "";
      var ptsIn = el("textarea", { class: "admin-input admin-textarea", rows: "2", placeholder: "نقطة في كل سطر" });
      ptsIn.value = (Array.isArray(m.points) ? m.points : []).join("\n");

      numIn.addEventListener("input", function () { m.num = numIn.value; setDirty(true); });
      titleIn.addEventListener("input", function () { m.title = titleIn.value; setDirty(true); });
      descIn.addEventListener("input", function () { m.desc = descIn.value; setDirty(true); });
      ptsIn.addEventListener("input", function () {
        m.points = ptsIn.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
        setDirty(true);
      });

      var delBtn = el("button", { class: "btn btn-danger-ghost btn-sm", type: "button", text: "حذف القسم" });
      delBtn.addEventListener("click", function () {
        app.walkthrough.splice(idx, 1);
        setDirty(true);
        renderWalkList();
      });

      box.appendChild(el("div", { class: "dynamic-row" }, [
        el("div", { class: "form-grid-2" }, [
          el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "الرقم" }), numIn]),
          el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "العنوان" }), titleIn])
        ]),
        el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "الوصف" }), descIn]),
        el("div", { class: "field-group" }, [el("label", { class: "field-label", text: "النقاط (سطر لكل نقطة)" }), ptsIn]),
        el("div", { class: "dynamic-row-actions" }, [el("span"), delBtn])
      ]));
    });
  }

  function renderSettingsPanel() {
    var cfg = state.config || {};
    byId("cfgBrandName").value = cfg.brandName || "Foksh";
    byId("cfgBrandMark").value = cfg.brandMark || "𝔉𝔒𝔎𝔖ℌ";
    byId("cfgWhatsapp").value = cfg.whatsapp || "";
    byId("cfgWhatsappDisplay").value = cfg.whatsappDisplay || "";
    byId("cfgYear").value = cfg.year || "2026";
  }

  function renderReleasesPanel(errText) {
    var box = byId("releasesContainer");
    clearNode(box);
    if (errText) {
      box.appendChild(el("div", { class: "alert-box alert-error", text: errText }));
      return;
    }
    if (!state.releases.length) {
      box.appendChild(el("p", { class: "editor-sub", text: "لا توجد إصدارات (Releases) مرفوعة بعد." }));
      return;
    }
    state.releases.forEach(function (rel) {
      var rows = rel.assets.map(function (a) {
        return el("tr", {}, [
          el("td", { class: "mono", dir: "ltr", text: a.name }),
          el("td", { class: "mono", dir: "ltr", text: formatBytes(a.size) }),
          el("td", { class: "mono", dir: "ltr", text: String(a.downloads) })
        ]);
      });
      box.appendChild(el("div", { class: "release-block" }, [
        el("div", { class: "release-head" }, [
          el("strong", { class: "mono", dir: "ltr", text: rel.tag }),
          el("span", { class: "field-hint", text: rel.assets.length + " ملفات" })
        ]),
        el("table", { class: "release-assets-table" }, [
          el("thead", {}, [el("tr", {}, [
            el("th", { text: "اسم الملف (Asset)" }),
            el("th", { text: "الحجم" }),
            el("th", { text: "التحميلات" })
          ])]),
          el("tbody", {}, rows)
        ])
      ]));
    });
  }

  function bindFieldListeners() {
    byId("fId").addEventListener("change", function () {
      var app = getSelectedApp();
      if (app) renameAppId(app, byId("fId").value);
    });

    [
      ["fTitle", "title", function (app) { byId("editorHeading").textContent = app.title || "تطبيق جديد"; renderAppsList(); }],
      ["fPlatform", "platform", renderAppsList],
      ["fSpan", "span"],
      ["fStatusType", "statusType"],
      ["fStatus", "status"],
      ["fVersion", "version", renderAppsList],
      ["fLicense", "license"],
      ["fSummary", "summary"],
      ["fDemoNote", "demoNote"],
      ["fCover", "cover", function (app) {
        if (!state.pendingUploads[app.id] && app.cover) byId("coverPreview").setAttribute("src", app.cover);
      }],
      ["fWhatsappMsg", "whatsappMessage"]
    ].forEach(function (spec) {
      var node = byId(spec[0]);
      var evt = node.tagName === "SELECT" ? "change" : "input";
      node.addEventListener(evt, function () {
        var app = getSelectedApp();
        if (!app) return;
        app[spec[1]] = node.value;
        setDirty(true);
        if (spec[2]) spec[2](app);
      });
    });

    [["fOs", "os"], ["fRuntime", "runtime"], ["fFileType", "fileType"], ["fSize", "size"], ["fUpdated", "updated"]]
      .forEach(function (pair) {
        byId(pair[0]).addEventListener("input", function () {
          var app = getSelectedApp();
          if (!app) return;
          if (!app.specs) app.specs = {};
          app.specs[pair[1]] = byId(pair[0]).value;
          setDirty(true);
        });
      });

    byId("fFeatures").addEventListener("input", function () {
      var app = getSelectedApp();
      if (!app) return;
      app.features = byId("fFeatures").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      setDirty(true);
    });

    byId("fCoverFile").addEventListener("change", function (ev) {
      var app = getSelectedApp();
      var file = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!app || !file) return;
      if (["image/png", "image/jpeg", "image/webp"].indexOf(file.type) === -1) {
        showToast("صيغة غير مدعومة — استخدم PNG أو JPG أو WebP فقط.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast("حجم الصورة كبير جداً (الحد الأقصى 2.8 MB).");
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var ext = file.type === "image/png" ? "png" : (file.type === "image/webp" ? "webp" : "jpg");
        state.pendingUploads[app.id] = {
          appId: app.id,
          dataUrl: String(reader.result || ""),
          fileName: file.name,
          size: file.size
        };
        app.cover = "assets/apps/" + app.id + "." + ext;
        byId("fCover").value = app.cover;
        byId("coverPreview").setAttribute("src", state.pendingUploads[app.id].dataUrl);
        byId("coverUploadState").textContent = "جاهز للرفع مع الحفظ: " + file.name + " (" + formatBytes(file.size) + ")";
        setDirty(true);
        renderAppsList();
      };
      reader.readAsDataURL(file);
    });

    // Settings
    [["cfgBrandName", "brandName"], ["cfgBrandMark", "brandMark"], ["cfgWhatsapp", "whatsapp"], ["cfgWhatsappDisplay", "whatsappDisplay"], ["cfgYear", "year"]]
      .forEach(function (pair) {
        byId(pair[0]).addEventListener("input", function () {
          if (!state.config) state.config = {};
          state.config[pair[1]] = byId(pair[0]).value;
          setDirty(true);
        });
      });

    // Actions
    byId("addDownloadBtn").addEventListener("click", function () {
      var app = getSelectedApp();
      if (!app) return;
      if (!Array.isArray(state.catalog[app.id])) state.catalog[app.id] = [];
      if (!Array.isArray(app.downloads)) app.downloads = [];
      var idx = state.catalog[app.id].length;
      state.catalog[app.id].push({ asset: "", filename: "", tag: state.defaultTag });
      app.downloads.push({ label: "تحميل مباشر", url: "/api/download?id=" + app.id + "&f=" + idx });
      setDirty(true);
      renderDownloadsList();
    });

    byId("addWalkBtn").addEventListener("click", function () {
      var app = getSelectedApp();
      if (!app) return;
      if (!Array.isArray(app.walkthrough)) app.walkthrough = [];
      app.walkthrough.push({
        num: String(app.walkthrough.length + 1).padStart(2, "0"),
        title: "عنوان جديد",
        desc: "",
        points: []
      });
      setDirty(true);
      renderWalkList();
    });

    byId("newAppBtn").addEventListener("click", function () {
      var n = state.apps.length + 1;
      var newId = "app-" + n;
      while (state.apps.some(function (a) { return a.id === newId; })) {
        n += 1;
        newId = "app-" + n;
      }
      var plat = state.sideFilter !== "all" ? state.sideFilter : "access";
      state.apps.unshift({
        id: newId,
        span: "span-6",
        platform: plat,
        status: "متاح الآن",
        statusType: "ready",
        version: "2026",
        license: plat === "access" ? "تطبيق آكسيس" : (plat === "windows" ? "تطبيق ويندوز" : "تطبيق أندرويد"),
        title: "تطبيق جديد",
        summary: "",
        cover: "assets/apps/" + newId + ".png",
        downloads: [],
        demoNote: plat === "access" ? "يعمل على ويندوز 7 وما فوق، وإصدارات آكسيس 2010 وما فوق." : "",
        specs: {
          os: plat === "android" ? "Android 8.0 وما فوق" : "Windows 7 وما فوق",
          runtime: plat === "access" ? "Microsoft Access 2010 وما فوق" : "",
          fileType: plat === "android" ? ".apk" : ".zip",
          size: "",
          updated: "2026"
        },
        features: [],
        walkthrough: [],
        gallery: [],
        whatsappMessage: "السلام عليكم، أستفسر عن هذا التطبيق من موقع Foksh."
      });
      state.catalog[newId] = [];
      state.selectedIndex = 0;
      setDirty(true);
      updateAppsCountBadge();
      switchTab("apps");
      renderAppsList();
      renderAppEditor();
      byId("fId").focus();
    });

    byId("duplicateAppBtn").addEventListener("click", function () {
      var app = getSelectedApp();
      if (!app) return;
      var copy = JSON.parse(JSON.stringify(app));
      var newId = app.id + "-copy";
      var n = 2;
      while (state.apps.some(function (a) { return a.id === newId; })) {
        newId = app.id + "-copy-" + n;
        n += 1;
      }
      copy.id = newId;
      copy.title = app.title + " (نسخة)";
      copy.downloads = [];
      state.apps.splice(state.selectedIndex + 1, 0, copy);
      state.catalog[newId] = [];
      state.selectedIndex += 1;
      setDirty(true);
      updateAppsCountBadge();
      renderAppsList();
      renderAppEditor();
      showToast("تم نسخ البطاقة — عدّل المعرّف والملفات.");
    });

    byId("deleteAppBtn").addEventListener("click", function () {
      var app = getSelectedApp();
      if (!app) return;
      if (!window.confirm("هل تريد حذف «" + (app.title || app.id) + "»؟ (لن يُنفّذ على الموقع حتى تضغط حفظ ونشر).")) return;
      delete state.catalog[app.id];
      delete state.pendingUploads[app.id];
      state.apps.splice(state.selectedIndex, 1);
      state.selectedIndex = Math.max(0, state.selectedIndex - 1);
      setDirty(true);
      updateAppsCountBadge();
      renderAppsList();
      renderAppEditor();
    });

    byId("moveUpBtn").addEventListener("click", function () {
      if (state.selectedIndex <= 0) return;
      var i = state.selectedIndex;
      var tmp = state.apps[i - 1];
      state.apps[i - 1] = state.apps[i];
      state.apps[i] = tmp;
      state.selectedIndex = i - 1;
      setDirty(true);
      renderAppsList();
    });

    byId("moveDownBtn").addEventListener("click", function () {
      if (state.selectedIndex >= state.apps.length - 1) return;
      var i = state.selectedIndex;
      var tmp = state.apps[i + 1];
      state.apps[i + 1] = state.apps[i];
      state.apps[i] = tmp;
      state.selectedIndex = i + 1;
      setDirty(true);
      renderAppsList();
    });
  }

  function openSaveModal() {
    if (state.saving) return;
    showGlobalError("");
    byId("commitMessageInput").value = "";
    byId("saveModal").hidden = false;
    byId("commitMessageInput").focus();
  }

  function executeSave() {
    if (state.saving) return;
    state.saving = true;
    byId("confirmSaveBtn").disabled = true;
    byId("confirmSaveBtn").textContent = "جارٍ النشر...";
    setSyncStatus("جارٍ الحفظ والنشر...");

    var uploads = Object.keys(state.pendingUploads).map(function (k) {
      return state.pendingUploads[k];
    });
    var totalUploadBytes = uploads.reduce(function (sum, u) { return sum + Number(u.size || 0); }, 0);
    if (totalUploadBytes > MAX_IMAGE_BYTES) {
      state.saving = false;
      byId("confirmSaveBtn").disabled = false;
      byId("confirmSaveBtn").textContent = "تأكيد ونشر الآن";
      byId("saveModal").hidden = true;
      showGlobalError("إجمالي حجم الصور الجديدة يتجاوز 2.8 MB في الدفعة الواحدة. احفظ وانشر كل صورة على حدة.");
      return;
    }

    apiFetch("/api/admin/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baseCommitSha: state.commitSha,
        commitMessage: byId("commitMessageInput").value.trim(),
        config: state.config,
        apps: state.apps,
        catalog: state.catalog,
        uploads: uploads
      })
    }).then(function (res) {
      state.saving = false;
      byId("confirmSaveBtn").disabled = false;
      byId("confirmSaveBtn").textContent = "تأكيد ونشر الآن";
      byId("saveModal").hidden = true;

      if (res.status === 401) {
        state.csrf = "";
        showScreen("login");
        byId("loginError").textContent = "انتهت الجلسة، سجّل الدخول مجدداً.";
        byId("loginError").hidden = false;
        return;
      }
      if (!res.ok) {
        setSyncStatus("تعذّر النشر");
        showGlobalError((res.data && res.data.error) || "فشل حفظ التعديلات.");
        return;
      }
      state.commitSha = res.data.commitSha || state.commitSha;
      state.apps = res.data.apps || state.apps;
      state.catalog = res.data.catalog || state.catalog;
      state.pendingUploads = {};
      setDirty(false);
      setSyncStatus("تم النشر ✓ • يُحدّث الموقع الآن");
      showGlobalError("");
      renderAppsList();
      renderAppEditor();
      showToast("تم الحفظ والنشر بنجاح! سيتحدّث الموقع خلال ثوانٍ.");
    }).catch(function () {
      state.saving = false;
      byId("confirmSaveBtn").disabled = false;
      byId("confirmSaveBtn").textContent = "تأكيد ونشر الآن";
      byId("saveModal").hidden = true;
      setSyncStatus("خطأ اتصال");
      showGlobalError("تعذّر الاتصال بالخادم أثناء النشر.");
    });
  }

  function initEvents() {
    initTheme();

    byId("togglePwBtn").addEventListener("click", function () {
      var input = byId("adminPassword");
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      byId("togglePwBtn").textContent = show ? "إخفاء" : "إظهار";
    });

    byId("loginForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var pw = byId("adminPassword").value;
      var err = byId("loginError");
      var btn = byId("loginSubmitBtn");
      err.hidden = true;
      btn.disabled = true;
      btn.textContent = "جارٍ التحقق...";

      apiFetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw })
      }).then(function (res) {
        btn.disabled = false;
        btn.textContent = "تسجيل الدخول";
        byId("adminPassword").value = "";
        if (!res.ok) {
          err.textContent = (res.data && res.data.error) || "تعذّر تسجيل الدخول.";
          err.hidden = false;
          return;
        }
        state.csrf = res.data.csrf || "";
        enterDashboard();
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = "تسجيل الدخول";
        err.textContent = "تعذّر الاتصال بالخادم.";
        err.hidden = false;
      });
    });

    byId("logoutBtn").addEventListener("click", function () {
      if (state.dirty && !window.confirm("لديك تعديلات غير منشورة. هل تريد تسجيل الخروج؟")) return;
      apiFetch("/api/admin/logout", { method: "POST" }).finally(function () {
        state.csrf = "";
        state.apps = [];
        state.catalog = {};
        state.pendingUploads = {};
        setDirty(false);
        showScreen("login");
      });
    });

    byId("refreshBtn").addEventListener("click", function () {
      if (state.dirty && !window.confirm("ستُفقد التعديلات غير المحفوظة. متابعة التحديث؟")) return;
      loadState();
      loadReleases();
    });

    byId("reloadReleasesBtn").addEventListener("click", loadReleases);
    byId("reloadRequestsBtn").addEventListener("click", loadRequests);
    byId("reloadCommentsBtn").addEventListener("click", loadComments);
    byId("reloadSecurityBtn").addEventListener("click", loadSecurity);
    byId("clearSecLogsBtn").addEventListener("click", function () {
      if (window.confirm("هل تريد مسح سجل محاولات الدخول بالكامل؟")) {
        securityAction({ action: "clear_logs" }, "تم مسح سجل محاولات الدخول.");
      }
    });
    byId("saveAllBtn").addEventListener("click", openSaveModal);
    byId("cancelSaveBtn").addEventListener("click", function () { byId("saveModal").hidden = true; });
    byId("confirmSaveBtn").addEventListener("click", executeSave);
    byId("saveModal").addEventListener("click", function (ev) {
      if (ev.target === byId("saveModal")) byId("saveModal").hidden = true;
    });

    byId("sectionMenuBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      setSectionMenuOpen(byId("sectionMenu").hidden);
    });
    document.addEventListener("click", function (ev) {
      var wrap = byId("sectionMenuWrap");
      if (wrap && !wrap.contains(ev.target)) {
        setSectionMenuOpen(false);
      }
    });

    byId("tabAppsBtn").addEventListener("click", function () { switchTab("apps"); });
    byId("tabRequestsBtn").addEventListener("click", function () { switchTab("requests"); loadRequests(); });
    byId("tabCommentsBtn").addEventListener("click", function () { switchTab("comments"); loadComments(); });
    byId("tabSecurityBtn").addEventListener("click", function () { switchTab("security"); loadSecurity(); });
    byId("tabSettingsBtn").addEventListener("click", function () { switchTab("settings"); });
    byId("tabReleasesBtn").addEventListener("click", function () { switchTab("releases"); });

    byId("sidebarSearch").addEventListener("input", function () {
      state.sideSearch = byId("sidebarSearch").value || "";
      renderAppsList();
    });

    document.querySelectorAll("[data-side-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.sideFilter = btn.getAttribute("data-side-filter") || "all";
        document.querySelectorAll("[data-side-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        renderAppsList();
      });
    });

    window.addEventListener("beforeunload", function (ev) {
      if (state.dirty) {
        ev.preventDefault();
        ev.returnValue = "";
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        setSectionMenuOpen(false);
        if (!byId("saveModal").hidden) byId("saveModal").hidden = true;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s" && !byId("adminApp").hidden) {
        ev.preventDefault();
        openSaveModal();
      }
    });

    bindFieldListeners();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initEvents();
    checkSession();
  });
})();
