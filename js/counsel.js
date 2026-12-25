/* 신앙상담 · 심방 · 가정예배 · 기도 요청. Nothing is stored or sent by this site: the visitor's own phone opens the message. */
(function () {
  "use strict";
  window.BDT_PAGES = window.BDT_PAGES || {};
  var KINDS = [["consult", "신앙상담(목사님과의 상담)", "[번덕뜰 상담신청]"], ["visit", "심방 요청", "[번덕뜰 심방요청]"], ["home", "가정예배 요청", "[번덕뜰 가정예배]"], ["pray", "기도 요청", "[번덕뜰 기도요청]"]];

  function message(d) {
    var k = KINDS.filter(function (x) { return x[0] === d.kind; })[0];
    var L = [k[2], "종류: " + k[1], "성명: " + d.name.trim(), "연락처: " + d.tel.trim()];
    if (d.day) L.push("원하는 날짜: " + d.day);
    if (d.time.trim()) L.push("원하는 시간: " + d.time.trim());
    if (d.kind === "visit" || d.kind === "home") L.push("장소: " + d.place.trim());
    if (d.note.trim()) L.push("남길 말씀: " + d.note.trim());
    L.push("개인정보 수집·이용 동의: 예", "민감정보(신앙) 처리 동의: 예");
    return L.join("\n");
  }
  function check(d) {
    var e = [];
    if (!d.kind) e.push("무엇을 요청하시는지 골라 주세요.");
    if (!d.name.trim()) e.push("성명을 적어 주세요.");
    if (!/^0\d{1,2}[- ]?\d{3,4}[- ]?\d{4}$/.test(d.tel.trim())) e.push("연락받으실 전화번호를 적어 주세요.");
    if ((d.kind === "visit" || d.kind === "home") && !d.place.trim()) e.push("심방·가정예배를 드릴 장소를 적어 주세요.");
    if (!d.c1) e.push("개인정보 수집·이용에 동의해 주세요.");
    if (!d.c2) e.push("민감정보(신앙) 처리에 동의해 주세요.");
    return e;
  }
  window.BDT_COUNSEL = { message: message, check: check };

  window.BDT_PAGES.counsel = function (m, ui) {
    var h = ui.h, add = ui.add, sect = ui.sect, phone = ui.f("site", ui.site, "phone"), mail = ui.f("site", ui.site, "email");
    add(m, ui.head("신앙상담", "counsel"));
    function field(name, label, attrs) {
      var tag = attrs && attrs.rows ? "textarea" : "input", a = { name: name, id: "c-" + name }, x;
      if (tag === "input") a.type = "text";
      for (x in attrs || {}) a[x] = attrs[x];
      return h("p", { "class": "field", "data-field": name }, h("label", { "for": "c-" + name, text: label }), h(tag, a));
    }
    function tick(name, text) { return h("div", { "class": "field tick" }, h("label", {}, h("input", { type: "checkbox", name: name }), h("span", { text: text }))); }
    var place = field("place", "장소 (심방·가정예배)", { maxlength: "100" });
    var form = h("form", { "class": "counsel" },
      h("fieldset", { "class": "field" }, h("legend", { text: "무엇을 요청하시나요?" }), KINDS.map(function (k) { return h("label", { "class": "choice" }, h("input", { type: "radio", name: "kind", value: k[0] }), h("span", { text: k[1] })); })),
      field("name", "성명", { maxlength: "30", autocomplete: "name" }), field("tel", "연락처", { type: "tel", maxlength: "20", autocomplete: "tel" }),
      field("day", "원하는 날짜 (선택)", { type: "date" }), field("time", "원하는 시간 (선택)", { maxlength: "30", placeholder: "예: 평일 저녁" }), place,
      field("note", "짧게 남길 말씀 (선택) — 자세한 사정은 적지 마시고 만나서 말씀해 주세요", { rows: "3", maxlength: "200" }),
      h("dl", { "class": "consent" }, [["목적", "상담·심방·가정예배·기도 요청을 받고 연락드리기 위함"], ["항목", "성명, 연락처, 요청 종류, 원하는 날짜와 시간, 장소, 남기신 말씀"], ["보유", "요청하신 일을 마칠 때까지. 마친 뒤 지웁니다."], ["거부", "동의하지 않으실 수 있으며, 그러면 이 화면으로는 신청할 수 없습니다. 전화로 말씀해 주세요."]]
        .map(function (r) { return [h("dt", { text: r[0] }), h("dd", { text: r[1] })]; })),
      tick("c1", "[필수] 개인정보 수집·이용에 동의합니다."), tick("c2", "[필수·따로] 신앙에 관한 내용(민감정보) 처리에 동의합니다."));
    var status = h("p", { "class": "need", role: "status" }), preview = h("pre", { "class": "preview", hidden: true }), qr = h("div", { "class": "qr" }), copied = h("span", { "class": "copied", role: "status" });
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), small = ios || /Android/.test(ua);
    var sms = h("a", { "class": "btn big send", "data-sms": "1", text: "문자로 보내기" });
    var byMail = /^[^\s@]+@[^\s@]+$/.test(mail) ? h("a", { "class": "btn ghost send", "data-mail": "1", text: "이메일로 보내기" }) : null;
    var text = "";
    var copy = h("button", { type: "button", "class": "btn ghost send", text: "내용 복사", onclick: function () {
      if (!text) return;
      var at = edits, done = function () { if (edits === at) unsent(false); copied.textContent = "복사했습니다."; };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { copied.textContent = "복사하지 못했습니다. 아래 글을 길게 눌러 복사해 주세요."; });
      else copied.textContent = "아래 글을 길게 눌러 복사해 주세요.";
    } });
    var out = h("div", { "class": "sendbox" }, status, h("p", { "class": "btns" }, sms, byMail, copy, copied),
      h("p", { "class": "after", text: "보내신 뒤에는 목사님이 확인하고 전화드립니다." }),
      h("p", { "class": "after", text: "문자 단추가 반응하지 않으면 아래 내용을 복사해 " + phone + " 번호로 보내 주세요." }), preview, small ? null : qr,
      h("p", { "class": "urgent", text: "생명이 위급할 때는 119, 자살예방 상담전화 109로 바로 연락하세요." }));
    function data() {
      var el = form.elements, d = { kind: "" };
      ["name", "tel", "day", "time", "place", "note"].forEach(function (n) { d[n] = el[n].value; });
      [].forEach.call(form.querySelectorAll("input[name=kind]"), function (r) { if (r.checked) d.kind = r.value; });
      d.c1 = el.c1.checked; d.c2 = el.c2.checked;
      return d;
    }
    function update() {
      var d = data(), errs = check(d), ok = !errs.length && !ui.localView;
      place.hidden = !(d.kind === "visit" || d.kind === "home");
      text = ok ? message(d) : "";
      status.textContent = ui.localView ? "미리보기 화면이라 보내기 단추가 꺼져 있습니다." : ok ? "모두 채웠습니다. 아래 단추로 보내 주세요." : errs[0];
      status.className = "need" + (ok ? " ok" : "");
      preview.textContent = text; preview.hidden = !ok;
      var num = String(phone).replace(/[^\d+]/g, "");
      if (ok) sms.setAttribute("href", "sms:" + num + (ios ? "&" : "?") + "body=" + encodeURIComponent(text)); else sms.removeAttribute("href");
      if (byMail) { if (ok) byMail.setAttribute("href", "mailto:" + mail + "?subject=" + encodeURIComponent(text.split("\n")[0]) + "&body=" + encodeURIComponent(text)); else byMail.removeAttribute("href"); }
      [sms, byMail, copy].forEach(function (b) { if (b) { b.setAttribute("aria-disabled", String(!ok)); b.classList.toggle("off", !ok); } });
      qr.textContent = "";
      if (ok && !small && window.BDT_QR) {
        try { add(qr, [h("p", { text: "컴퓨터에서 보고 계시면 휴대전화 카메라로 아래 그림(QR)을 비추세요. 문자 작성 화면이 열립니다." }), window.BDT_QR.canvas(window.BDT_QR("SMSTO:" + num + ":" + text), 3)]); }
        catch (e) { add(qr, h("p", { "class": "err", text: "QR 그림을 만들지 못했습니다. 위 내용을 복사해 문자로 보내 주세요." })); }
      }
    }
    form.addEventListener("input", update); form.addEventListener("change", update);
    var appAt = 0, leftAt = 0, edits = 0;
    function unload(ev) { if (Date.now() - appAt > 2000) { ev.preventDefault(); ev.returnValue = ""; } }      /* not for the SMS, mail or phone app */
    function unsent(yes) { window[yes ? "addEventListener" : "removeEventListener"]("beforeunload", unload); }
    function typed() { return [].some.call(form.querySelectorAll("input,textarea"), function (el) { return el.type === "checkbox" || el.type === "radio" ? el.checked : el.value !== ""; }); }
    document.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest('a[href^="sms:"],a[href^="mailto:"],a[href^="tel:"]')) appAt = Date.now(); }, true);
    form.addEventListener("input", function () { edits++; unsent(typed()); });
    form.addEventListener("change", function () { edits++; unsent(typed()); });
    window.addEventListener("pagehide", function () { leftAt = Date.now(); });
    form.addEventListener("submit", function (ev) { ev.preventDefault(); });
    window.addEventListener("pageshow", function (ev) { if (ev.persisted && Date.now() - leftAt >= 600000) { form.reset(); copied.textContent = ""; unsent(false); update(); } });
    add(m, sect("목사님과 만나기", "ask", h("p", { text: "신앙의 고민, 심방, 가정예배, 기도가 필요할 때 언제든 요청해 주세요. 아래 내용을 적으면 휴대전화에 문자가 만들어집니다. 이 홈페이지에는 아무것도 저장되지 않습니다." }), form, out));
    update();
  };
})();
