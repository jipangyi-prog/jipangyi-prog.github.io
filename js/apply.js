/* Camp application (stage 1) and the consent of accepted applicants (stage 2).
   Nothing is stored or sent by these pages: the applicant sends the text from their own phone, by message or e-mail. */
(function () {
  "use strict";
  var LIMIT = 500, MAXPEOPLE = 15;
  function digits(t) { t = String(t || "").trim(); return /^[\d\- ]+$/.test(t) ? t.replace(/[\- ]/g, "") : ""; }
  function mobile(t) { return /^01[016789]\d{7,8}$/.test(digits(t)); }
  function landline(t) { return /^(02\d{7,8}|0(3[1-3]|4[1-4]|5[1-5]|6[1-4])\d{7,8})$/.test(digits(t)); }
  function realName(t) { return /[가-힣A-Za-z].*[가-힣A-Za-z]/.test(String(t || "")); }

  /* both checks return a list of [field, message]; empty list = may send */
  function check(d) {
    var e = [];
    function need(k, m) { if (!String(d[k] || "").trim()) e.push([k, m]); }
    if (!d.date || !d.cfg) e.push(["date", "접수 중인 캠프 날짜를 골라 주세요."]);
    need("name", "성명을 적어 주세요."); need("age", "나이를 적어 주세요."); need("region", "지역(시·군)을 적어 주세요.");
    need("tel", "연락처를 적어 주세요."); need("motive", "신청동기를 적어 주세요.");
    var age = Number(d.age);
    if (String(d.age || "").trim() && !(/^\d{1,3}$/.test(d.age) && age > 0 && age < 121)) e.push(["age", "나이는 숫자로 적어 주세요."]);
    if (String(d.tel || "").trim() && !mobile(d.tel)) e.push(["tel", "휴대전화 번호를 정확히 적어 주세요. 예: 010-1234-5678"]);
    if (String(d.name || "").trim() && !realName(d.name)) e.push(["name", "성명을 두 글자 이상으로 적어 주세요."]);
    if (Array.from(String(d.motive || "")).length > LIMIT) e.push(["motive", "신청동기는 500자까지입니다."]);
    var cfg = d.cfg || {};
    if (cfg.family) {
      var people = String(d.people === undefined ? "" : d.people).trim();
      if (!/^\d+$/.test(people) || Number(people) < 2) e.push(["people", d.campName + "는 가족 2명 이상입니다. 인원을 숫자로만 적어 주세요."]);
      else if (Number(people) > MAXPEOPLE) e.push(["people", MAXPEOPLE + "명이 넘으면 신청 전에 전화로 문의해 주세요."]);
      if (d.guardian !== "yes") e.push(["guardian", "보호자가 함께 와야 신청할 수 있습니다. (소년소녀가장은 전화로 따로 문의해 주세요.)"]);
    }
    if (cfg.church) { need("church", "출석 교회를 적어 주세요."); need("denom", "교단을 적어 주세요."); need("pastorName", "담임목사 성명을 적어 주세요."); }
    if (cfg.recLabel && !d.recommend) e.push(["recommend", cfg.recError || "이 항목에 표시해야 신청할 수 있습니다."]);
    if (cfg.eligLabel && !d.eligible) e.push(["eligible", "참가 자격 확인에 표시해 주세요."]);
    if (age > 0 && age < 14) {
      need("gname", "만 14세 미만은 법정대리인 성명이 필요합니다."); need("gtel", "법정대리인 연락처가 필요합니다.");
      if (String(d.gname || "").trim() && !realName(d.gname)) e.push(["gname", "법정대리인 성명을 두 글자 이상으로 적어 주세요."]);
      if (String(d.gtel || "").trim() && !mobile(d.gtel) && !landline(d.gtel)) e.push(["gtel", "법정대리인의 전화번호를 정확히 적어 주세요. 예: 010-1234-5678 또는 061-123-4567"]);
      if (!d.gconsent) e.push(["gconsent", "법정대리인의 동의가 필요합니다."]);
    }
    if (!d.c1) e.push(["c1", "개인정보 수집·이용에 동의해야 신청할 수 있습니다."]);
    if (!d.c2) e.push(["c2", "민감정보(신앙·교회) 처리에 동의해야 신청할 수 있습니다."]);
    return e;
  }
  function checkConsent(d) {
    var e = [], n = String(d.people === undefined ? "" : d.people).trim();
    if (!realName(d.name)) e.push(["name", "대표자 성명을 두 글자 이상으로 적어 주세요."]);
    if (!mobile(d.tel)) e.push(["tel", "휴대전화 번호를 정확히 적어 주세요. 예: 010-1234-5678"]);
    if (!d.date) e.push(["date", "캠프 날짜를 골라 주세요."]);
    if (!/^\d+$/.test(n) || Number(n) < 1 || Number(n) > MAXPEOPLE) e.push(["people", "인원(본인 포함)을 1~" + MAXPEOPLE + " 사이 숫자로 적어 주세요."]);
    if (!d.a) e.push(["a", "금연에 동의해야 참가할 수 있습니다."]);
    if (!d.b) e.push(["b", "아동 안전보호 의무에 동의해야 참가할 수 있습니다."]);
    if (!d.c) e.push(["c", "예배 참석에 동의해야 참가할 수 있습니다."]);
    /* d and e are optional consents: an answer is asked, but "no" never blocks */
    if (d.d !== "yes" && d.d !== "no") e.push(["d", "사진·영상 항목에서 '동의' 또는 '동의하지 않음'을 골라 주세요."]);
    if (d.e !== "yes" && d.e !== "no") e.push(["e", "명단 게시 항목에서 '동의' 또는 '동의하지 않음'을 골라 주세요."]);
    return e;
  }

  function message(d) {
    var cfg = d.cfg || {}, L = ["[" + d.campName + " 신청]", "캠프 날짜: " + d.dateLabel, "접수 마감: " + d.deadline,
      "성명: " + d.name.trim(), "나이: " + d.age, "지역: " + d.region.trim(), "연락처: " + d.tel.trim()];
    if (cfg.family) L.push("참가 인원: " + Number(d.people) + "명", "보호자 동반: 예");
    if (cfg.church) L.push("출석 교회: " + d.church.trim(), "교단: " + d.denom.trim(), "담임목사: " + d.pastorName.trim());
    if (cfg.recLabel && cfg.recLine) L.push(cfg.recLine);
    if (cfg.eligLabel && cfg.eligLine) L.push(cfg.eligLine);
    if (Number(d.age) < 14) L.push("법정대리인: " + d.gname.trim() + " / " + d.gtel.trim() + " (동의)");
    L.push("신청동기: " + d.motive.trim(), "개인정보 수집·이용 동의: 예", "민감정보 처리 동의: 예",
      "※ 1차 신청입니다. 전화상담 뒤 결정 여부를 알려 주세요.");
    return L.join("\n");
  }
  function consentMessage(d) {
    function yn(v) { return v === "yes" ? "동의" : "동의하지 않음"; }
    return ["[" + d.campName + " 사전 동의]", "캠프 날짜: " + d.dateLabel, "대표: " + d.name.trim(), "연락처: " + d.tel.trim(), "인원: " + Number(d.people) + "명",
      "금연: 동의", "아동 안전보호 의무: 동의", "예배 참석: 동의", "홍보용 사진·영상 촬영과 게시: " + yn(d.d), "확정자 명단 게시: " + yn(d.e)].join("\n");
  }
  function links(phone, text) {
    var n = String(phone).replace(/[^\d+]/g, "");
    return { ios: "sms:" + n + "&body=" + encodeURIComponent(text), android: "sms:" + n + "?body=" + encodeURIComponent(text) };
  }

  /* opened by double click the page is only a preview for the owner: its data is a copy, so nothing may be sent from it */
  var OFFLINE = "미리보기 화면이라 보내기 단추가 꺼져 있습니다.";
  function localNote(ui) { return ui.localView ? ui.h("p", { "class": "maychange filenote", text: "미리보기 화면입니다. 여기서는 신청을 보낼 수 없습니다. (자료 기준: " + ui.localView + ")" }) : null; }

  /* form helpers and the send box shared by the two pages */
  function kit(ui) {
    var h = ui.h, add = ui.add, f = ui.f, S = ui.site;
    var k = { phone: f("site", S, "phone"), mail: f("site", S, "email") };
    k.field = function (name, label, attrs) {
      var tag = attrs && attrs.rows ? "textarea" : "input", a = { name: name, id: "f-" + name }, x;
      if (tag === "input") a.type = "text";
      for (x in attrs || {}) a[x] = attrs[x];
      return h("p", { "class": "field", "data-field": name }, h("label", { "for": "f-" + name, text: label }), h(tag, a), h("span", { "class": "err" }));
    };
    k.tick = function (name, label, extra) {
      return h("div", { "class": "field tick", "data-field": name }, h("label", {}, h("input", { type: "checkbox", name: name }), h("span", { text: label })), extra || null, h("span", { "class": "err" }));
    };
    k.radio = function (name, value, label) { return h("label", { "class": "choice" }, h("input", { type: "radio", name: name, value: value }), h("span", { text: label })); };
    k.notice = function (rows) { return h("dl", { "class": "consent" }, rows.map(function (r) { return [h("dt", { text: r[0] }), h("dd", { text: r[1] })]; })); };
    /* opt: title, subject, word, closed(), check(d), message(d), extra(d), shape(d), after[], picker */
    k.wire = function (form, out, opt) {
      var phone = k.phone, mail = k.mail;
      var summary = h("p", { "class": "need", role: "status" });
      var bIos = h("a", { "class": "btn big send", "data-os": "ios", text: "문자로 " + opt.word });
      var bAnd = h("a", { "class": "btn big send", "data-os": "android", text: "문자로 " + opt.word });
      var bTel = h("a", { "class": "btn ghost", href: "tel:" + phone, text: "전화 문의" });
      var fallback = h("p", { "class": "after" });
      var bCopy = h("button", { type: "button", "class": "btn ghost send", text: "내용 복사" });
      var bMail = /^[^\s@]+@[^\s@]+$/.test(mail) ? h("a", { "class": "btn ghost send", "data-mail": "1", text: "이메일로 " + opt.word }) : null;
      var msg = h("span", { "class": "copied", role: "status" });
      var preview = h("pre", { "class": "preview" }), qr = h("div", { "class": "qr" });
      var ua = navigator.userAgent, isIos = /iPhone|iPad|iPod/.test(ua), isAnd = /Android/.test(ua), small = isIos || isAnd;
      add(out, [h("h3", { text: opt.title }), summary,
        h("p", { "class": "btns" }, isAnd ? bAnd : bIos, bMail, bCopy, bTel, msg),
        opt.after.map(function (t) { return h("p", { "class": "after", text: t }); }),
        fallback, preview, small ? null : qr]);
      function data() {
        var d = {};
        [].forEach.call(form.elements, function (el) {
          if (!el.name) return;
          if (el.type === "checkbox") d[el.name] = el.checked;
          else if (el.type === "radio") { if (el.checked) d[el.name] = el.value; }
          else d[el.name] = el.value;
        });
        if (opt.extra) opt.extra(d);
        return d;
      }
      var touched = {}, tried = false, cut = false;
      function update() {
        var d = data(), phone = k.phone = f("site", S, "phone"), mail = k.mail = f("site", S, "email"), closed = opt.closed();
        bTel.setAttribute("href", "tel:" + phone);
        fallback.textContent = "단추가 반응하지 않으면 아래 내용을 복사해 " + phone + " 번호로 문자를 보내" + (bMail ? "거나 " + mail + " 주소로 메일을 보내" : "") + " 주세요.";
        if (opt.shape) opt.shape(d);
        var counter = form.querySelector(".count");
        if (counter) {
          var n = Array.from(d.motive || "").length;
          cut = n > LIMIT || (cut && n === LIMIT);
          if (n > LIMIT) { form.elements.motive.value = Array.from(d.motive).slice(0, LIMIT).join(""); d.motive = form.elements.motive.value; n = LIMIT; }
          counter.textContent = n + " / " + LIMIT + "자";
        }
        if (ui.localView) closed = OFFLINE;
        var errs = opt.check(d), ok = !errs.length && !closed;
        [].forEach.call(form.querySelectorAll("[data-field]"), function (w) {
          var x = w.getAttribute("data-field"), hit = errs.filter(function (q) { return q[0] === x; })[0];
          var el = w.querySelector(":scope > .err");
          if (el) el.textContent = hit && (tried || touched[x]) ? hit[1] : x === "motive" && cut ? "500자까지만 적을 수 있습니다. 넘는 글자는 잘렸습니다." : "";
        });
        summary.textContent = closed ? closed : ok ? "모두 채웠습니다. 아래 단추로 보내 주세요." : "아직 " + errs.length + "가지가 남았습니다: " + errs[0][1];
        summary.className = "need" + (ok ? " ok" : "");
        var text = ok ? opt.message(d) : "", l = ok ? links(phone, text) : null;
        preview.textContent = text; preview.hidden = !ok;
        [[bIos, "ios"], [bAnd, "android"]].forEach(function (p) { if (ok) p[0].setAttribute("href", l[p[1]]); else p[0].removeAttribute("href"); });
        if (bMail) { if (ok) bMail.setAttribute("href", "mailto:" + mail + "?subject=" + encodeURIComponent(opt.subject) + "&body=" + encodeURIComponent(text)); else bMail.removeAttribute("href"); }
        [bIos, bAnd, bCopy, bMail].forEach(function (b) { if (b) { b.setAttribute("aria-disabled", String(!ok)); b.classList.toggle("off", !ok); } });
        out.setAttribute("data-ios", ok ? l.ios : ""); out.setAttribute("data-android", ok ? l.android : "");
        qr.textContent = "";
        if (ok && !small && window.BDT_QR) {
          try {
            var m = window.BDT_QR("SMSTO:" + String(phone).replace(/[^\d]/g, "") + ":" + text);
            add(qr, [h("p", { text: "PC에서 보고 계시면: 휴대전화 카메라로 아래 그림(QR)을 비추면 문자 작성 화면이 열립니다. 열리지 않으면 위 내용을 복사해 쓰세요." }), window.BDT_QR.canvas(m, 3)]);
          } catch (err) { add(qr, h("p", { "class": "err", text: "QR 그림을 만들지 못했습니다. 위 내용을 복사해 문자로 보내 주세요." })); }
        }
        return ok;
      }
      /* ---- camp dates: follow the clock and the schedule while the page stays open; typed text is never touched ---- */
      var p = opt.picker, sig = null, picked = null;
      var note = h("p", { "class": "maychange dropped", role: "alert" });
      p.box.parentNode.insertBefore(note, p.box.nextSibling);
      function radios() { return [].slice.call(p.box.querySelectorAll('input[name="date"]')); }
      function lost(old, cur) {
        var what = "고르셨던 캠프 날짜(" + old.label + ")";
        if (cur && cur.state === "취소") return what + "가 취소되었습니다. 다른 날짜를 골라 주세요.";
        if (cur && (cur.start !== old.start || cur.end !== old.end || cur.code !== old.code)) return what + "가 " + cur.label + "(으)로 바뀌었습니다. 확인하시고 다시 골라 주세요.";
        if (!cur) return what + (old.end < ui.today() ? "는 접수가 마감되었습니다." : "가 일정에서 빠졌습니다. 다른 날짜를 골라 주세요.");
        if (p.windowed && !cur.pick) return what + (cur.state.indexOf("접수 예정") >= 0 ? "는 접수 기간이 바뀌어 아직 신청할 수 없습니다." : "는 접수가 마감되었습니다. 마감일이 지나 보내지 않았습니다.");
        return "";
      }
      /* synchronous: recompute from the clock and the data held now. Returns { changed, gone } */
      function sync() {
        var all = ui.dates(), show = p.list(all), s = JSON.stringify([show, p.empty(all)]), changed = s !== sig, gone = "";
        /* the form is the truth: a choice that is no longer ticked is forgotten, never brought back */
        if (!radios().some(function (r) { return r.checked; })) picked = null;
        var cur = picked && all.filter(function (x) { return x.id === picked.id; })[0];
        if (picked) gone = lost(picked, cur);
        if (changed) {
          sig = s; p.box.textContent = "";
          add(p.box, [show.length ? show.map(function (d) { return k.radio("date", d.id, d.name + " · " + d.label); }) : h("p", { "class": "soon", text: p.empty(all) }), h("span", { "class": "err" })]);
        }
        if (gone) { picked = null; note.textContent = gone; changed = true; } else if (picked) picked = cur;
        radios().forEach(function (r) { r.checked = !!picked && r.value === picked.id; });
        if (changed && p.picked) p.picked(picked);
        return { changed: changed, gone: gone };
      }
      function pick(id) {
        picked = ui.dates().filter(function (x) { return x.id === id; })[0] || null;
        radios().forEach(function (r) { r.checked = !!picked && r.value === id; });
        note.textContent = "";
        if (p.picked) p.picked(picked);
      }
      function follow() { if (sync().changed) update(); }
      function reload() { ui.refresh().then(function () { follow(); update(); }); }
      function guard(ev) {
        tried = true;
        var gone = sync().gone, ok = update();
        if (gone || !ok) { ev.preventDefault(); var w = gone ? note : form.querySelector(".err:not(:empty)"); if (w) w.scrollIntoView({ block: "center" }); return false; }
        return true;
      }
      var appAt = 0, leftAt = 0, edits = 0;
      function unload(ev) { if (Date.now() - appAt > 2000) { ev.preventDefault(); ev.returnValue = ""; } }      /* not for the SMS, mail or phone app */
      function unsent(yes) { window[yes ? "addEventListener" : "removeEventListener"]("beforeunload", unload); }
      function typed() { return [].some.call(form.querySelectorAll("input,textarea"), function (el) { return el.type === "checkbox" || el.type === "radio" ? el.checked : el.value !== ""; }); }
      document.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest('a[href^="sms:"],a[href^="mailto:"],a[href^="tel:"]')) appAt = Date.now(); }, true);
      form.addEventListener("input", function () { edits++; unsent(typed()); });
      form.addEventListener("change", function () { edits++; unsent(typed()); });
      window.addEventListener("pagehide", function () { leftAt = Date.now(); });
      [bIos, bAnd, bMail].forEach(function (b) { if (b) b.addEventListener("click", function (ev) { guard(ev); }); });
      bCopy.addEventListener("click", function (ev) { if (!guard(ev)) return; var at = edits; ui.copy(preview.textContent, msg).then(function (done) { if (done && edits === at) unsent(false); }); });
      form.addEventListener("submit", function (ev) { ev.preventDefault(); });
      form.addEventListener("input", function (ev) { if (ev.target.name) touched[ev.target.name] = true; update(); });
      form.addEventListener("change", function (ev) {
        if (ev.target.name) touched[ev.target.name] = true;
        var date = ev.target.name === "date";
        if (date) { pick(ev.target.value); sync(); }
        update();
        if (date) reload();
      });
      window.addEventListener("pageshow", function (ev) {
        if (!ev.persisted) return;
        if (Date.now() - leftAt >= 600000) { form.reset(); picked = null; tried = false; touched = {}; note.textContent = ""; msg.textContent = ""; if (p.picked) p.picked(null); unsent(false); }
        follow(); update(); reload();
      });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { follow(); reload(); } });
      /* the next Korea midnight: preview, QR and buttons change at once; the 15 s check stays for throttled tabs */
      (function midnight() {
        setTimeout(function () { follow(); midnight(); }, 86400000 - (Date.now() + 9 * 3600000) % 86400000 + 200);
      })();
      setInterval(follow, 15000);
      setInterval(reload, 300000);
      sync();
      return { update: update, pick: function (id) { pick(id); sync(); update(); } };
    };
    return k;
  }

  var ORDER = ["신청(문자·이메일)", "전화상담", "확인·평가", "약 2일 이내 휴대전화로 결정 안내", "사전 동의", "최종 확정(캠프 1주 전)"];

  window.BDT_APPLY = function (box, ui) {
    var h = ui.h, add = ui.add, f = ui.f, S = ui.site, k = kit(ui);
    var keep = f("site", S, "keepDays") || 30;
    function openOf(all) { return all.filter(function (d) { return d.pick; }); }
    function noneText(all) {
      var next = all.filter(function (d) { return d.state.indexOf("접수 예정") >= 0; }).sort(function (a, b) { return a.open.localeCompare(b.open); })[0];
      return "지금 접수 중인 캠프가 없어 보내기 단추를 잠시 꺼 두었습니다. " + (next ? "다음 접수는 " + ui.md(next.open) + "부터입니다(" + next.name + " " + next.label + ")." : "다음 일정이 정해지면 안내하겠습니다.");
    }
    var dateBox = h("div", { "class": "field", "data-field": "date" });
    var form = h("form", { "class": "apply", novalidate: true, autocomplete: "off" });
    var out = h("div", { "class": "sendbox" });
    var famBox = h("fieldset", { "data-need": "family" }, h("legend", { text: "가족 참가" }),
      k.field("people", "함께 오는 인원(본인 포함, 2명 이상)", { inputmode: "numeric" }),
      h("div", { "class": "field", "data-field": "guardian" }, h("span", { text: "보호자가 함께 옵니까?" }), k.radio("guardian", "yes", "예"), k.radio("guardian", "no", "아니오"), h("span", { "class": "err" })));
    var healBox = h("fieldset", { "data-need": "church" }, h("legend", { text: "교회 확인" }),
      k.field("church", "출석 교회"), k.field("denom", "교단"), k.field("pastorName", "담임목사 성명"),
      );
    var ticks = h("div", {}, k.tick("recommend", ""), k.tick("eligible", ""));
    function campRow(code) { return ui.camps.filter(function (x) { return f("camps", x, "code") === code; })[0]; }
    function extraText(list) { return list.filter(Boolean).map(function (t) { return ", " + t; }).join(""); }
    var minor = h("fieldset", { "data-minor": "1", hidden: true }, h("legend", { text: "만 14세 미만 — 법정대리인" }),
      k.field("gname", "법정대리인 성명"), k.field("gtel", "법정대리인 연락처", { inputmode: "tel" }),
      k.tick("gconsent", "법정대리인으로서 아동의 개인정보 수집·이용과 캠프 신청에 동의합니다."));
    add(box, [localNote(ui), h("h2", { text: "신청부터 확정까지" }), h("ol", { "class": "steps" }, ORDER.map(function (t, i) { return h("li", {}, h("b", { text: String(i + 1) }), h("span", { text: t })); })),
      h("p", { "class": "after nextstage", text: "참가가 결정되신 분께는 금연, 아동 안전보호 의무, 예배 참석에 대한 동의를 받습니다. 홍보용 사진·영상 촬영과 제공, 확정자 명단 게시는 동의 여부를 여쭙고, 동의하지 않아도 참가하실 수 있습니다." }),
      h("p", { "class": "maychange", text: ui.mayChange })]);
    add(form, [
      h("fieldset", {}, h("legend", { text: "① 캠프 날짜 고르기" }), dateBox, h("div", { "class": "cond" })),
      h("fieldset", {}, h("legend", { text: "② 신청하는 분" }), k.field("name", "성명"), k.field("age", "나이", { inputmode: "numeric", maxlength: "3" }),
        k.field("region", "지역(시·군까지만)"), k.field("tel", "연락처(휴대전화)", { inputmode: "tel" })),
      famBox, healBox, ticks, minor,
      h("fieldset", {}, h("legend", { text: "③ 신청동기 (500자까지)" }), k.field("motive", "신청동기", { rows: "6" }), h("span", { "class": "count", text: "0 / " + LIMIT + "자" })),
      h("fieldset", {}, h("legend", { text: "④ 동의 (하나씩 직접 표시해 주세요)" }),
        k.tick("c1", "[필수] 개인정보 수집·이용에 동의합니다.", k.notice([["목적", "캠프 신청 접수, 전화상담, 확인·평가와 결정 안내"], ["항목", "캠프 날짜, 성명, 나이, 지역, 연락처, 신청동기" + extraText(ui.camps.map(function (c) { return f("camps", c, "collect"); }))], ["보유 기간", "캠프가 끝난 뒤 " + keep + "일까지"], ["거부 권리", "동의를 거부할 수 있습니다. 거부하면 신청을 받을 수 없습니다."]])),
        k.tick("c2", "[필수·따로] 민감정보(신앙·교회에 관한 내용) 처리에 동의합니다.", k.notice([["목적", "참가 대상 확인과 상담"], ["항목", "신청동기 등에 적은 신앙 관련 내용" + extraText(ui.camps.map(function (c) { return f("camps", c, "sensitive"); }))], ["보유 기간", "캠프가 끝난 뒤 " + keep + "일까지"], ["거부 권리", "거부할 수 있습니다. 거부하면 신청을 받을 수 없습니다."]]))),
      out]);
    add(box, form);
    function chosen(id) { return ui.dates().filter(function (x) { return x.id === id; })[0]; }
    function condition(d) {
      var el = form.querySelector(".cond");
      el.textContent = "";
      var c = d && ui.camps.filter(function (x) { return f("camps", x, "code") === d.code; })[0];
      if (!c) return;
      add(el, [h("h4", { text: "꼭 읽어 주세요" }), h("p", { text: "대상: " + f("camps", c, "target") }), h("p", { text: "참가비: " + f("camps", c, "fee") }),
        String(f("camps", c, "conditions") + "\n" + f("camps", c, "banned")).split("\n").filter(Boolean).map(function (t) { return h("p", { text: t }); })]);
    }
    var wired = k.wire(form, out, {
      title: "⑤ 보내기", subject: "캠프 신청", word: "신청", closed: function () { return openOf(ui.dates()).length ? "" : "위 안내의 접수 시작일부터 보내실 수 있습니다."; }, check: check, message: message,
      picker: { box: dateBox, windowed: true, list: openOf, empty: noneText, picked: condition },
      after: ["아직 신청된 것이 아닙니다. 단추를 눌러 열리는 화면에서 '보내기'를 눌러야 전달됩니다. 받은 뒤 전화를 드립니다."],
      extra: function (d) { var x = chosen(d.date); if (x) { d.camp = x.code; d.campName = x.name; var c = campRow(x.code) || {}; d.cfg = { family: f("camps", c, "family"), church: f("camps", c, "church"), recLabel: f("camps", c, "recLabel"), recError: f("camps", c, "recError"), recLine: f("camps", c, "recLine"), eligLabel: f("camps", c, "eligLabel"), eligLine: f("camps", c, "eligLine") }; d.dateLabel = x.label; d.deadline = x.close.slice(0, 4) + "년 " + ui.md(x.close); } },
      shape: function (d) {
        var cfg = d.cfg || {};
        famBox.hidden = !cfg.family; healBox.hidden = !cfg.church;
        [["recommend", cfg.recLabel], ["eligible", cfg.eligLabel]].forEach(function (t) { var w = ticks.querySelector('[data-field="' + t[0] + '"]'); w.hidden = !t[1]; w.querySelector("label span").textContent = t[1] || ""; });
        minor.hidden = !(Number(d.age) > 0 && Number(d.age) < 14); }
    });
    var pre = location.hash.slice(1), first = openOf(ui.dates()).filter(function (d) { return d.code === pre; })[0];
    if (first) wired.pick(first.id); else wired.update();
  };

  window.BDT_CONSENT = function (box, ui) {
    var h = ui.h, add = ui.add, f = ui.f, S = ui.site, k = kit(ui);
    var keep = f("site", S, "keepDays") || 30;
    function offered(all) { return all.filter(function (d) { return d.state !== "취소"; }); }
    var dateBox = h("div", { "class": "field", "data-field": "date" });
    var form = h("form", { "class": "apply", novalidate: true, autocomplete: "off" });
    var out = h("div", { "class": "sendbox" });
    function choose(name, title, rows) {
      return h("div", { "class": "field", "data-field": name }, h("b", { text: title }), k.notice(rows), k.radio(name, "yes", "동의"), k.radio(name, "no", "동의하지 않음"), h("span", { "class": "err" }));
    }
    add(box, [localNote(ui), h("p", { "class": "after", text: "참가 결정 안내를 받으신 대표자께서 작성해 주세요. 함께 오시는 분도 각자(어린이는 법정대리인) 동의하셔야 합니다." }),
      h("p", {}, h("a", { href: "forms/consent.pdf", text: "인쇄해서 쓰는 사전 동의서 (PDF)" })),
      h("p", { "class": "maychange", text: ui.mayChange })]);
    add(form, [
      h("fieldset", {}, h("legend", { text: "① 대표자와 캠프" }), k.field("name", "대표자 성명"), k.field("tel", "연락처(휴대전화)", { inputmode: "tel" }),
        dateBox,
        k.field("people", "인원(본인 포함)", { inputmode: "numeric" })),
      h("fieldset", {}, h("legend", { text: "② 참가 약속 (하나씩 직접 표시해 주세요)" }),
        k.tick("a", "[참가 약속] 금연: 캠프 동안 담배를 피우지 않겠습니다."),
        k.tick("b", "[참가 약속] 아동 안전보호 의무: 어린이를 보호자 눈길 안에 두고, 안전 안내를 따르겠습니다."),
        k.tick("c", "[참가 약속] 예배 참석: 캠프의 예배에 참석하겠습니다.")),
      h("fieldset", {}, h("legend", { text: "③ 선택 동의 (동의하지 않아도 참가할 수 있습니다)" }),
        choose("d", "홍보용 사진·영상 촬영과 제공(게시)", [["목적", "번덕뜰캠프를 알리고 소식을 전하기 위함"], ["항목", "캠프에서 찍은 얼굴·모습이 담긴 사진과 영상, 그 안의 목소리"], ["쓰는 곳", "번덕뜰교회 홈페이지(캠프 소식)와 유튜브 번덕살렘TV"], ["보유 기간", "동의를 철회하실 때까지"], ["거부·철회", "거부할 수 있고 언제든 철회할 수 있습니다. 거부해도 참가에는 아무 불이익이 없습니다."], ["어린이·함께 오는 분", "어린이는 법정대리인이, 다른 어른은 본인이 동의해야 합니다. 동의하지 않은 분은 촬영·게시에서 빼 드립니다."]]),
        choose("e", "확정자 명단 게시 (대표자의 가린 이름 외 O명)", [["목적", "참가가 확정된 것을 알리기 위함"], ["항목", "가린 이름(김○○), 함께 오는 인원수, 캠프 이름과 날짜"], ["보유 기간", "캠프가 끝난 뒤 " + (f("site", S, "hideDays") || 0) + "일까지 화면에 보이고, 받은 동의는 " + keep + "일 뒤 지웁니다."], ["거부 권리", "거부할 수 있습니다. 거부해도 참가에는 아무 불이익이 없습니다."], ["알아 둘 점", "화면에서는 기간이 지나면 바로 사라지고, 파일에서는 관리자가 지울 때 없어지며, 변경 기록에는 가린 이름이 남을 수 있습니다. 명단에 실리면 캠프 참가 사실로 신앙이 짐작될 수 있습니다."]])),
      out]);
    add(box, form);
    var wired = k.wire(form, out, {
      title: "④ 보내기", subject: "캠프 사전 동의", word: "보내기", check: checkConsent, message: consentMessage, closed: function () { return offered(ui.dates()).length ? "" : "예정된 캠프가 없습니다. 전화로 문의해 주세요."; },
      picker: { box: dateBox, windowed: false, list: offered, empty: function () { return "예정된 캠프가 없습니다."; } },
      after: ["단추를 눌러 열리는 화면에서 '보내기'를 눌러야 전달됩니다. 최종 확정은 캠프 1주 전에 합니다."],
      extra: function (d) { var x = offered(ui.dates()).filter(function (q) { return q.id === d.date; })[0]; if (x) { d.campName = x.name; d.dateLabel = x.label; } }
    });
    wired.update();
  };
  window.BDT_APPLY_TEST = { check: check, message: message, links: links, checkConsent: checkConsent, consentMessage: consentMessage };
})();
