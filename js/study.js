/* 주간 성경공부(설교말씀 중심). The study parts of the bulletin are shown word for word (data/weeks.json, written by the
   bulletin builder); around them a step guide with general directions only. Notes and ticks stay in this browser. */
(function () {
  "use strict";
  window.BDT_PAGES = window.BDT_PAGES || {};
  var NAME = "주간 성경공부(설교말씀 중심)";

  window.BDT_PAGES.study = function (m, ui) {
    var h = ui.h, add = ui.add, sect = ui.sect, view = ui.weekView(), base = ui.bulletinBase();
    add(m, ui.head(NAME, "study"));
    if (!view) {
      add(m, sect("", null, h("p", { text: "이번 주 공부 자료를 아직 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요." }),
        base ? h("p", { "class": "btns" }, ui.A(base, { "class": "btn", text: "주보에서 보기" })) : null));
      return;
    }
    var tabs = [{ key: "now", label: "이번 주", b: view.cur }, { key: "last", label: "지난 주", b: view.last[0] || null }];
    if (view.next.length) tabs.unshift({ key: "next", label: "다음 주일", b: view.next[view.next.length - 1] });
    if (window.BDT_BIBLE) window.BDT_BIBLE.box(ui);
    if (view.old) tabs.push({ key: "old", label: "가장 최근", b: view.old });
    var wanted = location.hash.slice(1), bar = h("div", { "class": "tabs own", role: "tablist" }), body = h("div", { "class": "studybody" });
    var first = tabs.filter(function (t) { return t.b && (t.b.date === wanted); })[0] || tabs.filter(function (t) { return t.b && t.key !== "next"; })[0] || tabs.filter(function (t) { return t.b; })[0] || tabs[0];
    function show(t) {
      [].forEach.call(bar.children, function (x, i) { x.setAttribute("aria-selected", String(tabs[i] === t)); });
      body.textContent = "";
      if (!t.b) add(body, sect("", null, h("p", { text: t.label + " 주보가 아직 올라오지 않았습니다. 다른 주를 골라 주세요." })));
      else week(body, t.b, ui, base);
    }
    tabs.forEach(function (t) { add(bar, h("button", { type: "button", role: "tab", "class": "tab", text: t.label + (t.b ? " · " + ui.md(t.b.date) : ""), onclick: function () { show(t); } })); });
    add(m, [h("div", { "class": "wrap" }, h("p", { "class": "lead", text: "누구나 로그인 없이 함께 공부할 수 있습니다. 적은 글과 표시는 이 휴대전화(브라우저)에만 남고 어디로도 보내지 않습니다." }), bar), body]);
    show(first);
  };

  /* ---------- this browser only ---------- */
  var mem = {}, lost = false;                      /* what was written on this visit stays here even when the browser refuses it */
  function load(k) { if (k in mem) return mem[k]; try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function save(k, v) {
    mem[k] = v;
    try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { warn(); }
  }
  function canStore() { try { localStorage.setItem("bdt:probe", "1"); localStorage.removeItem("bdt:probe"); return true; } catch (e) { return false; } }
  function warn() { lost = true; [].forEach.call(document.querySelectorAll(".nostore"), function (e) { e.hidden = false; }); }

  /* everything written and ticked on the week that is open, as plain text */
  function records(body, b, ui) {
    var out = [], seen = {};
    [].forEach.call(body.querySelectorAll("textarea[data-note-key]"), function (a) { if (a.value.trim()) out.push("[" + a.getAttribute("aria-label") + "]\n" + a.value.trim()); });
    var ticks = [];
    [].forEach.call(body.querySelectorAll("input[data-tick]"), function (x) {
      var k = x.getAttribute("data-tick"), box = x.closest("label,li,tr,p");
      if (x.checked && !seen[k]) { seen[k] = true; ticks.push("- " + (box ? box.textContent.replace(/\s+/g, " ").trim() : k)); }
    });
    if (ticks.length) out.push("[표시한 것]\n" + ticks.join("\n"));
    return out.length ? "번덕뜰교회 주간 성경공부 · " + ui.md(b.date) + " " + b.title + "\n\n" + out.join("\n\n") + "\n" : "";
  }
  function keepOwn(body, b, ui) {
    var h = ui.h, said = h("span", { "class": "copied", role: "status" });
    var shown = h("textarea", { "class": "own exported", rows: "8", readonly: true, hidden: true, "aria-label": "내 기록 전체" });
    function text() { var t = records(body, b, ui); said.textContent = t ? "" : "적은 기록이 아직 없습니다."; return t; }
    function byHand(t) { shown.value = t; shown.hidden = false; shown.focus(); shown.select(); said.textContent = "아래 글을 길게 눌러 복사해 주세요."; }
    var copy = h("button", { type: "button", "class": "btn ghost rec-copy", text: "내 기록 복사", onclick: function () {
      var t = text();
      if (!t) return;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { said.textContent = "복사했습니다."; }, function () { byHand(t); }); else byHand(t);
    } });
    var file = h("button", { type: "button", "class": "btn ghost rec-file", text: "파일로 저장", onclick: function () {
      var t = text();
      if (!t) return;
      var url = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/plain" }));
      var a = h("a", { href: url, download: "번덕뜰 성경공부 기록 " + b.date + ".txt" });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } });
    return h("div", { "class": "own records" }, h("p", { "class": "nostore", role: "alert", hidden: !lost && canStore(),
      text: "이 브라우저에서는 적은 글이 저장되지 않습니다 (사생활 보호 창, 저장 차단, 저장 공간 가득). 화면을 닫기 전에 아래 단추로 복사하거나 파일로 저장해 주세요." }),
      h("p", { "class": "btns" }, copy, file, said), shown);
  }

  /* ---------- the bulletin's own parts: rebuilt element by element, nothing added to or taken from their words ---------- */
  var TAGS = "SECTION DIV P SPAN STRONG B EM I H2 H3 H4 H5 OL UL LI DL DT DD FIGURE BLOCKQUOTE FIGCAPTION DETAILS SUMMARY SUP SUB BR HR TABLE THEAD TBODY TR TH TD LABEL SMALL MARK FOOTER CITE".split(" ");
  var AS = { H1: "H3", NAV: "DIV", HEADER: "DIV", ARTICLE: "DIV", ASIDE: "DIV" };
  function copy(node, ctx) {
    var h = ctx.ui.h, el, i;
    if (node.nodeType === 3) return document.createTextNode(node.nodeValue);
    if (node.nodeType !== 1) return null;
    var tag = node.tagName, cls = (node.getAttribute("class") || "").split(/\s+/).filter(Boolean).map(function (c) { return "bd-" + c; }).join(" ");
    if (tag === "INPUT") {
      if (node.getAttribute("type") !== "checkbox") return null;
      var ck = "bdt:study:" + ctx.date + ":" + node.getAttribute("data-check") + ":" + node.getAttribute("data-id");
      el = h("input", { type: "checkbox", "data-tick": ck }); el.checked = load(ck) === "1";
      el.addEventListener("change", function () {             /* the same day can be ticked in the list and under its chapter */
        save(ck, el.checked ? "1" : "");
        [].forEach.call(document.querySelectorAll("input[data-tick='" + ck + "']"), function (x) { x.checked = el.checked; });
        ctx.progress();
      });
      return el;
    }
    if (tag === "TEXTAREA") return note(ctx, "b:" + (node.getAttribute("data-note") || ctx.n++), node.getAttribute("placeholder") || "", "");
    if (tag === "BUTTON") {
      if ((node.getAttribute("class") || "").split(/\s+/).indexOf("ans") < 0) return null;
      el = h("button", { type: "button", "class": "bd-ans", "aria-pressed": "false" });
      el.addEventListener("click", function () { el.setAttribute("aria-pressed", String(el.getAttribute("aria-pressed") !== "true")); });
    } else if (tag === "A") {
      var href = node.getAttribute("href") || "";
      if (href.charAt(0) === "#") {
        el = h("a", { href: href, "class": cls });
        el.addEventListener("click", function (ev) { ev.preventDefault(); var t = document.getElementById("bd-" + href.slice(1)); if (t) t.scrollIntoView(); });
      } else {
        var full = absolute(href, ctx.base);
        el = full ? h("a", { href: full, target: "_blank", rel: "noopener", "class": cls }) : h("span", { "class": cls });
      }
    } else if (tag === "IMG") {
      var s = absolute(node.getAttribute("src") || "", ctx.base);
      return s ? h("img", { src: s, alt: node.getAttribute("alt") || "", loading: "lazy", "class": cls }) : null;
    } else {
      tag = AS[tag] || tag;
      if (TAGS.indexOf(tag) < 0) return null;
      el = h(tag.toLowerCase(), { "class": cls || null });
      ["colspan", "rowspan"].forEach(function (a) { if (node.getAttribute(a)) el.setAttribute(a, node.getAttribute(a)); });
    }
    if (node.id) el.id = "bd-" + node.id;
    ["data-bar", "data-total"].forEach(function (a) { if (node.getAttribute(a)) el.setAttribute(a, node.getAttribute(a)); });
    for (i = 0; i < node.childNodes.length; i++) { var c = copy(node.childNodes[i], ctx); if (c) el.appendChild(c); }
    return el;
  }
  function absolute(u, base) {
    if (/^https:\/\//.test(u)) return u;
    return base && /^[^\s:?#][^\s:]*$/.test(u) && u.indexOf("..") < 0 ? base + u : "";
  }
  function part(ctx, html) {
    var box = ctx.ui.h("div", { "class": "bdpart" }), doc = new DOMParser().parseFromString("<body>" + String(html || "") + "</body>", "text/html");
    [].forEach.call(doc.body.childNodes, function (n) { var c = copy(n, ctx); if (c) box.appendChild(c); });
    return box;
  }
  function note(ctx, key, hint, label) {
    var h = ctx.ui.h, k = "bdt:note:" + ctx.date + ":" + key, area = h("textarea", { rows: "3", maxlength: "1000", "data-note-key": k, placeholder: hint || "여기에 적어 보세요 (이 휴대전화에만 저장)", "aria-label": label || "나의 기록" });
    area.value = load(k);
    area.addEventListener("input", function () { save(k, area.value); });
    return h("span", { "class": "mynote own" }, area);
  }

  /* into our own Bible (bible.js) when it is switched on; the words stay as the bulletin has them */
  function bibleLink(ui, ref) {
    var B = window.BDT_BIBLE, p = ui.bibleOn && B ? B.place(String(ref).replace(/[~\-–]\d+$/, "")) : null;
    return p ? ui.A(B.href(p), { text: ref }) : ref;
  }
  function readLinks(ui, text) { return ui.bibleOn && window.BDT_BIBLE ? window.BDT_BIBLE.linked(text, ui) : text; }

  /* our Bible switched off: the references stay plain words and one link leads to the official reading site */
  function outsideBible(ui) {
    var B = window.BDT_BIBLE;
    return ui.bibleOn || !B ? null : ui.h("p", { "class": "btns own" }, ui.A(B.outside, { "class": "btn ghost", target: "_blank", rel: "noopener", text: "온라인 성경 읽기" }));
  }

  /* ---------- one week ---------- */
  function week(body, b, ui, base) {
    var h = ui.h, add = ui.add, sect = ui.sect;
    var ctx = { ui: ui, date: b.date, base: ui.bulletinFor(b), n: 0, progress: function () {} };
    var sermon = part(ctx, b.html.sermon), study = part(ctx, b.html.study), verses = part(ctx, b.html.bible), reading = part(ctx, b.html.reading);
    var questions = questionCards(ctx, study);
    add(body, sect("", "wk", h("div", { "class": "sheethead" }, h("span", { text: "번덕뜰교회 · 성경공부 문제지 · 이름: ______________" })), h("p", { "class": "where", text: ui.md(b.date) + " " + b.name + " " + b.issue }), h("h2", { text: b.title }), h("p", { text: b.ref }),
      h("p", { "class": "btns own" }, h("button", { type: "button", "class": "btn ghost", text: "인쇄하기", onclick: function () { window.print(); } }),
        h("button", { type: "button", "class": "btn ghost print-q", text: "문제지 인쇄", onclick: function () { printSheet(ui); } }),
        h("button", { type: "button", "class": "btn ghost", text: "내 기록 지우기", onclick: function () { wipe(b, body, ui, base); } })), keepOwn(body, b, ui)));
    add(body, sect("이번 주 공부 순서", "plan", dayPlan(b, ui, questions)));
    add(body, sect("1. 본문 읽기", "step1", h("p", { "class": "guide", text: "본문을 천천히 두 번 읽어 보세요. 마음에 남는 말씀에 잠시 머무르세요." }),
      (b.passages || []).map(function (p) { return h("blockquote", { "class": "passage" }, h("p", { text: p.verses.map(function (v) { return (p.verses.length > 1 ? v[0] + " " : "") + v[1]; }).join(" ") }), h("cite", {}, bibleLink(ui, p.ref))); })));
    add(body, sect("2. 설교 요약과 한 문장", "step2", b.sentence ? h("p", { "class": "sentence", text: b.sentence }) : null, sermon));
    add(body, sect("3. 질문으로 살피기", "step3", h("p", { "class": "guide", text: "먼저 질문에 스스로 답해 본 뒤에 말씀과 풀이를 열어 보세요." }), outsideBible(ui), verses, study));
    add(body, sect("4. 내 삶에 적용", "step4", h("p", { "class": "guide", text: "오늘 말씀을 따라 이번 주에 실천할 한 가지를 정해 적어 보세요." }), note(ctx, "apply", "", "내 삶에 적용")));
    add(body, sect("5. 기도", "step5", h("p", { "class": "guide", text: "읽은 말씀을 가지고 감사하고, 돌이키고, 구하며 기도하세요. 기도 제목을 적어 두어도 좋습니다." }), note(ctx, "pray", "", "기도")));
    add(body, sect("6. 함께 나누기 (가정·소그룹, 약 40분)", "step6", h("table", { "class": "times" }, h("tbody", {}, [["2분", "시작하는 기도"], ["8분", "본문을 돌아가며 읽기"], ["5분", "한 문장을 읽고 느낀 점 말하기"], ["20분", "질문을 함께 살피기 (먼저 각자 답하고, 그다음 풀이 보기)"], ["5분", "적용할 것을 나누고 서로를 위해 기도하기"]]
      .map(function (r) { return h("tr", {}, h("th", { scope: "row", text: r[0] }), h("td", { text: r[1] })); })))));
    if (b.html.reading) add(body, sect("성경 통독", "reading", reading));
    ctx.progress = function () {
      [].forEach.call(body.querySelectorAll("[data-bar]"), function (bar) {
        var seen = {};
        [].forEach.call(body.querySelectorAll("input[data-tick*=':" + bar.getAttribute("data-bar") + ":']"), function (x) { seen[x.getAttribute("data-tick")] = x.checked; });
        var done = Object.keys(seen).filter(function (k) { return seen[k]; }).length, total = Number(bar.getAttribute("data-total")) || Object.keys(seen).length;
        var fill = bar.querySelector(".bd-rp-bar span"), txt = bar.querySelector(".bd-rp-txt"), pct = total ? Math.round(done / total * 100) : 0;
        if (fill) fill.style.width = pct + "%";
        if (txt) txt.textContent = "읽은 날 " + done + " / " + total + " (" + pct + "%)";
      });
    };
    ctx.progress();
    if (ui.bibleOn && window.BDT_BIBLE) window.BDT_BIBLE.mark(body);       /* every reference in the bulletin's words opens the window */
  }
  /* each 함께 배우기 question: the question first, a note field, then a button that opens the verses and the explanation */
  function questionCards(ctx, study) {
    var h = ctx.ui.h, cards = [].slice.call(study.querySelectorAll("details"));
    cards.forEach(function (d, i) {
      var q = d.querySelector("summary"), card = h("div", { "class": "q", id: "q-" + (i + 1) }), more = h("div", { "class": "more", hidden: true });
      var open = h("button", { type: "button", "class": "btn ghost own", text: "말씀과 풀이 보기", "aria-expanded": "false", onclick: function () {
        more.hidden = !more.hidden; open.setAttribute("aria-expanded", String(!more.hidden)); } });
      while (q.nextSibling) more.appendChild(q.nextSibling);
      var title = h("p", { "class": "qq" });
      while (q.firstChild) title.appendChild(q.firstChild);
      [title, note(ctx, "q" + (i + 1), "먼저 내 답을 적어 보세요", "질문 " + (i + 1) + " 나의 답"), open, more].forEach(function (x) { card.appendChild(x); });
      d.parentNode.replaceChild(card, d);
    });
    return cards.length;
  }
  /* which reading and which question on which day, from what the bulletin already has */
  function dayPlan(b, ui, n) {
    var h = ui.h, days = [], d = b.date, end = ui.addDays(b.date, 6 - new Date(b.date + "T00:00:00Z").getUTCDay());
    while (d <= end) { days.push(d); d = ui.addDays(d, 1); }
    var reads = {};
    (b.days || []).forEach(function (x) { if (x.date >= b.date && x.date <= end) reads[x.date] = x.label; });
    var each = days.map(function () { return []; });
    for (var i = 0; i < n; i++) each[Math.floor(i * days.length / n)].push(i + 1);
    return h("table", { "class": "times plan" }, h("thead", {}, h("tr", {}, ["날", "읽기", "질문"].map(function (t) { return h("th", { scope: "col", text: t }); }))),
      h("tbody", {}, days.map(function (x, k) {
        return h("tr", {}, h("th", { scope: "row", text: ui.md(x) }), h("td", {}, reads[x] ? readLinks(ui, reads[x]) : "본문 다시 읽기"),
          h("td", {}, each[k].map(function (q) { return h("button", { type: "button", "class": "textbtn own", text: q + "번", onclick: function () { var t = document.getElementById("q-" + q); if (t) t.scrollIntoView(); } }); })));
      })));
  }
  /* the question sheet: every question with its verses, ruled room to answer, and no explanation or summary */
  function printSheet(ui) {
    var done = function () { document.body.classList.remove("print-sheet", "refs-only"); window.removeEventListener("afterprint", done); };
    document.body.classList.add("print-sheet");
    if (!ui.bibleOn) document.body.classList.add("refs-only");      /* Bible off: the sheet carries the references only */
    window.addEventListener("afterprint", done);
    var head = document.querySelector(".sheethead"), logo = head && head.querySelector("img");
    if (!head || logo) return window.print();
    logo = new Image();                       /* the logo joins the page only for the sheet: on screen it is in the header already */
    logo.alt = "";
    logo.onload = logo.onerror = function () { window.print(); };
    logo.src = "img/logo.svg";
    head.insertBefore(logo, head.firstChild);
  }
  function wipe(b, body, ui, base) {
    if (!window.confirm("이 주에 내가 적은 글과 표시를 모두 지울까요?")) return;
    Object.keys(mem).forEach(function (k) { if (k.indexOf("bdt:note:" + b.date + ":") === 0 || k.indexOf("bdt:study:" + b.date + ":") === 0) delete mem[k]; });
    try {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf("bdt:note:" + b.date + ":") === 0 || k.indexOf("bdt:study:" + b.date + ":") === 0) localStorage.removeItem(k); });
    } catch (e) { /* nothing was kept */ }
    body.textContent = ""; week(body, b, ui, base);
  }
})();
