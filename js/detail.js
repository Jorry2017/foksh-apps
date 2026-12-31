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

    var shareBtn = ui.el("button", {
      class: "btn btn-glass",
      type: "button",
      text: "نسخ الرابط"
    });
    shareBtn.addEventListener("click", function () {
      var shareUrl = window.location.origin + "/app.html?id=" + encodeURIComponent(app.id);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(function () {
          ui.showToast("تم نسخ رابط التطبيق");
        }).catch(function () {
          ui.copyText(shareUrl);
        });
      } else {
        ui.copyText(shareUrl);
      }
    });
    actionNodes.push(shareBtn);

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

    var feedbackMount = ui.el("div", { id: "feedbackMount", hidden: "hidden" });
    root.appendChild(feedbackMount);
    mountFeedback(app, feedbackMount);
  }

  function thumbSvg(filled, down) {
    var path = "M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3m7-2V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z";
    var svg = ui.svgIcon(path);
    svg.setAttribute("fill", filled ? "currentColor" : "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", filled ? "1.4" : "2");
    if (down) {
      var p = svg.querySelector("path");
      if (p) p.setAttribute("transform", "rotate(180 12 12)");
    }
    return svg;
  }

  function formatCommentDate(iso) {
    if (!iso) return "";
    try {
      var d = new Date(iso);
      return d.toISOString().slice(0, 10);
    } catch (e) {
      return "";
    }
  }

  function mountFeedback(app, mount) {
    if (typeof fetch !== "function") return;
    var state = { likes: 0, dislikes: 0, myVote: null, comments: [], busyVote: false };

    fetch("/api/feedback?id=" + encodeURIComponent(app.id), {
      credentials: "same-origin",
      headers: { Accept: "application/json" }
    })
      .then(function (res) {
        var ctype = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || ctype.indexOf("application/json") === -1) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data || data.unavailable) return;
        state.likes = Number(data.likes || 0);
        state.dislikes = Number(data.dislikes || 0);
        state.myVote = data.myVote === "like" || data.myVote === "dislike" ? data.myVote : null;
        state.comments = Array.isArray(data.comments) ? data.comments : [];
        renderFeedback(app, mount, state);
        mount.hidden = false;
      })
      .catch(function () { /* stay hidden silently if backend unavailable */ });
  }

  function renderCommentsList(listNode, comments) {
    while (listNode.firstChild) listNode.removeChild(listNode.firstChild);
    if (!comments.length) {
      listNode.appendChild(ui.el("p", { class: "comments-empty", text: "لا توجد تعليقات منشورة بعد. كن أول من يشارك رأيه أو استفساره." }));
      return;
    }
    comments.forEach(function (c) {
      listNode.appendChild(ui.el("article", { class: "comment-card" }, [
        ui.el("div", { class: "comment-card-head" }, [
          ui.el("span", { class: "comment-author", bidi: c.name || "زائر" }),
          ui.el("span", { class: "comment-date", dir: "ltr", text: formatCommentDate(c.createdAt) })
        ]),
        ui.el("p", { class: "comment-body", bidi: c.text || "" })
      ]));
    });
  }

  function renderFeedback(app, mount, state) {
    while (mount.firstChild) mount.removeChild(mount.firstChild);

    var likeBtn = ui.el("button", { class: "vote-btn is-like", type: "button", "aria-pressed": "false" });
    var dislikeBtn = ui.el("button", { class: "vote-btn is-dislike", type: "button", "aria-pressed": "false" });

    function updateVotesUi() {
      while (likeBtn.firstChild) likeBtn.removeChild(likeBtn.firstChild);
      while (dislikeBtn.firstChild) dislikeBtn.removeChild(dislikeBtn.firstChild);

      var liked = state.myVote === "like";
      var disliked = state.myVote === "dislike";

      likeBtn.classList.toggle("is-active", liked);
      likeBtn.setAttribute("aria-pressed", String(liked));
      likeBtn.disabled = state.busyVote;
      likeBtn.appendChild(thumbSvg(liked, false));
      likeBtn.appendChild(document.createTextNode("أعجبني"));
      likeBtn.appendChild(ui.el("bdi", { class: "vote-count", dir: "ltr", text: state.likes.toLocaleString("en-US") }));

      dislikeBtn.classList.toggle("is-active", disliked);
      dislikeBtn.setAttribute("aria-pressed", String(disliked));
      dislikeBtn.disabled = state.busyVote;
      dislikeBtn.appendChild(thumbSvg(disliked, true));
      dislikeBtn.appendChild(document.createTextNode("لم يعجبني"));
      dislikeBtn.appendChild(ui.el("bdi", { class: "vote-count", dir: "ltr", text: state.dislikes.toLocaleString("en-US") }));
    }

    function sendVote(voteType) {
      if (state.busyVote) return;
      state.busyVote = true;
      updateVotesUi();
      fetch("/api/feedback", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ action: "vote", id: app.id, vote: voteType })
      })
        .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
        .then(function (r) {
          state.busyVote = false;
          if (r.ok && r.d) {
            state.likes = Number(r.d.likes || 0);
            state.dislikes = Number(r.d.dislikes || 0);
            state.myVote = r.d.myVote === "like" || r.d.myVote === "dislike" ? r.d.myVote : null;
          } else {
            ui.showToast((r.d && r.d.error) || "تعذّر حفظ التقييم.");
          }
          updateVotesUi();
        })
        .catch(function () {
          state.busyVote = false;
          updateVotesUi();
          ui.showToast("تعذّر الاتصال بالخادم.");
        });
    }

    likeBtn.addEventListener("click", function () { sendVote("like"); });
    dislikeBtn.addEventListener("click", function () { sendVote("dislike"); });
    updateVotesUi();

    var statusNode = ui.el("div", { class: "comment-status", role: "status", hidden: "hidden" });
    var nameInput = ui.el("input", { class: "comment-input", type: "text", maxlength: "40", placeholder: "الاسم (اختياري)" });
    var hpInput = ui.el("input", { class: "comment-hp", type: "text", tabindex: "-1", autocomplete: "off", "aria-hidden": "true", name: "website" });
    var textInput = ui.el("textarea", { class: "comment-input comment-textarea", maxlength: "600", placeholder: "اكتب تعليقك أو استفسارك حول التطبيق...", required: "required" });
    var charNote = ui.el("span", { class: "comment-meta-note" }, [
      "يُعرض التعليق بعد المراجعة والموافقة · ",
      ui.el("bdi", { class: "mono", dir: "ltr", text: "0 / 600" })
    ]);
    var submitBtn = ui.el("button", { class: "btn btn-primary btn-sm", type: "submit", text: "إرسال التعليق" });

    textInput.addEventListener("input", function () {
      var bdi = charNote.querySelector("bdi");
      if (bdi) bdi.textContent = textInput.value.length + " / 600";
    });

    var form = ui.el("form", { class: "comment-form" }, [
      nameInput,
      hpInput,
      textInput,
      statusNode,
      ui.el("div", { class: "comment-form-foot" }, [charNote, submitBtn])
    ]);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var txt = (textInput.value || "").trim();
      if (txt.length < 3) {
        statusNode.className = "comment-status comment-status-err";
        statusNode.textContent = "يرجى كتابة تعليق لا يقل عن 3 أحرف.";
        statusNode.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "جارٍ الإرسال...";
      statusNode.hidden = true;

      fetch("/api/feedback", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "comment",
          id: app.id,
          name: nameInput.value.trim(),
          text: txt,
          website: hpInput.value
        })
      })
        .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
        .then(function (r) {
          submitBtn.disabled = false;
          submitBtn.textContent = "إرسال التعليق";
          if (!r.ok) {
            statusNode.className = "comment-status comment-status-err";
            statusNode.textContent = (r.d && r.d.error) || "تعذّر إرسال التعليق.";
            statusNode.hidden = false;
            return;
          }
          textInput.value = "";
          var bdiReset = charNote.querySelector("bdi");
          if (bdiReset) bdiReset.textContent = "0 / 600";
          statusNode.className = "comment-status comment-status-ok";
          statusNode.textContent = (r.d && r.d.message) || "تم استلام تعليقك وسيظهر بعد المراجعة.";
          statusNode.hidden = false;
        })
        .catch(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = "إرسال التعليق";
          statusNode.className = "comment-status comment-status-err";
          statusNode.textContent = "تعذّر الاتصال بالخادم.";
          statusNode.hidden = false;
        });
    });

    var listNode = ui.el("div", { class: "comments-list" });
    renderCommentsList(listNode, state.comments);

    var section = ui.el("section", { class: "glass-panel feedback-section" }, [
      ui.el("div", { class: "feedback-head" }, [
        ui.el("h2", { text: "التقييم والتعليقات" }),
        ui.el("div", { class: "vote-bar" }, [likeBtn, dislikeBtn])
      ]),
      form,
      listNode
    ]);
    mount.appendChild(section);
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
