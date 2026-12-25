/* 신학공부: the Shorter and Larger Catechism (js/catechism.js) as reading, files and three kinds of practice.
   Progress stays in this browser only; nothing is sent anywhere, nobody is ranked. */
(function () {
  "use strict";
  window.BDT_PAGES = window.BDT_PAGES || {};
  var NAME = { sc: "소요리문답", lc: "대요리문답" };
  var KINDS = [["think", "읽고 답하기"], ["pick", "넷 중 고르기"], ["blank", "빈칸 채우기"]];

  var mem = {};
  function load(k) { if (k in mem) return mem[k]; try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function save(k, v) { mem[k] = v; try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* kept for this visit */ } }
  function mark(kind, n) { return load("bdt:cat:" + kind + ":" + n); }          /* "1" known, "0" again */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* the same three questions all day, others tomorrow */
  function daily(day, total) {
    var seed = 0, out = [], i;
    for (i = 0; i < day.length; i++) seed = (seed * 31 + day.charCodeAt(i)) % 2147483647;
    while (out.length < 3) { seed = (seed * 48271 + 11) % 2147483647; var n = seed % total + 1; if (out.indexOf(n) < 0) out.push(n); }
    return out;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function squeeze(t) { return String(t).replace(/\s+/g, ""); }

  window.BDT_PAGES.theology = function (m, ui) {
    var h = ui.h, add = ui.add, sect = ui.sect, D = window.BDT_CAT, B = window.BDT_BIBLE;
    add(m, ui.head("신학공부"));
    if (B) B.box(ui);
    if (!D) { add(m, sect("", null, h("p", { role: "alert", text: "공부 자료를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요." }))); return; }
    var by = {};
    ["sc", "lc"].forEach(function (k) { by[k] = {}; D.list[k].forEach(function (x) { by[k][x.n] = x; }); });
    var kind = load("bdt:cat:book") === "lc" ? "lc" : "sc";

    var files = h("p", { "class": "btns own catfiles" }, ["sc", "lc"].map(function (k) {
      return [["", " PDF 받기"], ["_문제지", " 문제지 받기"]].map(function (v) {
        return ui.A("catechism/" + encodeURIComponent(NAME[k] + v[0]) + ".pdf", { "class": "btn ghost", download: NAME[k] + v[0] + ".pdf", text: NAME[k] + v[1] });
      });
    }));
    var bar = h("div", { "class": "tabs own", role: "tablist" }), body = h("div", { "class": "catbody" });
    add(m, h("section", { "class": "wrap block" }, h("h2", { text: "교리공부" }), h("h3", { text: "웨스트민스터 소요리문답 & 대요리문답" }), ui.catMark ? h("p", { "class": "catmark", text: D.mark }) : null,
      h("p", { "class": "lead", text: "웨스트민스터 소요리문답(107문)과 대요리문답(196문)을 문제를 풀며 배웁니다. 푼 기록은 이 휴대전화(브라우저)에만 남습니다." }), ui.bibleOn || !B ? null : h("p", { "class": "btns own" }, ui.A(B.outside, { "class": "btn ghost", target: "_blank", rel: "noopener", text: "온라인 성경 읽기" })), files, bar, body));

    ["sc", "lc"].forEach(function (k) {
      add(bar, h("button", { type: "button", role: "tab", "class": "tab", "data-book": k, text: NAME[k] + " " + D.list[k].length + "문", onclick: function () { kind = k; save("bdt:cat:book", k); home(); } }));
    });
    function select() { [].forEach.call(bar.children, function (x) { x.setAttribute("aria-selected", String(x.getAttribute("data-book") === kind)); }); }
    function clear() { body.textContent = ""; return body; }
    function button(text, cls, go) { return h("button", { type: "button", "class": cls, text: text, onclick: go }); }
    function all() { return D.list[kind].map(function (x) { return x.n; }); }
    function known(ns) { return ns.filter(function (n) { return mark(kind, n) === "1"; }).length; }

    function home() {
      select();
      var wrong = all().filter(function (n) { return mark(kind, n) === "0"; });
      add(clear(), [h("p", { "class": "catprog", text: "알게 된 문답 " + known(all()) + " / " + D.list[kind].length }),
        h("p", { "class": "btns own" },
          button("오늘의 3문제", "btn own cat-daily", function () { run(daily(today() + kind, D.list[kind].length), "think", "오늘의 3문제"); }),
          wrong.length ? button("틀린 문제 다시 (" + wrong.length + ")", "btn ghost own cat-wrong", function () { run(wrong.slice(0, 10), "think", "틀린 문제 다시"); }) : null,
          button("문답 모두 읽기", "btn ghost own cat-read", read))]);
      D.themes[kind].forEach(function (t) {
        add(body, h("div", { "class": "cattheme" }, h("h2", { text: t[0] }), h("div", { "class": "catsets own" }, t[1].map(function (ns, i) {
          return h("button", { type: "button", "class": "catset", onclick: function () { choose(t[0], i, ns); } },
            h("b", { text: ns[0] + "~" + ns[ns.length - 1] + "번" + (ns.length !== ns[ns.length - 1] - ns[0] + 1 ? " 묶음" : "") }),
            h("small", { text: known(ns) + " / " + ns.length }));
        }))));
      });
    }

    function choose(theme, i, ns) {
      var title = theme + " " + (i + 1);
      add(clear(), [h("h2", { text: title }), h("p", { text: ns.length + "문제 (" + ns.join(", ") + "번). 푸는 방법을 고르세요." }),
        h("p", { "class": "btns own" }, KINDS.map(function (k) {
          var can = ns.filter(function (n) { return fits(k[0], by[kind][n]); });
          return can.length ? button(k[1] + " (" + can.length + ")", "btn own cat-" + k[0], function () { run(can, k[0], title); }) : null;
        })),
        h("p", { "class": "btns own" }, button("← 처음으로", "textbtn own", home))]);
    }
    function fits(how, x) { return how === "pick" ? x.c.length === 3 : how === "blank" ? !!x.b : true; }

    /* the catechism's answer and its proof texts */
    function answer(x) {
      return h("div", { "class": "catanswer" }, h("p", { "class": "cata", text: x.a }), refs(x));
    }
    function refs(x) {
      if (!x.r.length) return null;
      return h("p", { "class": "catrefs" }, h("b", { text: "근거 말씀 " }), x.r.map(function (r, i) {
        var p = ui.bibleOn && B ? B.cite(r) : null;
        return [i ? ", " : "", p ? ui.A(B.href({ book: p.book, ch: p.c1, v: p.v1 }), { "class": "vref", text: r }) : r];
      }));
    }

    function run(ns, how, title) {
      var at = 0, right = 0, missed = [];
      function done(x, ok, next) {
        save("bdt:cat:" + kind + ":" + x.n, ok ? "1" : "0");
        if (ok) right += 1; else missed.push(x.n);
        if (next) step();
      }
      function step() {
        if (at >= ns.length) return result();
        var x = by[kind][ns[at]], card = h("div", { "class": "catq", "data-n": x.n }), after = h("div", { "class": "catafter" });
        at += 1;
        add(card, [h("p", { "class": "where", text: title + " · " + at + " / " + ns.length }), h("h2", { text: x.n + ". " + x.q })]);
        function onward() { add(after, h("p", { "class": "btns own" }, button(at < ns.length ? "다음 문제" : "결과 보기", "btn own cat-next", step))); }
        if (how === "think") {
          var show = button("답 보기", "btn own cat-show", function () {
            show.hidden = true;
            add(after, [answer(x), h("p", { "class": "btns own" },
              button("알았다", "btn own cat-yes", function () { done(x, true, true); }),
              button("다시", "btn ghost own cat-no", function () { done(x, false, true); }))]);
          });
          add(card, [h("p", { text: "먼저 마음속으로 답해 본 뒤에 열어 보세요." }), h("p", { "class": "btns own" }, show), after]);
        } else if (how === "pick") {
          var list = h("div", { "class": "catpicks own" }), answered = false;
          shuffle([x.n].concat(x.c)).forEach(function (n) {
            var b = button(by[kind][n].a, "catpick", function () {
              if (answered) return;
              answered = true;
              var ok = n === x.n;
              b.classList.add(ok ? "ok" : "no");
              [].forEach.call(list.children, function (other) { if (other.getAttribute("data-right")) other.classList.add("ok"); });
              add(after, [h("p", { "class": "catsaid", role: "status", text: ok ? "맞았습니다." : "다시 살펴봅시다. 초록색이 맞는 답입니다." }), refs(x)]);
              done(x, ok, false); onward();
            });
            if (n === x.n) b.setAttribute("data-right", "1");
            add(list, b);
          });
          add(card, [list, after]);
        } else {
          var parts = x.a.split(x.b), input = h("input", { type: "text", "class": "sinput catblank", "aria-label": "빈칸에 들어갈 말", autocomplete: "off" }), said = false;
          var check = function () {
            if (said) return;
            said = true;
            var ok = squeeze(input.value) === x.b;
            add(after, [h("p", { "class": "catsaid", role: "status", text: ok ? "맞았습니다." : "빈칸의 말은 '" + x.b + "'입니다." }), answer(x)]);
            done(x, ok, false); onward();
          };
          var form = h("form", { "class": "bsearch own" }, input, h("button", { type: "submit", "class": "btn own cat-check", text: "확인" }));
          form.addEventListener("submit", function (ev) { ev.preventDefault(); check(); });
          add(card, [h("p", { "class": "cata", text: parts.join(" ＿＿＿ ") }), form, after]);
        }
        add(clear(), [card, h("p", { "class": "btns own" }, button("그만하기", "textbtn own", home))]);
        card.scrollIntoView({ block: "nearest" });
      }
      function result() {
        add(clear(), [h("h2", { text: title + " 마침" }), h("p", { "class": "catsaid", role: "status", text: ns.length + "문제 가운데 " + right + "문제를 알았습니다." }),
          missed.length ? h("div", {}, h("p", { text: "다시 볼 문답" }), missed.map(function (n) { var x = by[kind][n]; return h("div", { "class": "catitem" }, h("h3", { text: n + ". " + x.q }), answer(x)); })) : null,
          h("p", { "class": "btns own" },
            missed.length ? button("틀린 문제 다시", "btn own cat-again", function () { run(missed.slice(), how, title); }) : null,
            button("인쇄하기", "btn ghost own", function () { window.print(); }),
            button("처음으로", "btn ghost own cat-home", home))]);
      }
      step();
    }

    function read() {
      add(clear(), [h("p", { "class": "btns own" }, button("← 처음으로", "textbtn own cat-home", home), button("인쇄하기", "btn ghost own", function () { window.print(); })),
        h("h2", { text: NAME[kind] }),
        D.list[kind].map(function (x) { return h("div", { "class": "catitem" }, h("h3", { text: x.n + ". " + x.q }), answer(x)); })]);
    }
    home();
  };
})();
