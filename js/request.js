/* Custom app request form logic (request.html) */
(function () {
  "use strict";

  function byId(id) {
    return document.getElementById(id);
  }

  function showStatus(text, isOk) {
    var box = byId("reqStatus");
    if (!box) return;
    box.className = "comment-status " + (isOk ? "comment-status-ok" : "comment-status-err");
    box.textContent = text;
    box.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = byId("customRequestForm");
    var details = byId("reqDetails");
    var counter = byId("reqCharCount");
    var submitBtn = byId("reqSubmitBtn");
    if (!form) return;

    if (details && counter) {
      details.addEventListener("input", function () {
        counter.textContent = details.value.length + " / 1000";
      });
    }

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var payload = {
        name: (byId("reqName").value || "").trim(),
        contact: (byId("reqContact").value || "").trim(),
        platform: byId("reqPlatform").value || "access",
        title: (byId("reqTitle").value || "").trim(),
        details: (details.value || "").trim(),
        website: byId("reqHp").value || ""
      };

      if (payload.name.length < 2) { showStatus("يرجى إدخال الاسم.", false); return; }
      if (payload.contact.length < 5) { showStatus("يرجى إدخال رقم واتساب أو بريد للتواصل.", false); return; }
      if (payload.title.length < 3) { showStatus("يرجى كتابة عنوان مختصر للفكرة.", false); return; }
      if (payload.details.length < 10) { showStatus("يرجى كتابة وصف واضح لا يقل عن 10 أحرف.", false); return; }

      submitBtn.disabled = true;
      submitBtn.textContent = "جارٍ الإرسال...";
      byId("reqStatus").hidden = true;

      fetch("/api/requests", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          var ctype = (res.headers.get("content-type") || "").toLowerCase();
          var parsed = ctype.indexOf("application/json") !== -1 ? res.json().catch(function () { return {}; }) : Promise.resolve({});
          return parsed.then(function (data) { return { ok: res.ok, data: data }; });
        })
        .then(function (r) {
          submitBtn.disabled = false;
          submitBtn.textContent = "إرسال الطلب";
          if (!r.ok) {
            showStatus((r.data && r.data.error) || "تعذّر إرسال الطلب حالياً.", false);
            return;
          }
          form.reset();
          if (counter) counter.textContent = "0 / 1000";
          showStatus((r.data && r.data.message) || "تم استلام طلبك بنجاح!", true);
        })
        .catch(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = "إرسال الطلب";
          showStatus("تعذّر الاتصال بالخادم حالياً.", false);
        });
    });
  });
})();
