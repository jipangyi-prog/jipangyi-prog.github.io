/* 말씀읽기: the whole Bible (bible/index.js and one bible/bNN.js per book, loaded when needed; works from a double-clicked file too).
   One module with one switch in the admin ("성경 전문 보이기"). Ticks, place and letter size stay in this browser. */
(function () {
  "use strict";
  window.BDT_PAGES = window.BDT_PAGES || {};
  var OUTSIDE = "https://www.bskorea.or.kr/bible/korbibReadpage.php";
  var NAMES = ("창세기 출애굽기 레위기 민수기 신명기 여호수아 사사기 룻기 사무엘상 사무엘하 열왕기상 열왕기하 역대상 역대하 에스라 느헤미야 에스더 욥기 시편 잠언 전도서 아가 이사야 예레미야 예레미야애가 에스겔 다니엘 " +
    "호세아 요엘 아모스 오바댜 요나 미가 나훔 하박국 스바냐 학개 스가랴 말라기 마태복음 마가복음 누가복음 요한복음 사도행전 로마서 고린도전서 고린도후서 갈라디아서 에베소서 빌립보서 골로새서 " +
    "데살로니가전서 데살로니가후서 디모데전서 디모데후서 디도서 빌레몬서 히브리서 야고보서 베드로전서 베드로후서 요한일서 요한이서 요한삼서 유다서 요한계시록").split(" ");
  var ABBR = ("창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 스 느 에 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요일 요이 요삼 유 계").split(" ");

  /* "요 3:16", "마태 5", "요한계시록 21장" -> {book:1..66, ch, v} or null */
  function place(text) {
    var m = /^\s*([가-힣]+)\s*(\d+)\s*(?:(?:[:：]|장)\s*(\d+)?\s*절?)?(?:\s*[~\-–]\s*\d+\s*[장절]?)?\s*$/.exec(String(text || ""));
    if (!m) return null;
    var i = ABBR.indexOf(m[1]);
    if (i < 0) i = NAMES.indexOf(m[1]);
    if (i < 0 && m[1].length > 1) for (var k = 0; k < NAMES.length && i < 0; k++) if (NAMES[k].indexOf(m[1]) === 0) i = k;
    return i < 0 ? null : { book: i + 1, ch: Number(m[2]), v: m[3] ? Number(m[3]) : 0 };
  }
  function bookOf(name) {
    var i = ABBR.indexOf(name);
    if (i < 0) i = NAMES.indexOf(name);
    if (i < 0 && name.length > 1) for (var k = 0; k < NAMES.length && i < 0; k++) if (NAMES[k].indexOf(name) === 0) i = k;
    return i + 1;
  }
  /* every verse a reference names: "시73:25-28", "창1", "히8-10", "누가복음 2:8~14", "눅 2장 11절", "요 3:16~4:2"
     -> {book, c1, v1, c2, v2} (v1 0: whole chapters) or null */
  function cite(text) {
    var m = /^\s*([가-힣]+)\s*(\d+)(.*)$/.exec(String(text || ""));
    if (!m) return null;
    var book = bookOf(m[1]), rest = m[3].replace(/[\s절]/g, "").replace(/[~–]/g, "-").replace(/[장편](?=\d)/g, ":").replace(/[장편]/g, "").replace(/：/g, ":"), x;
    if (!book) return null;
    var c = Number(m[2]);
    if (rest === "") return { book: book, c1: c, v1: 0, c2: c, v2: 0 };
    if ((x = /^-(\d+)$/.exec(rest))) return Number(x[1]) >= c ? { book: book, c1: c, v1: 0, c2: Number(x[1]), v2: 0 } : null;
    if (!(x = /^:(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(rest))) return null;
    var v1 = Number(x[1]), c2 = x[2] ? Number(x[2]) : c, v2 = x[3] ? Number(x[3]) : v1;
    return c2 > c || (c2 === c && v2 >= v1) ? { book: book, c1: c, v1: v1, c2: c2, v2: v2 } : null;
  }
  function label(q) {
    var w = q.book === 19 ? "편" : "장", head = NAMES[q.book - 1] + " " + q.c1;
    if (!q.v1) return head + (q.c2 > q.c1 ? "~" + q.c2 : "") + w;
    if (q.c2 > q.c1) return head + w + " " + q.v1 + "절~" + q.c2 + w + " " + q.v2 + "절";
    return head + w + " " + q.v1 + (q.v2 > q.v1 ? "~" + q.v2 : "") + "절";
  }
  /* the references inside running text become links; not one letter of the words changes */
  var LONGFIRST = NAMES.concat(["마태", "마가", "누가"]).sort(function (a, b) { return b.length - a.length; }).join("|");
  var SHORT = ABBR.slice().sort(function (a, b) { return b.length - a.length; }).join("|");
  var SPAN = "(?:\\s?[~\\-–]\\s?(?:\\d+\\s?:\\s?)?\\d+)?";
  var FOUND = new RegExp("(^|[^가-힣])((?:(?:" + LONGFIRST + ")\\s?\\d+(?:\\s?[:：]\\s?\\d+" + SPAN + "|\\s?[장편](?:\\s?\\d+" + SPAN + "\\s?절)?)" +
    "|(?:" + SHORT + ")\\s?\\d+(?:\\s?[:：]\\s?\\d+" + SPAN + "|[장편](?:\\s?\\d+" + SPAN + "\\s?절)?))(?:\\s?(?:,|과|와)\\s?\\d+(?:\\s?[~\\-–]\\s?\\d+)?(?:절|(?![\\d:장편가-힣])))*)", "g");
  function refLink(shown, ref) {
    var q = cite(ref), a = document.createElement(q ? "a" : "span");
    if (q) { a.className = "vref"; a.href = href({ book: q.book, ch: q.c1, v: q.v1 }); a.setAttribute("data-cite", ref); }
    a.textContent = shown;
    return a;
  }
  function mark(root) {
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], node;
    while ((node = walk.nextNode())) if (!node.parentNode.closest("a,button,textarea,.vbox")) nodes.push(node);
    nodes.forEach(function (n) {
      var t = n.nodeValue, m, last = 0, out = document.createDocumentFragment();
      FOUND.lastIndex = 0;
      while ((m = FOUND.exec(t))) {
        var at = m.index + m[1].length, parts = m[2].split(/(\s?(?:,|과|와)\s?)/), head = /^(.*?\d+\s?(?:[:：]|[장편])\s?)/.exec(parts[0]);
        out.appendChild(document.createTextNode(t.slice(last, at)));
        parts.forEach(function (p, i) {
          if (i % 2) out.appendChild(document.createTextNode(p));
          else out.appendChild(refLink(p, i ? (head ? head[1] : "") + p : p));
        });
        last = at + m[2].length;
      }
      if (!last) return;
      out.appendChild(document.createTextNode(t.slice(last)));
      n.parentNode.replaceChild(out, n);
    });
  }
  function href(p) { return "bible.html#" + encodeURIComponent(ABBR[p.book - 1] + p.ch + (p.v ? ":" + p.v : "")); }

  /* a reading line of the bulletin ("이사야 7·9장, 미가 5장, 요한계시록 21~22장") -> the same words, each chapter a link */
  function linked(text, ui) {
    var out = [], last = 0, re = /([가-힣]+) ?(\d+(?:\s*[·~\-–,]\s*\d+)*)\s*(장|편)/g, m;
    while ((m = re.exec(text))) {
      var first = place(m[1] + " " + parseInt(m[2], 10));
      if (!first) continue;
      var whole = text.slice(m.index, re.lastIndex);
      out.push(text.slice(last, m.index));
      var nums = m[2].split(/[·,]/).map(function (s) { return parseInt(s, 10); });
      if (nums.length === 1) out.push(ui.A(href(first), { text: whole }));
      else {                                              /* "7·9장": one link per chapter, the words stay as written */
        var at = 0;
        m[2].replace(/\d+/g, function (n, pos) {
          var start = pos === 0 ? 0 : whole.indexOf(m[2]) + pos, end = whole.indexOf(m[2]) + pos + n.length;
          out.push(whole.slice(at, start), ui.A(href({ book: first.book, ch: Number(n), v: 0 }), { text: whole.slice(start, end) }));
          at = end; return n;
        });
        out.push(whole.slice(at));
      }
      last = re.lastIndex;
    }
    out.push(text.slice(last));
    return out.filter(Boolean);
  }
  window.BDT_BIBLE = { place: place, cite: cite, label: label, href: href, linked: linked, mark: mark, box: box, outside: OUTSIDE };

  /* ---------- this browser only ---------- */
  var mem = {};
  function load(k) { if (k in mem) return mem[k]; try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function save(k, v) { mem[k] = v; try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* kept for this visit */ } }

  /* ---------- data ---------- */
  var books = {}, waiting = {};
  window.BDT_BOOK = function (n, chapters) { books[n] = chapters; };
  function script(url) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = url; s.onload = ok; s.onerror = function () { s.remove(); no(new Error("load")); };
      document.head.appendChild(s);
    });
  }
  function book(n) {
    if (books[n]) return Promise.resolve(books[n]);
    if (!waiting[n]) waiting[n] = script("bible/b" + (n < 10 ? "0" : "") + n + ".js").then(function () { if (!books[n]) throw new Error("load"); return books[n]; })
      .catch(function (e) { delete waiting[n]; throw e; });
    return waiting[n];
  }
  /* "<천지 창조> 태초에" -> headings and the words of the verse */
  function split(text) {
    var heads = [], words = text.replace(/<([^<>]*)>\s*/g, function (all, t) { heads.push(t); return ""; });
    return { heads: heads, words: words };
  }

  window.BDT_PAGES.bible = function (m, ui) {
    var h = ui.h, add = ui.add, sect = ui.sect;
    add(m, ui.head("말씀읽기"));
    var view = h("div", { "class": "bible" });
    add(m, view);
    var more = sect("", null, h("p", { text: "성경 통독 순서는 매주 주보에서 보실 수 있고, 설교 말씀은 번덕살렘TV에서 들으실 수 있습니다." }),
      h("p", { "class": "btns" }, ui.A("study.html", { "class": "btn", text: "이번 주 성경공부와 통독" }), ui.A("tv.html", { "class": "btn ghost", text: "설교 영상" })));
    function off() {
      var v = document.getElementById("verse");
      add(view, [v ? sect("", null, v.content.cloneNode(true)) : null, sect("말씀을 읽는 곳", null, h("p", { "class": "btns" }, ui.A(OUTSIDE, { "class": "btn", target: "_blank", text: "온라인 성경 읽기" })))]);
      add(m, more);
    }
    if (!ui.bibleOn) return off();
    add(m, more);
    script("bible/index.js").then(function () { reader(view, ui, window.BDT_INDEX); }).catch(function () { view.textContent = ""; off(); });
  };

  /* nav: where the reader is and how it moves. Without it the address of the page says so (bible.html);
     the verse window keeps its own trail and hands in its own. */
  function reader(view, ui, index, nav) {
    var h = ui.h, add = ui.add, sect = ui.sect;
    var size = Number(load("bdt:bible:size")) || 19;
    var box = h("input", { type: "search", "class": "sinput", "aria-label": "성경 찾기", placeholder: "낱말 또는 장절 (예: 요 3:16, 마태 5)", autocomplete: "off" });
    var form = h("form", { "class": "bsearch own" }, box, h("button", { type: "submit", "class": "btn own", text: "찾기" }));
    var body = h("div", { "class": "bbody" });
    body.style.setProperty("--bsize", size + "px");
    function letters(d) { size = Math.max(16, Math.min(32, size + d)); save("bdt:bible:size", String(size)); body.style.setProperty("--bsize", size + "px"); }
    var tools = h("p", { "class": "btns own btools" },
      h("button", { type: "button", "class": "btn ghost own", text: "책 목록", onclick: function () { go(""); } }),
      h("button", { type: "button", "class": "btn ghost own", text: "가− 작게", onclick: function () { letters(-2); } }),
      h("button", { type: "button", "class": "btn ghost own", text: "가+ 크게", onclick: function () { letters(2); } }));
    view.textContent = "";
    add(view, h("section", { "class": "wrap block" }, form, tools, body, h("p", { "class": "bsource", text: "성경: 개역개정 4판" })));
    var turn = 0;                                   /* only the newest request may draw */
    function go(hash) {
      if (nav) return nav.go(hash);
      var to = hash ? "#" + encodeURIComponent(hash) : "";
      if (location.hash === to) return route();
      if (to) location.hash = to; else { history.pushState(null, "", location.pathname + location.search); route(); }
    }
    function clear() { body.textContent = ""; return body; }
    function fail() { add(clear(), h("p", { role: "alert", text: "성경 글을 불러오지 못했습니다. 인터넷을 확인한 뒤 다시 눌러 주세요." })); }
    function read(n, c) { return load("bdt:bible:read:" + n + ":" + c) === "1"; }

    function list() {
      clear();
      var last = place(load("bdt:bible:last").replace(/^(\D+)(\d+)$/, "$1 $2"));
      if (last) add(body, h("p", { "class": "btns own" }, h("button", { type: "button", "class": "btn own resume", text: "이어서 읽기: " + index[last.book - 1][1] + " " + last.ch + "장", onclick: function () { go(index[last.book - 1][0] + last.ch); } })));
      [["구약", 0, 39], ["신약", 39, 66]].forEach(function (t) {
        add(body, [h("h2", { text: t[0] }), h("div", { "class": "bbooks own" }, index.slice(t[1], t[2]).map(function (b, k) {
          return h("button", { type: "button", "class": "bbook", text: b[1], onclick: function () { go(b[0]); } });
        }))]);
      });
    }
    function chapters(n) {
      var b = index[n - 1], done = 0, cells = [];
      for (var c = 1; c <= b[2]; c++) (function (c) {
        var r = read(n, c);
        if (r) done += 1;
        cells.push(h("button", { type: "button", "class": "bchap" + (r ? " done" : ""), text: String(c), "aria-label": c + "장" + (r ? " 읽음" : ""), onclick: function () { go(b[0] + c); } }));
      })(c);
      add(clear(), [h("h2", { text: b[1] }), h("p", { text: "읽은 장 " + done + " / " + b[2] }), h("div", { "class": "bchaps own" }, cells)]);
    }
    function chapter(n, c, v) {
      var mine = ++turn, b = index[n - 1];
      if (c < 1 || c > b[2]) return chapters(n);
      add(clear(), h("p", { text: "불러오는 중입니다…" }));
      book(n).then(function (chs) {
        if (mine !== turn) return;
        clear();
        save("bdt:bible:last", b[0] + c);
        var text = h("div", { "class": "btext" }), mark = null;
        chs[c - 1].forEach(function (row) {
          var s = split(row[1]);
          s.heads.forEach(function (t) { add(text, h("h3", { text: t })); });
          if (!s.words) return;
          var hit = v && row[0] && v >= parseInt(row[0], 10) && v <= Number(row[0].split("-").pop());
          var p = h("p", { "class": "bv" + (hit ? " hit" : "") }, row[0] ? h("sup", { text: row[0] + " " }) : null, s.words);
          if (hit) mark = p;
          add(text, p);
        });
        var tick = h("input", { type: "checkbox" });
        tick.checked = read(n, c);
        tick.addEventListener("change", function () { save("bdt:bible:read:" + n + ":" + c, tick.checked ? "1" : ""); });
        var prev = c > 1 ? [n, c - 1] : n > 1 ? [n - 1, index[n - 2][2]] : null;
        var next = c < b[2] ? [n, c + 1] : n < 66 ? [n + 1, 1] : null;
        function step(to, label, cls) { return to ? h("button", { type: "button", "class": "btn ghost own " + cls, text: label, onclick: function () { go(index[to[0] - 1][0] + to[1]); } }) : null; }
        add(body, [h("h2", { text: b[1] + " " + c + (n === 19 ? "편" : "장") }),
          h("p", { "class": "btns own" }, h("button", { type: "button", "class": "textbtn own tochapters", text: b[1] + " 장 고르기", onclick: function () { go(b[0]); } })),
          text, h("label", { "class": "btick own" }, tick, " 이 장을 읽었어요"),
          h("p", { "class": "btns own" }, step(prev, "← 이전 장", "prevch"), step(next, "다음 장 →", "nextch"))]);
        if (nav) nav.show(mark); else (mark || body).scrollIntoView({ block: mark ? "center" : "start" });
      }).catch(fail);
    }
    function search(q) {
      var mine = ++turn, found = [], total = 0;
      var said = h("p", { role: "status", text: "찾는 중입니다…" });
      add(clear(), said);
      var chain = Promise.resolve();
      index.forEach(function (b, i) {
        chain = chain.then(function () { return mine === turn ? book(i + 1) : null; }).then(function (chs) {
          if (!chs || mine !== turn) return;
          chs.forEach(function (rows, c) {
            rows.forEach(function (row) {
              var words = split(row[1]).words;
              if (words.indexOf(q) < 0) return;
              total += 1;
              if (found.length < 200) found.push([b, c + 1, row[0], words]);
            });
          });
        });
      });
      chain.then(function () {
        if (mine !== turn) return;
        said.textContent = "'" + q + "' 찾은 곳 " + total + "곳" + (total > found.length ? " (처음 " + found.length + "곳을 보여 드립니다)" : "");
        add(body, h("ul", { "class": "bhits own" }, found.map(function (f) {
          var at = f[0][0] + f[1] + (f[2] ? ":" + parseInt(f[2], 10) : "");
          return h("li", {}, h("button", { type: "button", "class": "textbtn", text: f[0][1] + " " + f[1] + (f[2] ? ":" + f[2] : ""), onclick: function () { go(at); } }), h("span", { text: f[3] }));
        })));
      }).catch(fail);
    }
    /* only the verses a proof text names, whole, under the book's full name */
    function cited(ref) {
      var q = cite(ref), mine = ++turn;
      if (!q) return list();
      var b = index[q.book - 1];
      add(clear(), h("p", { text: "불러오는 중입니다…" }));
      book(q.book).then(function (chs) {
        if (mine !== turn) return;
        clear();
        var text = h("div", { "class": "btext vcited" }), found = 0;
        for (var c = q.c1; c <= q.c2 && c <= b[2]; c++) {
          if (q.c2 > q.c1) add(text, h("h3", { "class": "vch", text: b[1] + " " + c + (q.book === 19 ? "편" : "장") }));
          chs[c - 1].forEach(function (row) {
            var s = split(row[1]), a = parseInt(row[0], 10), z = Number(String(row[0]).split("-").pop());
            if (!s.words || !row[0]) return;
            if (q.v1 && ((c === q.c1 && z < q.v1) || (c === q.c2 && a > q.v2))) return;
            found += 1;
            add(text, h("p", { "class": "bv" }, h("sup", { text: row[0] + " " }), s.words));
          });
        }
        add(body, [h("h2", { text: label(q) }), found ? text : h("p", { role: "alert", text: "이 구절을 찾지 못했습니다." }),
          h("p", { "class": "btns own" }, h("button", { type: "button", "class": "btn own vmore", text: "앞뒤 보기", onclick: function () { go(b[0] + q.c1 + (q.v1 ? ":" + q.v1 : "")); } }))]);
        if (nav) nav.show(null);
      }).catch(fail);
    }
    function route() {
      turn += 1;
      var raw = "";
      if (nav) raw = nav.hash();
      else try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* not an address of ours */ }
      if (raw.indexOf("r:") === 0) return cited(raw.slice(2));
      if (raw.indexOf("q:") === 0) { box.value = raw.slice(2); return search(raw.slice(2)); }
      var i = index.map(function (b) { return b[0]; }).indexOf(raw);
      if (i >= 0) return chapters(i + 1);
      var p = /^\D+\d+(:\d+)?$/.test(raw) ? place(raw.replace(/^(\D+)/, "$1 ")) : null;
      if (p) return chapter(p.book, p.ch, p.v);
      list();
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var q = box.value.trim();
      if (!q) return;
      var p = place(q), i = NAMES.indexOf(q);
      if (p) go(index[p.book - 1][0] + p.ch + (p.v ? ":" + p.v : ""));
      else if (i >= 0) go(index[i][0]);
      else if (q.length < 2) add(clear(), h("p", { role: "status", text: "두 글자 이상 적어 주세요." }));
      else if (nav) go("q:" + q);                        /* in the window a search is a step one can come back to */
      else search(q);
    });
    if (!nav) {
      window.addEventListener("hashchange", route);
      window.addEventListener("popstate", route);
    }
    route();
    return route;
  }

  /* ---------- 번덕뜰성경: a button that is always there, and a window that leaves the page usable ---------- */
  var BOOKPIC = '<svg viewBox="0 0 48 40" width="34" height="28" aria-hidden="true"><path d="M24 8C19 3 10 3 3 5v29c7-2 16-2 21 3 5-5 14-5 21-3V5C38 3 29 3 24 8Z" fill="#fff" stroke="#13347f" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M24 8v29" stroke="#13347f" stroke-width="2.5"/><path d="M13 11v15M8 16h10" stroke="#b8860b" stroke-width="3" stroke-linecap="round"/><path d="M29 13h11M29 19h11M29 25h8" stroke="#13347f" stroke-width="2" stroke-linecap="round"/></svg>';
  var made = null;
  function box(ui) {
    if (made || !ui.bibleOn) return;                     /* switched off: no button, no window, references stay plain words */
    var h = ui.h, add = ui.add, stack = [], pos = -1, open = false, route = null, from = null;
    var btn = h("button", { type: "button", "class": "vbtn own", "aria-label": "번덕뜰성경 열기" });
    btn.innerHTML = BOOKPIC + "<span>번덕뜰성경</span>";
    var back = h("button", { type: "button", "class": "vback", text: "← 이전으로" });
    var shut = h("button", { type: "button", "class": "vshut", text: "✕ 닫기" });
    var view = h("div", { "class": "bible" });
    var scroller = h("div", { "class": "vscroll" }, view);
    var win = h("section", { "class": "vbox own", role: "dialog", "aria-label": "번덕뜰성경", hidden: true },
      h("div", { "class": "vbar" }, back, h("strong", { text: "번덕뜰성경" }), shut), scroller);
    add(document.body, [btn, win]);
    document.body.classList.add("has-vbtn");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";      /* the page stays where it is on Back */

    var nav = {
      hash: function () { return stack[pos] || ""; },
      go: function (hash) { step(hash); },
      show: function (mark) { scroller.scrollTop = mark ? Math.max(0, mark.offsetTop - scroller.clientHeight / 3) : 0; }
    };
    function draw() {
      if (route) return route();
      view.textContent = "불러오는 중입니다…";
      script("bible/index.js").then(function () { if (!route) { view.textContent = ""; route = reader(view, ui, window.BDT_INDEX, nav); } })
        .catch(function () { view.textContent = "성경 글을 불러오지 못했습니다. 인터넷을 확인한 뒤 다시 눌러 주세요."; });
    }
    function reveal() {
      if (open) return;
      open = true; win.hidden = false; btn.setAttribute("aria-expanded", "true");
      shut.focus({ preventScroll: true });
    }
    function hide() {
      if (!open) return;
      open = false; win.hidden = true; btn.setAttribute("aria-expanded", "false");
      if (from && document.contains(from)) from.focus({ preventScroll: true });
    }
    /* each step is one entry of the browser's history (the address does not change), so the phone's Back button
       and "이전으로" are the same thing, and nothing on the page is loaded again */
    function step(hash) {
      if (open && stack[pos] === hash) return draw();
      pos = open ? pos + 1 : 0;
      stack = stack.slice(0, pos).concat(hash);
      history.pushState({ bw: pos }, "");
      reveal(); draw();
    }
    function close() {
      var n = pos + 1;
      hide();
      if (history.state && typeof history.state.bw === "number" && n > 0) history.go(-(history.state.bw + 1));
    }
    window.addEventListener("popstate", function (ev) {
      var s = ev.state;
      if (s && typeof s.bw === "number" && stack[s.bw] !== undefined) { pos = s.bw; reveal(); draw(); }
      else hide();
    });
    back.addEventListener("click", function () { history.back(); });
    shut.addEventListener("click", close);
    document.addEventListener("keydown", function (ev) { if (open && ev.key === "Escape") close(); });
    btn.addEventListener("click", function () { if (open) return close(); from = btn; step(""); });
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href^="bible.html#"]');
      if (!a || win.contains(a) || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      var said = a.getAttribute("data-cite") || (cite(a.textContent) ? a.textContent : "");
      var at = "";
      try { at = decodeURIComponent(a.getAttribute("href").split("#")[1] || ""); } catch (e) { /* not an address of ours */ }
      from = a;
      step(said ? "r:" + said : at);
    });
    made = win;
  }
})();
