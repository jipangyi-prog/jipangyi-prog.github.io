/* 번덕뜰교회 homepage renderer. All text from content/*.json goes in through textContent only. */
(function () {
  "use strict";
  var ROOT = document.body.getAttribute("data-root") || "";
  var PAGE = document.body.getAttribute("data-page");
  var NAMES = ["site", "banners", "news", "campnews", "confirmed", "schedule", "camps", "videos", "photos", "worship", "quicklinks", "statements", "notices", "music"];
  var DB = {};
  var FILE = location.protocol === "file:";
  var S = {};

  /* f(collection, item, key): the only way content is read (the build checker relies on it). */
  function f(coll, o, k) { var v = o ? o[k] : undefined; return v === undefined || v === null ? "" : v; }

  function today() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
  function h(tag, attrs) {
    var el = document.createElement(tag), i, k;
    for (k in attrs || {}) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === "text") el.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return el;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
    return el;
  }
  /* only web, phone, message, mail and same-site addresses; anything else is dropped */
  function safeUrl(u) {
    u = String(u || "").trim();
    if (/^(https?:|tel:|sms:|mailto:)/i.test(u)) return u;
    if (/^[\w\-./#?=&%]*$/.test(u) && !/^\/\//.test(u)) return u;
    return "";
  }
  function src(p) {
    p = String(p || "");
    if (/[?&]preview=1/.test(location.search) && /^blob:/.test(p)) return p;
    if (/^https:\/\/i\.ytimg\.com\//.test(p)) return p;
    return /^(img|uploads|media)\/[\w.\-]+$/.test(p) ? ROOT + p : "";
  }
  function link(url) {
    var u = safeUrl(url);
    if (!u) return null;
    var a = { href: /^[a-z]+:/i.test(u) ? u : ROOT + u };
    if (/^https?:/i.test(u)) a.rel = "noopener";
    return a;
  }
  function A(url, attrs) {
    var a = link(url), k;
    if (!a) return h("span", attrs);
    for (k in attrs || {}) a[k] = attrs[k];
    var el = h("a", a);
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function img(p, alt, lazy) { return src(p) ? h("img", { src: src(p), alt: alt || "", loading: lazy === false ? null : "lazy" }) : null; }
  function list(name) { return (Array.isArray(DB[name]) ? DB[name] : []).filter(function (x) { return !!x && !x.hidden; }); }
  function current(arr, until) { return arr.filter(function (x) { var u = until(x); return !u || u >= today(); }); }
  function newsNow() { return current(list("news"), function (n) { return f("news", n, "until"); }); }
  function bannersNow() { return current(list("banners"), function (b) { return f("banners", b, "until"); }).filter(function (b) { return !gone(f("banners", b, "link")) && (f("banners", b, "since") || "") <= today(); }); }
  function newsSorted() { return newsNow().sort(function (a, b) { return f("news", b, "date").localeCompare(f("news", a, "date")); }); }
  function campNews() { return list("campnews").sort(function (a, b) { return f("campnews", b, "date").localeCompare(f("campnews", a, "date")); }); }
  function videos() { return list("videos").sort(function (a, b) { return f("videos", b, "date").localeCompare(f("videos", a, "date")); }); }
  function paras(text) { return String(text || "").split(/\n+/).filter(Boolean).map(function (t) { return h("p", { text: t }); }); }
  /* the greeting: a blank line starts a paragraph, one sentence a line; the first line and the invitation are bold */
  function greeting(text) {
    return h("div", { "class": "greet" }, String(text || "").split(/\n\s*\n/).filter(Boolean).map(function (para, i) {
      return h("p", {}, para.split("\n").filter(Boolean).map(function (line, j) {
        var strong = (i === 0 && j === 0) || /오십시오\.$/.test(line);
        return h(strong ? "strong" : "span", { text: line + " " });
      }));
    }));
  }
  /* the denomination, set like its own logo: colour mark, then the three lines; with an address the whole is one link */
  function denomination() {
    var pre = f("site", S, "denominationPrefix"), name = f("site", S, "denomination"), en = f("site", S, "denominationEnglish"), url = f("site", S, "denominationUrl");
    var mark = img(f("site", S, "denominationMark"), "", false);
    var words = h("span", { "class": "dtext" }, pre ? h("span", { "class": "dpre", text: pre }) : null, h("b", { text: name }),
      en ? h("span", { "class": "den", lang: "en", text: en }) : null, url ? h("small", { text: "교단 홈페이지 열기" }) : null);
    return url && link(url) ? h("p", {}, A(url, { "class": "denom", target: "_blank", rel: "noopener", title: "교단 홈페이지 열기" }, mark, words)) : h("p", { "class": "denom" }, mark, words);
  }
  function mask(n) { n = String(n || "").replace(/\s/g, ""); return n ? n.charAt(0) + "○○".slice(0, Math.max(1, Math.min(2, n.length - 1))) : ""; }
  function addDays(d, n) { var t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  var PAGEOF = { family: "camp.html", healing: "healing.html" };
  /* only the camps in camps.json exist on this site; a camp that is switched off is simply not there */
  function campOf(code) { return list("camps").filter(function (x) { return f("camps", x, "code") === code; })[0]; }
  function campName(code) { var c = campOf(code); return c ? f("camps", c, "name") : { both: "캠프 함께", scene: "번덕뜰 풍경" }[code] || ""; }
  function gone(url) {
    var page = String(url || "").split("#")[0];
    return Object.keys(PAGEOF).some(function (k) { return PAGEOF[k] === page && !campOf(k); });
  }
  function campLinks() { return list("camps").map(function (c) { var code = f("camps", c, "code"); return [PAGEOF[code] || "camp.html", f("camps", c, "name"), code]; }); }
  function newsDate(n) { return (f("campnews", n, "dateKind") === "photo" ? "사진 찍은 날 " : "") + f("campnews", n, "date"); }

  /* ---------- camp dates: booking opens and closes are computed from the start date (Korea time) ---------- */
  function dayNum(v, d) { return v === "" ? d : Number(v); }
  function md(d, noMonth) { return (noMonth ? "" : Number(d.slice(5, 7)) + "월 ") + Number(d.slice(8)) + "일(" + "일월화수목금토".charAt(new Date(d + "T00:00:00Z").getUTCDay()) + ")"; }
  function range(a, b) { return a.slice(0, 4) + "년 " + md(a) + (b && b !== a ? "~" + md(b, a.slice(0, 7) === b.slice(0, 7)) : ""); }
  function campDates() {
    var t = today();
    return list("schedule").filter(function (s) { return campOf(f("schedule", s, "camp")); }).map(function (s) {
      var start = f("schedule", s, "start"), end = f("schedule", s, "end") || start, status = f("schedule", s, "status"), camp = f("schedule", s, "camp");
      var own = f("schedule", s, "openDate"), open = own || addDays(start, -dayNum(f("site", S, "openDays"), 21)), close = addDays(start, -dayNum(f("site", S, "closeDays"), 7));
      var when = t < open ? "접수 예정" : t <= close ? "접수 중" : "접수 마감";
      var state = status === "cancelled" ? "취소" : status === "changed" ? "변경 · " + when : when;
      return { id: s.id, code: camp, name: campName(camp), own: !!own, start: start, end: end, open: open, close: close, state: state, label: range(start, end),
        note: f("schedule", s, "note"), place: f("schedule", s, "place"), program: f("schedule", s, "program"), pick: status !== "cancelled" && when === "접수 중" };
    }).filter(function (d) { return d.end >= t; }).sort(function (a, b) { return a.start.localeCompare(b.start); });
  }
  var MAYCHANGE = "캠프 날짜와 진행 여부는 상황에 따라 변동되거나 취소될 수 있습니다. 예약하신 뒤에도 마찬가지입니다.";

  /* ---------- icons (own drawings) ---------- */
  var ICONS = {
    search: '<circle cx="14" cy="14" r="8"/><path d="m20 20 7 7"/>',
    menu: '<path d="M5 9h22M5 16h22M5 23h22"/>',
    play: '<rect x="3" y="7" width="26" height="18" rx="5"/><path d="m13 12 8 4-8 4Z" fill="currentColor"/>',
    fire: '<path d="M16 4c1 6 8 8 8 15a8 8 0 0 1-16 0c0-3 1.500-5 3.500-6.500.5 2.500 1.500 3.500 3 4C13.500 11 14 7 16 4Z"/>',
    tree: '<path d="M16 4 7 17h5l-6 8h20l-6-8h5ZM16 25v4"/>',
    paper: '<path d="M8 4h12l5 5v19H8ZM20 4v6h5M12 15h9M12 20h9"/>',
    clock: '<circle cx="16" cy="16" r="11"/><path d="M16 9v8l5 3"/>',
    gift: '<path d="M6 13h20v15H6ZM4 9h24v4H4ZM16 9v19M16 9c-6 0-7-6-3-6 2 0 3 3 3 6 0-3 1-6 3-6 4 0 3 6-3 6Z"/>',
    hand: '<circle cx="12" cy="10" r="4.500"/><path d="M4 27c.5-6 4-9 8-9s7.500 3 8 9M22 8v10M17 13h10"/>',
    photo: '<rect x="4" y="7" width="24" height="19" rx="3"/><circle cx="12" cy="14" r="2.500"/><path d="m6 24 8-7 5 5 3-3 5 5"/>',
    pin: '<path d="M16 29s9-8 9-16a9 9 0 1 0-18 0c0 8 9 16 9 16Z"/><circle cx="16" cy="13" r="3.500"/>',
    phone: '<path d="M9 5h5l2 6-3 2a14 14 0 0 0 7 7l2-3 6 2v5a3 3 0 0 1-3 3C14 26 6 18 5 8a3 3 0 0 1 4-3Z"/>',
    left: '<path d="M20 6 10 16l10 10"/>', right: '<path d="m12 6 10 10-10 10"/>',
    book: '<path d="M16 8c-3-2-7-2-11-1v18c4-1 8-1 11 1 3-2 7-2 11-1V7c-4-1-8-1-11 1Zv18"/>',
    talk: '<path d="M5 7h22v15H14l-6 5v-5H5Z"/><path d="M11 13h10M11 17h7"/>',
    insta: '<rect x="5" y="5" width="22" height="22" rx="7"/><circle cx="16" cy="16" r="5.500"/><circle cx="22.500" cy="9.500" r="1.400" fill="currentColor"/>',
    pause: '<path d="M11 8v16M21 8v16"/>', go: '<path d="M11 8v16l13-8Z" fill="currentColor"/>'
  };
  function icon(n) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 32 32"); s.setAttribute("class", "ico ico-" + n); s.setAttribute("aria-hidden", "true");
    s.innerHTML = ICONS[n]; /* fixed drawings above, never content */
    return s;
  }

  /* ---------- header, menu, search, footer ---------- */
  var MENU = [
    ["교회소개", [["about.html", "인사말·교회소개"], ["welcome.html", "새가족 안내"], ["offering.html", "헌금 안내"], ["way.html", "오시는 길"]]],
    ["예배·방송", [["worship.html", "예배 안내"], ["tv.html", "번덕살렘TV"], ["bulletin.html", "금주의 주보"]]],
    ["캠프", [["campnews.html", "캠프 소식"], ["apply.html", "캠프 신청"], ["confirmed.html", "참가 확정자"]]],
    ["말씀", [["study.html", "주간 성경공부(설교말씀 중심)"], ["bible.html", "말씀읽기"], ["theology.html", "신학공부"], ["tv.html", "설교 영상"]]],
    ["상담", [["counsel.html", "신앙상담·심방 요청"]]]
  ];
  function header() {
    MENU[2][1] = campLinks().map(function (x) { return [x[0], x[1]]; }).concat(MENU[2][1]);
    var hd = document.getElementById("hd");
    var brand = A("index.html", { "class": "brand" }, h("img", { "class": "logo wide", src: src("img/logo_wide.svg"), alt: f("site", S, "name") }));
    var strip = h("div", { "class": "strip" }, h("div", { "class": "wrap" }, brand,
      A("about.html", { "class": "pill", text: "교회 둘러보기" }),
      h("ul", { "class": "util" },
        h("li", { "class": "sns" }, A(f("site", S, "youtubeUrl"), { "aria-label": "유튜브 번덕살렘TV", "class": "yt" }, icon("play"))),
        h("li", { "class": "sns" }, A(f("site", S, "instagramUrl"), { "aria-label": "인스타그램", "class": "ig", target: "_blank" }, icon("insta"))),
        h("li", { "class": "sns" }, A("counsel.html", { text: "상담", "class": "counselbtn" })), h("li", {}, A("bulletin.html", { text: "주보" })), h("li", {}, A("way.html", { text: "오시는 길" })),
        h("li", {}, h("button", { type: "button", "class": "textbtn", onclick: openSearch }, "검색하기", icon("search")))),
      h("button", { type: "button", "class": "burger", "aria-label": "메뉴", "aria-expanded": "false", onclick: toggleMenu }, icon("menu"))));
    var nav = h("nav", { id: "nav", "aria-label": "주 메뉴" }, h("ul", { "class": "top" }, MENU.map(function (m) {
      return h("li", {}, h("button", { type: "button", "class": "d1", "aria-expanded": "false", onclick: openSub }, m[0]),
        h("div", { "class": "drop" }, h("ul", { "class": "wrap" }, h("li", { "class": "droph", "aria-hidden": "true", text: m[0] }),
          m[1].map(function (x) { return h("li", {}, A(x[0], { text: x[1], "aria-current": x[0] === PAGE + ".html" ? "page" : null })); }))));
    })));
    var box = h("button", { type: "button", "class": "searchbox", onclick: openSearch }, h("b", { text: "말씀 영상 검색" }), h("span", { text: "검색어를 입력하세요" }), h("i", {}, icon("search")));
    add(hd, [strip, h("div", { "class": "menubar" }, h("div", { "class": "wrap" }, nav, box, A("apply.html", { "class": "applybtn" }, "캠프 신청", h("b", { text: " +" }))))]);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeAll(); });
  }
  function toggleMenu(ev) {
    var b = ev.currentTarget, open = document.body.classList.toggle("menu-open");
    b.setAttribute("aria-expanded", String(open));
  }
  function openSub(ev) {
    var li = ev.currentTarget.parentNode, was = li.classList.contains("open");
    closeSubs();
    if (!was) { li.classList.add("open"); ev.currentTarget.setAttribute("aria-expanded", "true"); }
  }
  function closeSubs() {
    [].forEach.call(document.querySelectorAll("#nav li.open"), function (l) { l.classList.remove("open"); l.firstChild.setAttribute("aria-expanded", "false"); });
  }
  function closeAll() { closeSubs(); document.body.classList.remove("menu-open"); var p = document.getElementById("searchpanel"); if (p) p.remove(); }
  function searchItems() {
    var out = [];
    videos().forEach(function (v) { out.push(["영상", f("videos", v, "title"), f("videos", v, "date"), "tv.html#v-" + f("videos", v, "videoId")]); });
    newsSorted().forEach(function (n) { out.push(["교회 소식", f("news", n, "title") + " " + f("news", n, "body"), f("news", n, "date"), "news.html#" + n.id]); });
    campNews().forEach(function (n) { out.push(["캠프 소식", f("campnews", n, "title") + " " + f("campnews", n, "text"), f("campnews", n, "date"), "campnews.html#" + n.id]); });
    MENU.forEach(function (m) { m[1].forEach(function (x) { out.push(["안내", m[0] + " " + x[1], "", x[0]]); }); });
    return out;
  }
  function openSearch() {
    closeAll();
    var res = h("ul", { "class": "results" }), count = h("p", { "class": "count", role: "status" });
    var input = h("input", { type: "search", "class": "sinput", placeholder: "검색어를 입력하세요", "aria-label": "검색어", autocomplete: "off" });
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase(); res.textContent = "";
      if (!q) { count.textContent = ""; return; }
      var hits = searchItems().filter(function (x) { return x[1].toLowerCase().indexOf(q) >= 0; });
      count.textContent = hits.length ? hits.length + "건" : "찾는 내용이 없습니다.";
      hits.slice(0, 40).forEach(function (x) {
        add(res, h("li", {}, A(x[3], { onclick: closeAll }, h("b", { text: x[0] }), h("span", { text: x[1].slice(0, 90) }), h("small", { text: x[2] }))));
      });
    });
    add(document.body, h("div", { id: "searchpanel", role: "dialog", "aria-label": "검색" }, h("div", { "class": "wrap" },
      h("div", { "class": "shead" }, input, h("button", { type: "button", "class": "btn ghost", onclick: closeAll, text: "닫기" })), count, res)));
    input.focus();
  }
  function footer() {
    var sel = h("details", { "class": "related" }, h("summary", { text: "관련 사이트 바로가기" }), h("ul", {},
      h("li", {}, A(f("site", S, "youtubeUrl"), { text: "번덕살렘TV (유튜브)" })), h("li", {}, A(f("site", S, "instagramUrl"), { text: "인스타그램", target: "_blank" })), h("li", {}, A(f("site", S, "bulletinUrl"), { text: "번덕뜰교회 주보" }))));
    var mail = f("site", S, "email");
    /* each thing once on a page: what the body already shows or offers is left out here */
    var body = document.getElementById("main"), seen = body.cloneNode(true), ft = document.getElementById("ft");
    [].forEach.call(seen.querySelectorAll(".preview, .consent"), function (e) { e.remove(); });
    if (mail && seen.textContent.indexOf(mail) >= 0) mail = "";
    var text = seen.textContent, phone = String(f("site", S, "phone")), addr = f("site", S, "address"), den = f("site", S, "denomination");
    var shown = text.replace(/[\- ]/g, "").indexOf(phone.replace(/[\- ]/g, "")) >= 0;
    /* navigation (header, footer links) always stays; only the repeated address and phone lines are left out */
    var offered = {};
    [].forEach.call(body.querySelectorAll("a[href]"), function (a) { offered[a.getAttribute("href")] = 1; offered[a.getAttribute("href").split("#")[0]] = 1; });
    add(ft, [
      h("div", { "class": "frow" }, h("div", { "class": "wrap" }, A("privacy.html", { text: "개인정보처리방침", "class": "hl" }),
        A("apply.html", { text: "캠프 신청" }), A("welcome.html#consult", { text: "상담·문의" }))),
      h("div", { "class": "wrap finfo" }, h("div", {},
        text.indexOf(addr) < 0 ? h("p", {}, icon("pin"), h("span", { text: addr })) : null,
        shown ? null : h("p", {}, icon("phone"), offered["tel:" + phone] ? h("span", { text: phone }) : A("tel:" + phone, { text: phone })),
        mail ? h("p", {}, A("mailto:" + mail, { text: mail })) : null,
        h("p", { "class": "copy", text: "© " + today().slice(0, 4) + " " + f("site", S, "name") + (text.indexOf(den) < 0 ? " · " + den : "") })), sel),
      h("button", { type: "button", "class": "totop", onclick: function () { window.scrollTo(0, 0); } }, "맨위로 ↑")]);
  }

  /* ---------- shared blocks ---------- */
  /* where the middle of a small picture should be; "전체" shows all of it. Older entries have no value. */
  function focus(el, v) {
    if (el && v === "전체") el.style.objectFit = "contain";
    else if (el && /^\d{1,3}% \d{1,3}%$/.test(v)) el.style.objectPosition = v;
    return el;
  }
  function photos(place) { return list("photos").filter(function (p) { return f("photos", p, "place") === place; }); }
  /* ---------- small pictures on white: never cut, never enlarged, each at most "bannerArea" % of the window ---------- */
  function area() { var v = Number(f("site", S, "bannerArea")); return v >= 5 && v <= 40 ? v : 8; }
  function sizeOf(i, max) {
    var ar = i.naturalWidth / i.naturalHeight;
    return ar ? Math.floor(Math.min(Math.sqrt(window.innerWidth * window.innerHeight * area() / 100 * ar), i.naturalWidth, max)) : 0;
  }
  function whenKnown(i, fn) { if (i.complete && i.naturalWidth) setTimeout(fn, 0); else i.addEventListener("load", fn); }
  function head(title, key) {
    var p = photos("head-" + (key || PAGE))[0];
    var pic = p ? img(f("photos", p, "image"), f("photos", p, "caption"), false) : null;
    if (pic) {
      var fit = function () {                                    /* slim: a standing picture is also held to the height of the head */
        var phone = window.innerWidth < 700;
        if (pic.naturalWidth / pic.naturalHeight < 0.8 && (PAGE === "about" || PAGE === "way") && !key) {           /* D21: only the two pages the owner order named (about; way shares the photo): a standing picture gets a real box (cropped to the middle of the picture), not a thin strip */
          pic.style.width = Math.min(phone ? 140 : 210, Math.floor(window.innerWidth * 0.4)) + "px"; pic.style.height = (phone ? 150 : 180) + "px";
          pic.style.objectFit = "cover"; if (!pic.style.objectPosition) pic.style.objectPosition = "50% 68%"; return;
        }
        var high = phone ? 110 : 160, w = sizeOf(pic, Math.min(Math.floor(window.innerWidth * 0.46), Math.floor(high * pic.naturalWidth / pic.naturalHeight)));
        if (w) pic.style.width = w + "px";
      };
      whenKnown(pic, fit); window.addEventListener("resize", fit);
    }
    return h("section", { "class": "phead" }, h("div", { "class": "wrap" }, h("h1", { text: title }), pic ? h("span", { "class": "once" }, pic) : null));
  }
  /* ---------- one even album: whole pictures in rows of one height, every row filled ---------- */
  function lay(ul) {
    var lis = [].slice.call(ul.children), W = ul.clientWidth, n = lis.length, gap = 8;
    if (!W || !n) return;
    var ar = lis.map(function (li) { var i = li.querySelector("img"); return i && i.naturalWidth ? i.naturalWidth / i.naturalHeight : 4 / 3; });
    var sum = [0]; ar.forEach(function (a) { sum.push(sum[sum.length - 1] + a); });
    var k = Math.max(1, Math.min(n, Math.round(sum[n] * (W < 600 ? 150 : 220) / W))), each = sum[n] / k;
    var best = [[0]], cut = [[0]], r, i, j;
    for (i = 1; i <= n; i++) best[0][i] = Infinity;
    for (r = 1; r <= k; r++) {
      best[r] = []; cut[r] = [];
      for (i = 0; i <= n; i++) {
        best[r][i] = Infinity;
        for (j = r - 1; j < i; j++) { var c = best[r - 1][j] + Math.pow(sum[i] - sum[j] - each, 2); if (c < best[r][i]) { best[r][i] = c; cut[r][i] = j; } }
      }
    }
    for (r = k, i = n; r > 0; r--) {
      j = cut[r][i];
      var high = (W - gap * (i - j - 1)) / (sum[i] - sum[j]);
      for (var x = j; x < i; x++) { lis[x].style.width = Math.floor(ar[x] * high) + "px"; lis[x].style.height = Math.floor(high) + "px"; }
      i = j;
    }
  }
  function album(ul) {
    var again = function () { lay(ul); };
    [].forEach.call(ul.querySelectorAll("img"), function (i) { whenKnown(i, again); });
    setTimeout(again, 0); window.addEventListener("resize", again);
    return ul;
  }
  /* ---------- photo sections that open large: click or tap, arrow keys, Esc. No words beside the pictures ---------- */
  function gallery(items) {
    return album(h("ul", { "class": "gallery album" }, items.map(function (it, i) {
      return h("li", {}, h("button", { type: "button", "class": "zoom", "aria-label": it.caption + (it.video ? " 영상 크게 보기" : " 크게 보기"), onclick: function () { lightbox(items, i, this); } },
        img(it.image, it.caption, false), it.video ? h("span", { "class": "play" }, icon("go")) : null));
    })));
  }
  /* ---------- the three statements and their Bible verses ---------- */
  var CREEDAT = { family: "camp.html", about: "about.html", pastor: "about.html" };
  function said(verse, ref) { return verse ? h("blockquote", {}, h("p", { text: verse }), h("cite", { text: ref })) : null; }
  function creed(place) {
    var x = list("statements").filter(function (s) { return f("statements", s, "place") === place; })[0];
    if (!x) return null;
    return h("figure", { "class": "creed " + place, id: "creed-" + place }, h("p", { "class": "where", text: f("statements", x, "label") }), h("p", { "class": "say", text: f("statements", x, "statement") }), f("statements", x, "accent") ? h("p", { "class": "accent", text: f("statements", x, "accent") }) : null,
      said(f("statements", x, "verse"), f("statements", x, "ref")), said(f("statements", x, "verse2"), f("statements", x, "ref2")));
  }
  function creedBand() {
    return h("section", { "class": "wrap creeds" }, h("ul", {}, list("statements").map(function (x) {
      var place = f("statements", x, "place");
      return h("li", { "class": place }, A(CREEDAT[place] + "#creed-" + place, {}, h("small", { text: f("statements", x, "label") }), h("strong", { text: place === "family" && f("statements", x, "accent") || f("statements", x, "statement") })));
    })));
  }
  function lightbox(items, at, from) {
    var stage = h("div", { "class": "stage" }), cap = h("p", { "class": "lcap" });
    var prev = h("button", { type: "button", "class": "lbtn prev", "aria-label": "이전 사진", onclick: function () { go(-1); } }, icon("left"));
    var next = h("button", { type: "button", "class": "lbtn next", "aria-label": "다음 사진", onclick: function () { go(1); } }, icon("right"));
    var shut = h("button", { type: "button", "class": "lbtn shut", text: "닫기", onclick: close });
    var box = h("div", { "class": "lightbox", role: "dialog", "aria-modal": "true", "aria-label": "사진 크게 보기" }, shut, prev, stage, next, cap);
    function show() {
      var it = items[at];
      stage.textContent = "";
      add(stage, it.video && src(it.video) ? h("video", { src: src(it.video), poster: src(it.image), controls: true, playsinline: true, autoplay: true, muted: true }) : img(it.image, it.caption, false));
      var v = stage.querySelector("video");
      if (v) { v.muted = true; v.play().catch(function () {}); }          /* the attribute alone does not mute a video made by script */
      cap.textContent = (at + 1) + " / " + items.length;
      prev.hidden = next.hidden = items.length < 2;
    }
    function go(d) { at = (at + d + items.length) % items.length; show(); }
    function key(ev) {
      if (ev.key === "Escape") close();
      else if (ev.key === "ArrowLeft") go(-1);
      else if (ev.key === "ArrowRight") go(1);
      else if (ev.key === "Tab") {
        var all = [].slice.call(box.querySelectorAll("button:not([hidden]), video"));
        var i = all.indexOf(document.activeElement);
        ev.preventDefault(); all[(i + (ev.shiftKey ? -1 : 1) + all.length) % all.length].focus();
      }
    }
    function close() { document.removeEventListener("keydown", key, true); box.remove(); document.body.classList.remove("boxed"); if (from) from.focus(); }
    box.addEventListener("click", function (ev) { if (ev.target === box || ev.target === stage) close(); });
    document.addEventListener("keydown", key, true);
    document.body.classList.add("boxed");
    add(document.body, box); show(); shut.focus();
  }
  function rowsOf(list_) { return list_.map(function (p) { return { image: f("photos", p, "image"), caption: f("photos", p, "caption"), video: f("photos", p, "video"), focus: f("photos", p, "focus") }; }); }
  function sect(title, id) {
    var s = h("section", { "class": "wrap block", id: id || null }, title ? h("h2", { text: title }) : null);
    for (var i = 2; i < arguments.length; i++) add(s, arguments[i]);
    return s;
  }
  function tpl(id) { var t = document.getElementById(id); return t ? t.content.cloneNode(true) : null; }
  function timesTable() {
    return h("table", { "class": "times" }, h("tbody", {}, list("worship").map(function (w) {
      return h("tr", {}, h("th", { scope: "row", text: f("worship", w, "name") }), h("td", { text: f("worship", w, "time") }, f("worship", w, "note") ? h("small", { text: " " + f("worship", w, "note") }) : null));
    })));
  }
  function phoneButtons() {
    var p = f("site", S, "phone");
    return h("p", { "class": "btns" }, A("tel:" + p, { "class": "btn" }, "전화하기"), A("sms:" + p, { "class": "btn ghost" }, "문자 보내기"), h("b", { "class": "num", text: p }));
  }
  function accountBlock() {
    var msg = h("span", { "class": "copied", role: "status" }), num = f("site", S, "account");
    return h("div", { "class": "account" }, h("p", {}, f("site", S, "bank") + " ", h("strong", { text: num }), h("br"), "예금주: " + f("site", S, "holder")),
      h("button", { type: "button", "class": "btn ghost", "data-copy": num, onclick: function () { copy(num, msg); } }, "계좌번호 복사"), msg);
  }
  function copy(text, msg) {
    var ok = function () { msg.textContent = " 복사했습니다."; }, no = function () { msg.textContent = " 복사하지 못했습니다. 직접 적어 주세요."; };
    if (navigator.clipboard) return navigator.clipboard.writeText(text).then(function () { ok(); return true; }, function () { no(); return false; });
    no(); return Promise.resolve(false);
  }
  function ytFrame(url, title) {
    if (FILE) return h("a", { "class": "btn ytout", href: url.replace("www.youtube-nocookie.com/embed/videoseries?list=", "www.youtube.com/playlist?list=").replace("www.youtube-nocookie.com/embed/", "www.youtube.com/watch?v=").replace(/[?&]autoplay=1/, ""), target: "_blank", rel: "noopener", text: "유튜브에서 보기: " + title });
    return h("iframe", { src: url, title: title, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" });
  }
  function ytId(u) { var m = String(u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : ""; }
  function videoCard(v) {
    var id = f("videos", v, "videoId"), title = f("videos", v, "title");
    if (!/^[\w-]{11}$/.test(id)) return null;
    var thumb = f("videos", v, "thumb") || "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    var box = h("div", { "class": "vthumb" });
    add(box, h("button", { type: "button", "data-video": id, "aria-label": title + " 재생", onclick: function () {
      if (FILE) { window.open("https://www.youtube.com/watch?v=" + id, "_blank", "noopener"); return; }
      box.textContent = ""; add(box, ytFrame("https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1", title));
    } }, img(thumb, ""), h("span", { "class": "play" }, icon("go"))));
    return h("li", { "class": "vcard", id: "v-" + id }, box, h("p", { "class": "vtitle", text: title }), h("small", { text: f("videos", v, "date") }));
  }
  function playlist() {
    var p = f("site", S, "playlist"), box = h("div", { "class": "player", id: "tvplayer" });
    if (!/^[\w-]{10,}$/.test(p)) return null;
    add(box, h("button", { type: "button", "aria-label": "최신 영상 재생", onclick: function () {
      if (FILE) { window.open("https://www.youtube.com/playlist?list=" + p, "_blank", "noopener"); return; }
      box.textContent = ""; add(box, ytFrame("https://www.youtube-nocookie.com/embed/videoseries?list=" + p + "&autoplay=1", "번덕살렘TV 최신 영상"));
    } }, h("span", { "class": "play" }, icon("go")), h("b", { text: "번덕살렘TV 최신 영상 재생" })));
    return box;
  }
  function newsCard(n) {
    var photos = f("campnews", n, "photos") || [], cover = photos[0] || (ytId(f("campnews", n, "youtube")) ? "https://i.ytimg.com/vi/" + ytId(f("campnews", n, "youtube")) + "/hqdefault.jpg" : "");
    return h("li", { "class": "ncard" }, A("campnews.html#" + n.id, {}, h("span", { "class": "cover" }, focus(img(cover, ""), photos[0] ? f("campnews", n, "focus") : ""), f("campnews", n, "video") || f("campnews", n, "youtube") ? h("span", { "class": "play" }, icon("go")) : null),
      h("span", { "class": "tag " + f("campnews", n, "camp"), text: campName(f("campnews", n, "camp")) || "캠프" }),
      h("strong", { text: f("campnews", n, "title") }), h("small", { text: newsDate(n) })));
  }
  function featured() {
    var all = campNews(); if (!all.length) return null;
    var top = all.filter(function (n) { return f("campnews", n, "featured"); })[0] || all[0];
    var photos = f("campnews", top, "photos") || [];
    return h("div", { "class": "feature" }, A("campnews.html#" + top.id, { "class": "fphoto" }, focus(img(photos[0], f("campnews", top, "title")), f("campnews", top, "focus"))),
      h("div", { "class": "ftext" }, h("span", { "class": "tag " + f("campnews", top, "camp"), text: campName(f("campnews", top, "camp")) || "캠프" }),
        h("h3", { text: f("campnews", top, "title") }), h("p", { text: f("campnews", top, "text").slice(0, 160) }),
        h("p", { "class": "btns" }, A("campnews.html#" + top.id, { "class": "btn", text: "자세히 보기" }), A("apply.html", { "class": "btn ghost", text: "캠프 신청" }))));
  }

  /* ---------- the banner: three small whole pictures on white, scene after scene ---------- */
  function altOf(path, spare) {
    var p = list("photos").filter(function (x) { return f("photos", x, "image") === path; })[0];
    return p ? f("photos", p, "caption") : spare;
  }
  function banner() {
    var items = bannersNow().filter(function (b) { return src(f("banners", b, "image2")); });
    if (!items.length) return null;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches, paused = reduced, now = 0, timers = [], SCENE = 6000;
    var rows = [];
    var scenes = items.map(function (b, i) {
      var title = f("banners", b, "title"), kicker = f("banners", b, "kicker"), sub = f("banners", b, "sub"), link = f("banners", b, "link");
      var row = h("span", { "class": "row3" }, [[f("banners", b, "image"), "l"], [f("banners", b, "image2"), "c"], [f("banners", b, "image3"), "r"]].map(function (x) {
        return src(x[0]) ? h("span", { "class": "place p-" + x[1] }, img(x[0], altOf(x[0], title), false)) : null;
      }));
      rows.push(row);
      var words = h("span", { "class": "bwords" }, kicker ? h("small", { text: kicker }) : null, h("strong", { text: title }), sub ? h("span", { text: sub }) : null);
      var li = h("li", { "class": "scene fx-" + (f("banners", b, "effect") || "mist"), "aria-hidden": i ? "true" : "false" });
      add(li, link ? A(link, { tabindex: i ? "-1" : null }, words, row) : h("span", {}, words, row));
      return li;
    });
    function fit(row) {
      var W = row.clientWidth - 20, imgs = [].slice.call(row.querySelectorAll("img")), gap = 12;
      if (W <= 0) return;
      var w = imgs.map(function (i) { return sizeOf(i, W); }), room = W - gap * (imgs.length - 1), sum = w.reduce(function (a, c) { return a + c; }, 0);
      var k = sum > room && sum * 0.82 <= room ? room / sum : 1;               /* a little smaller keeps one row */
      row.classList.toggle("stag", sum * k > room + 0.5);
      imgs.forEach(function (i, n) { if (w[n]) i.style.width = Math.floor(w[n] * k) + "px"; });
    }
    function fitAll() { rows.forEach(fit); }
    var dots = h("div", { "class": "dots" });
    var pbtn = h("button", { type: "button", "class": "pause", "aria-pressed": String(paused), "aria-label": "자동 넘김 멈춤", onclick: function () {
      paused = !paused; pbtn.setAttribute("aria-pressed", String(paused)); pbtn.textContent = ""; add(pbtn, icon(paused ? "go" : "pause")); run();
    } }, icon(paused ? "go" : "pause"));
    function run() {
      timers.forEach(clearTimeout); timers = [];
      var moving = !paused && !document.hidden;
      scenes.forEach(function (s, i) {
        s.classList.remove("on", "out", "still"); s.setAttribute("aria-hidden", String(i !== now));
        var a = s.querySelector("a"); if (a) { if (i === now) a.removeAttribute("tabindex"); else a.setAttribute("tabindex", "-1"); }
      });
      var s = scenes[now];
      void s.offsetWidth;                                                       /* so that the effect starts again */
      s.classList.add("on");
      if (!moving) s.classList.add("still");
      else if (scenes.length > 1) {
        timers.push(setTimeout(function () { s.classList.add("out"); }, SCENE - 1000));
        timers.push(setTimeout(function () { now = (now + 1) % scenes.length; run(); }, SCENE));
      }
      [].forEach.call(dots.children, function (d, i) { d.setAttribute("aria-current", String(i === now)); });
    }
    function show(n) { now = (n + scenes.length) % scenes.length; run(); }
    items.forEach(function (b, i) { add(dots, h("button", { type: "button", "aria-label": (i + 1) + "번째 배너", "aria-current": String(i === 0), onclick: function () { show(i); } })); });
    var box = h("section", { "class": "stage3", "aria-roledescription": "slider", "aria-label": "번덕뜰 사진" }, h("ul", { "class": "scenes" }, scenes), h("div", { "class": "ctrl" }, dots, pbtn));
    box.addEventListener("keydown", function (ev) { if (ev.key === "ArrowLeft") show(now - 1); else if (ev.key === "ArrowRight") show(now + 1); });
    document.addEventListener("visibilitychange", run);
    window.addEventListener("resize", fitAll);
    rows.forEach(function (row) { [].forEach.call(row.querySelectorAll("img"), function (i) { whenKnown(i, function () { fit(row); }); }); });
    setTimeout(function () { fitAll(); run(); }, 0);
    return box;
  }

  /* ---------- pages ---------- */
  var P = {};
  /* ---------- 특별 공지: one floating card on the home page, closed by X or Esc ---------- */
  function noticeNow() {
    var t = today();
    return list("notices").filter(function (n) { return f("notices", n, "on") && (f("notices", n, "since") || "") <= t && t <= (f("notices", n, "until") || "9999"); })[0];
  }
  function kept(box, key, value) {
    try { if (value === undefined) return window[box].getItem(key); window[box].setItem(key, value); } catch (e) { /* storage closed: the card just shows again */ }
    return null;
  }
  function notice(where) {
    var n = noticeNow();
    if (!n) return;
    var key = "bdt-notice-" + n.id, title = f("notices", n, "title"), open = null;
    var chip = h("button", { type: "button", "class": "notice-chip", text: title, onclick: function () { show(true); } });
    chip.hidden = true;
    add(where, chip);
    function show(asked) {
      if (open) return;
      var phone = window.matchMedia("(max-width:700px)").matches, v = null, sound = null;
      var film = src(f("notices", n, "video")), picture = src(f("notices", n, "image"));
      var tick = h("input", { type: "checkbox" });
      var shut = h("button", { type: "button", "class": "notice-x", "aria-label": "공지 닫기", text: "✕", onclick: close });
      if (film) {
        v = h("video", { src: film, poster: picture, controls: true, playsinline: true, preload: "metadata", "aria-label": title + " 영상" });
        v.muted = true;
        sound = h("button", { type: "button", "class": "btn big notice-sound", text: "🔊 소리 켜기", onclick: function () { v.muted = !v.muted; if (!v.muted) v.play().catch(function () {}); } });
        v.addEventListener("volumechange", function () {
          sound.textContent = v.muted ? "🔊 소리 켜기" : "🔇 소리 끄기";
          if (!v.muted) document.dispatchEvent(new CustomEvent("bdt-sound"));          /* any background music stops */
        });
        v.addEventListener("error", function () {           /* a missing or broken film: the picture stands in its place */
          if (picture) v.replaceWith(h("img", { "class": "notice-pic", src: picture, alt: title })); else v.remove();
          sound.remove();
        });
      }
      var card = h("div", { "class": "notice-card" + (v ? " film" : ""), role: "dialog", "aria-modal": phone ? "true" : null, "aria-labelledby": "notice-title" },
        h("div", { "class": "notice-head" }, h("img", { "class": "own", src: src("img/logo.svg"), alt: "" }), h("div", {}, h("small", { text: "특별 공지" }), h("h2", { id: "notice-title", text: title })), shut),
        v || (picture ? h("img", { "class": "notice-pic", src: picture, alt: title }) : null), sound,
        paras(f("notices", n, "text")), f("notices", n, "link") ? h("p", {}, A(f("notices", n, "link"), { "class": "btn ghost", text: "자세히 보기" })) : null,
        h("label", { "class": "notice-today" }, tick, " 오늘 하루 보지 않기"));
      var box = phone ? h("div", { "class": "notice-shade" }, card) : card;
      if (v) v.addEventListener("loadedmetadata", function () { if (v.videoHeight) card.style.setProperty("--ar", v.videoWidth / v.videoHeight); });
      function close() {
        if (!open) return;
        kept("sessionStorage", key, "1");
        if (tick.checked) kept("localStorage", key, today());
        document.removeEventListener("keydown", keys);
        if (v) v.pause();
        box.remove(); open = null;
        chip.hidden = false; chip.focus({ preventScroll: true });
      }
      function keys(ev) {
        if (document.body.classList.contains("boxed")) return;              /* a large photo is open above */
        if (ev.key === "Escape") return close();
        if (ev.key !== "Tab" || !phone) return;
        var all = [].slice.call(card.querySelectorAll("button, video, a, input")), i = all.indexOf(document.activeElement);
        ev.preventDefault(); all[(i + (ev.shiftKey ? -1 : 1) + all.length) % all.length].focus();
      }
      document.addEventListener("keydown", keys);
      add(document.body, box); open = box; chip.hidden = true;
      if (v && !window.matchMedia("(prefers-reduced-motion:reduce)").matches) v.play().catch(function () {});
      if (phone || asked) shut.focus({ preventScroll: true });
    }
    if (kept("sessionStorage", key) || kept("localStorage", key) === today()) chip.hidden = false;
    else show(false);
  }
  /* a browser that cannot keep the "off" choice (blocked or full storage) gets no automatic start at all: only the button */
  function canKeep() {
    try { window.localStorage.setItem("bdt-music-probe", "off"); window.localStorage.removeItem("bdt-music-probe"); return true; } catch (e) { return false; }
  }
  /* ---------- quiet background music: a page with a file gets one small button; never two sounds ---------- */
  function music(m) {
    var rec = list("music").filter(function (x) { return f("music", x, "page") === PAGE && f("music", x, "on"); })[0];
    var file = rec ? src(f("music", rec, "file")) : "";
    if (!file) return;
    var title = f("music", rec, "title"), vol = Number(f("music", rec, "volume") || 35);
    vol = Math.max(5, Math.min(100, vol)) / 100;
    var audio = null, fade = 0, playing = false, waiting = false;
    var btn = h("button", { type: "button", "class": "music-btn", "aria-pressed": "false", text: "♪ 음악", title: title, "aria-label": "배경음악 " + title + " 켜기" });
    var bar = h("div", { "class": "music-bar" }, btn);
    m.insertBefore(bar, m.firstChild);
    function show(on) {
      playing = on;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", "배경음악 " + title + (on ? " 끄기" : " 켜기"));
      btn.textContent = on ? "♪ 음악 끄기" : "♪ 음악";
    }
    function stop() { clearInterval(fade); if (audio) audio.pause(); show(false); }
    function loud() { return [].some.call(document.querySelectorAll("video"), function (v) { return !v.paused && (!v.muted || v.classList.contains("pagemovie")); }); }
    function quiet() {                                   /* the button was pressed: every other sound stops first */
      [].forEach.call(document.querySelectorAll("video"), function (v) { if (!v.muted || v.classList.contains("pagemovie")) v.pause(); });
      [].forEach.call(document.querySelectorAll("iframe"), function (i) { if (/youtube/.test(i.src)) i.src = i.src.replace(/([?&])autoplay=1&?/, "$1"); });
    }
    function start() {
      if (!audio) {
        audio = new Audio(file); audio.loop = true;
        audio.addEventListener("error", function () { stop(); bar.remove(); unwait(); });        /* no file: the page is as before */
      }
      clearInterval(fade);
      audio.volume = 0;
      show(true);
      return audio.play().then(function () {
        if (!playing) return audio.pause();             /* stopped while the file was still coming */
        var step = 0;
        clearInterval(fade);
        fade = setInterval(function () { step += 1; audio.volume = vol * step / 20; if (step >= 20) clearInterval(fade); }, 100);
      });
    }
    function unwait() { waiting = false; document.removeEventListener("click", first, true); document.removeEventListener("touchend", first, true); document.removeEventListener("keydown", first, true); }
    function first(ev) {                                  /* a page may only sound after the visitor touches it */
      var t = ev.target;
      if (!waiting || btn.contains(t) || (ev.type === "keydown" && /^(Tab|Escape|Shift)$/.test(ev.key))) return;
      if (t.closest && t.closest("a, video, iframe, [data-video], .player, .notice-sound")) return;      /* leaving, or a film */
      if (loud()) return;
      unwait();
      start().catch(function () { show(false); waiting = true; listen(); });
    }
    function listen() { document.addEventListener("click", first, true); document.addEventListener("touchend", first, true); document.addEventListener("keydown", first, true); }
    btn.addEventListener("click", function () {
      unwait();
      if (playing) { stop(); kept("localStorage", "bdt-music", "off"); return; }
      quiet(); kept("localStorage", "bdt-music", "on");
      start().catch(function () { show(false); });
    });
    function hush() { unwait(); stop(); }
    function film(ev) { var v = ev.target; if (v && v.tagName === "VIDEO" && !v.paused) { if (!v.muted) hush(); else if (v.classList.contains("pagemovie") && playing) stop(); } }
    document.addEventListener("play", film, true);
    document.addEventListener("volumechange", film, true);
    document.addEventListener("bdt-sound", hush);
    document.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest('[data-video], .player button, a[href^="tel:"], a.ytout')) hush(); }, true);
    document.addEventListener("visibilitychange", function () { if (document.hidden) hush(); });
    var saving = (navigator.connection && navigator.connection.saveData) || window.matchMedia("(prefers-reduced-data:reduce)").matches;
    if (kept("localStorage", "bdt-music") !== "off" && !saving && canKeep()) { waiting = true; listen(); }
  }

  P.index = function (m) {
    var booking = campDates().filter(function (d) { return d.own && d.pick; });
    var news = newsSorted().slice(0, 4 - booking.length);
    add(m, h("h1", { "class": "sr", text: f("site", S, "name") }));
    add(m, banner());
    add(m, creedBand());
    add(m, h("section", { "class": "wrap newsrow" }, h("aside", { "class": "newsbox" },
      h("h2", {}, A("news.html", {}, "교회 소식", h("b", { text: "+" }))),
      h("ul", {}, booking.map(function (d) { return h("li", { "class": "booking" }, A("apply.html#" + d.code, {}, h("span", { text: Number(d.start.slice(5, 7)) + "월 캠프 접수 중 · " + md(d.close) + "까지" }), h("small", { text: "신청하기" }))); }),
        news.map(function (n) { return h("li", {}, A("news.html#" + n.id, {}, h("span", { text: f("news", n, "title") }), h("small", { text: f("news", n, "date") }))); }),
        videos().slice(0, 4 - booking.length - news.length).map(function (v) { return h("li", {}, A("tv.html#v-" + f("videos", v, "videoId"), {}, h("span", { text: "영상 · " + f("videos", v, "title") }), h("small", { text: f("videos", v, "date") }))); })))));
    var vs = videos();
    var tiles = [["bulletin.html", "금주의 주보", "paper", "t1"], ["worship.html", "예배 안내", "clock", "t2"], ["offering.html", "온라인 헌금 안내", "gift", "t3"],
      ["welcome.html", "새가족 안내", "hand", "t4"], ["campnews.html", "캠프 소식", "photo", "t5"], ["way.html", "오시는 길", "pin", "t6"],
      ["study.html", "주간 성경공부(설교말씀 중심)", "book", "t2"], ["counsel.html", "신앙상담·심방", "talk", "t4"], ["theology.html", "신학공부", "book", "t5"]];
    add(m, h("section", { "class": "lav" }, h("div", { "class": "wrap trio" },
      h("div", { "class": "pastor" }, A(vs.length ? "tv.html#v-" + f("videos", vs[0], "videoId") : "tv.html", { "class": "pcard" }, photos("card").slice(0, 1).map(function (p) { return img(f("photos", p, "image"), f("site", S, "pastor") + " 담임목사"); }),
        h("span", { "class": "mag" }, h("b", { text: f("site", S, "pastor") + " 담임목사" }), " 주일설교")), A("about.html", { "class": "pill line", text: "담임목사 인사말 ▸" })),
      h("div", { "class": "three" }, A("tv.html", { "class": "indigo" }, h("span", { text: "번덕살렘TV" }), icon("play")),
        A(f("site", S, "instagramUrl"), { "class": "indigo insta", target: "_blank" }, h("span", { text: "인스타그램" }), icon("insta")),
        campLinks().map(function (x) { return A(x[0], { "class": "indigo" }, h("span", { text: x[1] }), icon(x[2] === "family" ? "fire" : "tree")); })),
      h("ul", { "class": "tiles" }, tiles.map(function (t) { var w = t[0] === "bulletin.html" && newest(); return h("li", {}, A(t[0], { "class": t[3] }, h("span", { text: t[1] }), icon(t[2]), w ? h("small", { text: day(w.date).slice(5) + " " + w.name }) : null)); })))));
    var top = campNews().filter(function (n) { return f("campnews", n, "featured"); })[0] || campNews()[0];
    add(m, sect("캠프 소식", "campfeature", featured(), h("ul", { "class": "ncards" }, campNews().filter(function (n) { return !top || n.id !== top.id; }).slice(0, 4).map(newsCard)),
      h("p", { "class": "more" }, A("campnews.html", { text: "캠프 소식 더 보기 ▸" }))));
    add(m, sect("사진으로 보는 번덕뜰", "gallery", album(h("ul", { "class": "mosaic album" }, photos("").slice(0, 8).map(function (p) {
      return h("li", {}, img(f("photos", p, "image"), f("photos", p, "caption"), false));
    })))));
    var track = h("ul", { "class": "track" }, list("quicklinks").filter(function (q) { return !gone(f("quicklinks", q, "url")); }).map(function (q) { return h("li", {}, A(f("quicklinks", q, "url"), { text: f("quicklinks", q, "label") })); }));
    var move = function (d) { track.scrollBy({ left: d * track.clientWidth * 0.75, behavior: "smooth" }); };
    add(m, h("section", { "class": "wrap carousel" }, h("button", { type: "button", "aria-label": "이전", onclick: function () { move(-1); } }, icon("left")), track,
      h("button", { type: "button", "aria-label": "다음", onclick: function () { move(1); } }, icon("right"))));
  };
  P.about = function (m) {
    add(m, head("교회소개"));
    var about = movie(f("site", S, "aboutFilm"), f("site", S, "aboutFilmPoster"), f("site", S, "name") + " 영상", f("site", S, "aboutSongUrl"), f("site", S, "aboutSongTitle"));
    if (about) add(m, sect("", "movie", about));
    add(m, sect("인사말", "greeting", h("div", { "class": "split" }, rowsOf(photos("pastor").slice(0, 1)).map(function (p) { return img(p.image, f("site", S, "pastor") + " 담임목사 " + p.caption); })[0] || h("span"),
      h("div", {}, h("p", { "class": "motto", text: f("site", S, "motto") }), greeting(f("site", S, "greeting")), h("p", { "class": "sign", text: "담임 " + f("site", S, "pastor") + " 목사" })))));
    add(m, sect("담임목사", "pastor", creed("pastor"), photos("pastor").length > 1 ? gallery(rowsOf(photos("pastor").slice(1))) : null));
    add(m, sect("", "direction", creed("about")));
    add(m, sect("번덕뜰교회", "about", paras(f("site", S, "about")), h("h3", { text: "교회의 목적" }), paras(f("site", S, "purpose")), h("h3", { text: "교단" }), denomination()));
    add(m, sect("사진으로 보는 교회", "photos", gallery(rowsOf(photos("about")))));
  };
  P.worship = function (m) {
    add(m, head("예배 안내"));
    add(m, sect("", null, tpl("verse")));
    add(m, sect("예배 시간", "times", timesTable(), h("p", { "class": "btns" }, A("way.html", { "class": "btn", text: "오시는 길" }))));
  };
  P.tv = function (m) {
    add(m, head("번덕살렘TV"));
    add(m, sect("최신 영상", null, playlist(), h("p", { "class": "btns" }, A(f("site", S, "youtubeUrl"), { "class": "btn", text: "유튜브에서 번덕살렘TV 보기" }))));
    add(m, sect("번덕뜰소풍", "short", shortFrame("fhqrjSUKxnQ", "번덕뜰소풍")));
    add(m, sect("영상 모음", "archive", h("ul", { "class": "vgrid" }, videos().map(videoCard))));
  };
  function shortFrame(id, title) {                       /* a vertical YouTube Short: loads late, never plays by itself */
    var fr = ytFrame("https://www.youtube-nocookie.com/embed/" + id, title);
    if (FILE) return h("p", { "class": "btns" }, fr);
    fr.setAttribute("loading", "lazy");
    return h("div", { "class": "player short" }, fr);
  }
  P.bulletin = function (m) {
    add(m, head("금주의 주보"));
    var view = weekView(), base = bulletinBase();
    function card(b) {
      return h("li", {}, A(bulletinFor(b), { "class": "bopen" }, h("small", { text: day(b.date) + " " + b.name + " " + b.issue }), h("strong", { text: b.title }), h("span", { text: b.ref }), h("em", { text: "주보 열기 →" })),
        A("study.html#" + b.date, { "class": "bstudy", text: "성경공부 함께하기" }));
    }
    function block(title, items, empty) { return sect(title, null, items.length ? h("ul", { "class": "bcards" }, items.map(card)) : h("p", { text: empty })); }
    if (!view) { add(m, sect("", null, h("p", { text: "주보 자료를 아직 불러오지 못했습니다. 주보 사이트에서 보실 수 있습니다." }), h("p", { "class": "btns" }, A(base, { "class": "btn", text: "주보 사이트 열기" })))); return; }
    if (view.next.length) add(m, block("다음 주일 주보", view.next));
    if (view.old) add(m, block("가장 최근 주보", [view.old]));
    else { add(m, block("이번 주 주보", view.cur ? [view.cur] : [], "이번 주 주보는 아직 올라오지 않았습니다.")); add(m, block("지난 주 주보", view.last, "지난 주 주보가 없습니다.")); }
  };
  function schedules(code) {
    var all = campDates().filter(function (d) { return d.code === code; });
    if (!all.length) return h("p", { "class": "soon", text: "다음 캠프 일정 준비 중입니다." });
    return h("table", { "class": "times dates" }, h("thead", {}, h("tr", {}, ["캠프 날짜", "접수 기간", "상태"].map(function (t) { return h("th", { scope: "col", text: t }); }))),
      h("tbody", {}, all.map(function (d) {
        return h("tr", { "data-date": d.start }, h("td", {}, h("span", { text: d.label }), d.place ? h("small", { text: d.place }) : null, d.program ? paras(d.program) : null),
          h("td", { text: d.own && d.pick ? "지금부터 " + md(d.close) + "까지" : md(d.open) + "~" + md(d.close) }), h("td", {}, h("b", { text: d.state }), d.note ? h("small", { text: d.note }) : null));
      })));
  }
  function campPage(m, code) {
    var c = list("camps").filter(function (x) { return f("camps", x, "code") === code; })[0];
    if (!c) {
      var other = campLinks()[0];
      document.title = "준비 중 | " + f("site", S, "name");
      if (!document.querySelector('meta[name="robots"]')) add(document.head, h("meta", { name: "robots", content: "noindex" }));
      add(m, sect("준비 중입니다", "soon", other ? h("p", {}, A(other[0], { "class": "btn", text: other[1] + " 보기" })) : null));
      return;
    }
    document.title = f("camps", c, "name") + " | " + f("site", S, "name");
    add(m, head(f("camps", c, "name"), code === "family" ? "camp" : code));
    var purpose = String(f("camps", c, "purpose")).split("\n").filter(Boolean);
    var ask = function () { return h("p", { "class": "btns topask" }, A("apply.html#" + code, { "class": "btn big", text: "신청하기" }), A("tel:" + f("site", S, "phone"), { "class": "btn big ghost", text: "전화 문의" }), A("sms:" + f("site", S, "phone"), { "class": "btn big ghost", text: "문자 문의" })); };
    var film = movie(f("camps", c, "film"), f("camps", c, "filmPoster"), f("camps", c, "name") + " 영상");
    if (film) add(m, sect("", "movie", film));
    add(m, sect("", "statement", creed(code)));
    add(m, sect(f("camps", c, "intro"), "intro", ask(), code === "family" && purpose.length ? h("div", { "class": "gospel" }, h("strong", { text: purpose[0] }), purpose.slice(1).map(function (t) { return h("p", { text: t }); })) : paras(purpose.join("\n")), purpose.length ? null : h("p", {}, A("about.html#about", { text: "번덕뜰교회 소개 보기" }))));
    var steps = String(f("camps", c, "steps")).split("→").map(function (x) { return x.trim(); }).filter(Boolean);
    add(m, sect("참가 방법 " + steps.length + "단계", "steps", h("ol", { "class": "steps" }, steps.map(function (t, i) { return h("li", {}, h("b", { text: String(i + 1) }), h("span", { text: t })); }))));
    var rows = [["대상", f("camps", c, "target")], ["참가비", f("camps", c, "fee")]];
    add(m, sect("참가 안내", "info", h("table", { "class": "times" }, h("tbody", {}, rows.map(function (r) { return h("tr", {}, h("th", { scope: "row", text: r[0] }), h("td", { text: r[1] })); }))),
      paras(f("camps", c, "conditions")), f("camps", c, "banned") ? h("div", { "class": "notice" }, paras(f("camps", c, "banned"))) : null));
    var sample = String(f("camps", c, "sample")).split("\n").filter(Boolean);
    var news = campNews().filter(function (n) { var k = f("campnews", n, "camp"); return k === code || k === "both" || k === "scene"; }).slice(0, 4);
    var covers = news.map(function (n) { return (f("campnews", n, "photos") || [])[0]; });
    var mine = photos("camp").filter(function (p) { return covers.indexOf(f("photos", p, "image")) < 0; });
    if (code === "family" && mine.length) {
      var groups = [];                                        /* the groups only set the order: no headings */
      mine.forEach(function (p) { var g = f("photos", p, "group"); if (groups.indexOf(g) < 0) groups.push(g); });
      add(m, sect("캠프 사진", "photos", gallery(rowsOf([].concat.apply([], groups.map(function (g) { return mine.filter(function (p) { return f("photos", p, "group") === g; }); }))))));
    }
    add(m, sect("캠프 일정", "schedule", schedules(code), h("p", { "class": "maychange", text: MAYCHANGE }), h("p", { text: "장소: " + f("site", S, "campPlace") })));
    if (sample.length) add(m, sect(sample[0], "sample", sample.slice(1).map(function (t) { return h("p", { text: t }); })));
    add(m, sect("신청서 양식", "ask", f("camps", c, "extraForm") ? h("p", {}, A(f("camps", c, "extraForm"), { text: f("camps", c, "extraFormLabel") }), " · ", A("forms/application.pdf", { text: "신청서 양식 (PDF)" }))
      : h("p", {}, A("forms/application.pdf", { text: "신청서 양식 (PDF, 인쇄용)" }))));
    add(m, sect("캠프 소식", null, h("ul", { "class": "ncards" }, news.map(newsCard)),
      h("p", { "class": "more" }, A("campnews.html", { text: "더 보기 ▸" }))));
  }
  /* one film made from a page's photos and clips, first under the header picture. It starts by itself only without sound;
     not at all for a visitor who asked for less motion or data: then the poster stands still. */
  function movie(film, poster, name, songUrl, songTitle) {
    if (!film || !src(film)) return null;
    var still = window.matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection && navigator.connection.saveData) || window.matchMedia("(prefers-reduced-data:reduce)").matches;
    var v = h("video", { "class": "pagemovie", src: src(film), poster: src(poster), controls: true, playsinline: true, preload: still ? "none" : "metadata", "aria-label": name });
    v.muted = true; v.defaultMuted = true;
    if (!still) { v.autoplay = true; v.addEventListener("loadedmetadata", function () { if (v.paused && v.currentTime === 0) v.play().catch(function () {}); }, { once: true }); }
    var sound = h("button", { type: "button", "class": "btn big", "data-video": "film", text: "소리 켜고 처음부터 보기", onclick: function () {
      document.dispatchEvent(new Event("bdt-sound"));                       /* the page music stops first */
      v.currentTime = 0; v.muted = false; v.play().catch(function () {});
    } });
    var big = h("button", { type: "button", "class": "btn ghost", "data-video": "big", text: "크게 보기", onclick: function () { v.pause(); lightbox([{ image: poster, video: film, caption: name }], 0, this); } });
    var song = songUrl && songTitle && link(songUrl) ? A(songUrl, { target: "_blank", rel: "noopener", text: "찬양 듣기: " + songTitle + " (유튜브)", onclick: function () { v.pause(); } }) : null;
    return h("figure", { "class": "moviebox" }, v, h("p", { "class": "btns" }, sound, big), song ? h("p", { "class": "songlink" }, song) : null);
  }
  P.camp = function (m) { campPage(m, "family"); };
  P.healing = function (m) { campPage(m, "healing"); };
  P.campnews = function (m) {
    add(m, head("캠프 소식"));
    var view = h("div", {}); add(m, view);
    function draw() {
      view.textContent = "";
      var id = location.hash.slice(1), n = campNews().filter(function (x) { return x.id === id; })[0];
      if (!n) {
        add(view, sect("", null, featured()));
        var lead = campNews().filter(function (x) { return f("campnews", x, "featured"); })[0] || campNews()[0];
        add(view, campNews().length > 1 ? sect("다른 소식", "all", h("ul", { "class": "ncards" }, campNews().filter(function (x) { return x.id !== lead.id; }).map(newsCard))) : campNews().length ? null : sect("", null, h("p", { text: "아직 올린 소식이 없습니다." })));
        return;
      }
      var y = ytId(f("campnews", n, "youtube")), v = src(f("campnews", n, "video"));
      add(view, h("article", { "class": "wrap block detail" }, h("span", { "class": "tag " + f("campnews", n, "camp"), text: campName(f("campnews", n, "camp")) || "캠프" }),
        h("h2", { text: f("campnews", n, "title") }), h("small", { text: newsDate(n) }), paras(f("campnews", n, "text")),
        v ? h("video", { src: v, controls: true, playsinline: true, muted: true, preload: "metadata", poster: /^media\//.test(f("campnews", n, "video")) ? src(f("campnews", n, "video").replace("media/", "img/").replace(".mp4", ".webp")) : null }) : null,
        y ? h("div", { "class": "player" }, ytFrame("https://www.youtube-nocookie.com/embed/" + y, f("campnews", n, "title"))) : null,
        gallery((f("campnews", n, "photos") || []).map(function (p, i) { return { image: p, caption: f("campnews", n, "title") + " " + (i + 1) }; })),
        h("p", { "class": "btns" }, A("campnews.html", { "class": "btn ghost", text: "목록으로" }), A("apply.html", { "class": "btn", text: "캠프 신청" }))));
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", draw); draw();
  };
  P.news = function (m) {
    add(m, head("교회 소식"));
    add(m, sect("", null, h("ul", { "class": "nlist" }, newsSorted().map(function (n) {
      return h("li", { id: n.id }, h("h3", { text: f("news", n, "title") }), h("small", { text: f("news", n, "date") }), paras(f("news", n, "body")));
    }))));
  };
  P.confirmed = function (m) {
    add(m, head("참가 확정자"));
    var days = Number(f("site", S, "hideDays") || 0);
    var rows = list("confirmed").filter(function (r) { return f("confirmed", r, "consent") === true && f("confirmed", r, "end") && today() <= addDays(f("confirmed", r, "end"), days); });
    add(m, sect("명단", "list", h("p", { text: "명단 게시에 동의하신 대표자만, 이름을 가려서 보여 드립니다." }), rows.length ? h("table", { "class": "times" },
      h("thead", {}, h("tr", {}, ["참가자", "캠프", "날짜"].map(function (t) { return h("th", { scope: "col", text: t }); }))),
      h("tbody", {}, rows.map(function (r) {
        var others = Number(f("confirmed", r, "size")) - 1;
        return h("tr", {}, h("td", { text: mask(f("confirmed", r, "name")) + (others > 0 ? " 외 " + others + "명" : "") }), h("td", { text: campName(f("confirmed", r, "camp")) }),
          h("td", { text: range(f("confirmed", r, "start"), f("confirmed", r, "end")) }));
      }))) : h("p", { "class": "soon", text: "확정된 명단이 아직 없습니다." })));
  };
  P.welcome = function (m) {
    add(m, head("새가족 안내"));
    add(m, sect("처음 오시는 분께", "consult", h("p", { text: f("site", S, "welcome") }), h("p", { text: "신앙상담은 " + f("site", S, "pastor") + " 목사에게 전화나 문자로 연락해 주세요." }), phoneButtons()));
    add(m, sect("예배 시간", null, timesTable()));
  };
  P.offering = function (m) {
    add(m, head("헌금 안내"));
    add(m, sect("온라인 헌금", "offering", accountBlock()));
  };
  P.way = function (m) {
    add(m, head("오시는 길"));
    add(m, sect("주소", "way", h("p", { "class": "addr", text: f("site", S, "address") }), h("p", { text: "내비게이션에서 “번덕뜰”을 검색하셔도 됩니다." }),
      h("p", { "class": "btns" }, A(f("site", S, "mapUrl"), { "class": "btn", text: "지도에서 보기" }), A("tel:" + f("site", S, "phone"), { "class": "btn ghost", text: "전화하기" }))));
  };
  /* an open form asks for the schedule and the settings again; a failed or odd answer keeps the last data */
  function refresh() {
    if (preview || FILE) return Promise.resolve();
    return Promise.all([get("content/schedule.json"), get("content/site.json")]).then(function (a) {
      if (!Array.isArray(a[0]) || !a[1] || !a[1].phone) return;
      DB.schedule = a[0];
      Object.keys(S).forEach(function (k) { delete S[k]; });
      Object.keys(a[1]).forEach(function (k) { S[k] = a[1][k]; });
    }).catch(function () {});
  }
  function formUi() { return { h: h, add: add, safeUrl: safeUrl, camps: list("camps"), f: f, site: S, copy: copy, dates: campDates, refresh: refresh, today: today, md: md, mayChange: MAYCHANGE, localView: FILE ? String(window.BDT_MADE || "알 수 없음") : "" }; }
  P.apply = function (m) {
    add(m, head("캠프 신청"));
    var box = h("div", { "class": "wrap block", id: "applybox" }); add(m, box);
    window.BDT_APPLY(box, formUi());
  };
  P.consent = function (m) {
    add(m, head("참가 결정자 사전 동의"));
    var box = h("div", { "class": "wrap block", id: "applybox" }); add(m, box);
    window.BDT_CONSENT(box, formUi());
  };
  P.privacy = function (m) {
    var keep = f("site", S, "keepDays") || 30, p = f("site", S, "phone");
    add(m, head("개인정보처리방침"));
    var sec = function (t, lines) { return [h("h3", { text: t }), lines.map(function (l) { return h("p", { text: l }); })]; };
    add(m, sect(f("site", S, "name") + " 개인정보처리방침", "policy",
      sec("1. 처리 목적", ["1차 신청: " + list("camps").map(function (c) { return f("camps", c, "name"); }).join("·") + " 신청의 접수, 전화상담, 확인·평가와 결정 안내.", "참가 결정 뒤 사전 동의: 참가 약속(금연·아동 안전보호 의무·예배 참석) 확인과 최종 확정. 동의하신 경우에 한해 참가 확정자 명단(가린 이름) 게시와 홍보용 사진·영상 촬영·게시."]),
      sec("2. 처리하는 항목", ["공통: 캠프 날짜, 성명, 나이, 지역(시·군), 연락처, 신청동기."].concat(list("camps").map(function (c) { return f("camps", c, "privacyLine"); }).filter(Boolean), ["만 14세 미만: 법정대리인의 성명, 연락처, 동의.", "사전 동의: 대표자 성명, 연락처, 캠프 날짜, 인원, 각 항목의 동의 여부, (동의하신 경우) 사진·영상.", "민감정보: 신앙·교회에 관한 정보(별도 동의를 받습니다).", "주민등록번호, 상세 주소, 건강정보는 받지 않습니다."])),
      sec("3. 받는 방법", ["휴대전화 문자와 이메일(" + f("site", S, "email") + ")로 받습니다. 인쇄한 종이 신청서를 직접 내실 수도 있습니다."]),
      sec("4. 처리와 보유 기간", ["참가하신 캠프가 끝난 뒤 " + keep + "일까지 보관하고 지웁니다. 참가하지 않게 된 경우에는 그 결정 뒤 " + keep + "일까지 보관하고 지웁니다.", "게시에 동의하신 홍보용 사진·영상은 동의를 철회하실 때까지 게시합니다.", "확정자 명단의 표시 기간은 캠프가 끝난 뒤 " + (f("site", S, "hideDays") || 0) + "일까지입니다. 화면에서는 기간이 지나면 바로 사라지고, 파일에서는 관리자가 지울 때 없어지며, 변경 기록에는 가린 이름이 남을 수 있습니다."]),
      sec("5. 제3자 제공·처리 위탁과 파기", ["받은 신청 내용은 다른 곳에 제공하거나 처리를 맡기지 않습니다. 이메일은 네이버 메일 서비스로 받습니다.", "보유 기간이 끝나면 받은 문자·메일·종이 신청서를 지우거나 찢어 버립니다."]),
      sec("6. 민감정보의 공개 가능성과 비공개 선택", ["확정자 명단에 실리면 캠프 참가 사실로 신앙이 짐작될 수 있습니다. '명단 게시'에 동의하지 않으면 싣지 않으며, 동의하지 않아도 참가에는 아무 불이익이 없습니다."]),
      sec("7. 정보주체와 법정대리인의 권리", ["언제든지 열람, 정정, 삭제, 처리정지와 동의 철회를 요청하실 수 있습니다. 아래 연락처로 알려 주세요."]),
      sec("8. 개인정보 보호책임자", [f("site", S, "pastor") + " 목사 · " + p]),
      sec("10. 신앙상담·심방·가정예배·기도 요청", ["목적: 요청을 받고 연락드리기 위함. 항목: 성명, 연락처, 요청 종류, 원하는 날짜와 시간, 장소(심방·가정예배), 남기신 말씀.", "신앙에 관한 내용은 민감정보이므로 따로 동의를 받습니다. 이 홈페이지에는 저장하지 않으며, 보내신 문자·메일은 요청하신 일을 마친 뒤 지웁니다."]),
      sec("9. 이 홈페이지의 자동 수집 장치", ["이 홈페이지는 방문 분석 도구와 쿠키를 쓰지 않고, 신청서에 적은 내용을 저장하거나 서버로 보내지 않습니다. 내용은 신청하시는 분의 휴대전화에서 문자 등으로 직접 보냅니다.", "영상을 재생하면 유튜브(Google)가 그 회사의 방침에 따라 정보를 수집할 수 있습니다."])));
  };

  function get(path) {
    return fetch(ROOT + path, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
  }
  /* ---------- this week's and last week's bulletin, from the one file the bulletin builder writes ---------- */
  var WEEKS = null;
  function bulletinBase() { var u = String(f("site", S, "bulletinUrl") || ""); return /^https:\/\//.test(u) ? u.replace(/\/?$/, "/") : ""; }
  function bulletinFor(b) {                              /* weeks kept on this site, the rest on the bulletin site */
    if (["w/2026-12-31/", "w/2026-12-27/", "w/2026-12-25/", "w/2026-12-20/"].indexOf(b.url) >= 0) return new URL(b.url, location.href).href;
    var base = bulletinBase(); return base ? base + (b.url || "") : "";
  }
  function day(d) { return d.replace(/-/g, "."); }
  function isText(x) { return typeof x === "string"; }
  function isDay(d) {                                    /* a real day of the calendar, not only the shape of one */
    if (!isText(d) || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    var t = new Date(d + "T00:00:00Z");
    return !isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
  }
  function all_(list_, good) { return Array.isArray(list_) && list_.every(function (x) { return !!x && good(x); }); }
  function goodBulletin(b) {
    return isDay(b.date) && ["title", "issue", "name", "url", "ref", "sentence"].every(function (k) { return isText(b[k]); }) &&
      all_(b.passages, function (p) { return isText(p.ref) && all_(p.verses, function (v) { return Array.isArray(v) && typeof v[0] === "number" && isText(v[1]); }) && p.verses.length > 0; }) &&
      all_(b.days, function (d) { return isDay(d.date) && isText(d.label); }) &&
      !!b.html && ["sermon", "bible", "study"].every(function (k) { return isText(b.html[k]) && !!b.html[k]; }) && (b.html.reading === undefined || isText(b.html.reading));
  }
  function goodWeeks(w) {
    return w && w.version === 1 && (w.built === undefined || isText(w.built)) && all_(w.bulletins, goodBulletin) && w.bulletins.length ? w : null;
  }
  /* which copy is newer: the newest bulletin date, then the time the file was built */
  function stamp(w) { return w.bulletins.map(function (b) { return b.date; }).sort().pop() + "|" + (w.built || ""); }
  function loadWeeks() {
    var local = new Promise(function (ok) {
      if (!FILE) { fetch(ROOT + "data/weeks.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(ok, function () { ok(null); }); return; }
      var tag = h("script", { src: ROOT + "data/weeks.js" });
      tag.onload = function () { ok(window.BDT_WEEKS || null); }; tag.onerror = function () { ok(null); };
      document.head.appendChild(tag);
    });
    var remote = new Promise(function (ok) {
      var base = bulletinBase();
      /* the published site asks the bulletin site; on this PC the local copy is used */
      if (FILE || !base || preview || (location.protocol !== "https:")) return ok(null);
      setTimeout(function () { ok(null); }, 2500);
      fetch(base + "data/weeks.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(ok, function () { ok(null); });
    });
    return Promise.all([remote, local]).then(function (got) {
      var kept = null, fresh = goodWeeks(got[0]);
      try { kept = goodWeeks(JSON.parse(localStorage.getItem("bdt:weeks"))); } catch (e) { /* no copy kept */ }
      var all = [fresh, goodWeeks(got[1]), kept].filter(Boolean);                /* the newest good one; a broken file is passed over */
      all.sort(function (a, b) { return stamp(b).localeCompare(stamp(a)); });
      WEEKS = all[0] || null;
      try { if (WEEKS && WEEKS !== kept) localStorage.setItem("bdt:weeks", JSON.stringify(WEEKS)); } catch (e) { /* no room: the page still shows it */ }
    });
  }
  /* weeks run Sunday to Saturday, by the date in Korea. Anything from the third week back is gone; the newest always stays. */
  function weekStart(d) { return addDays(d, -new Date(d + "T00:00:00Z").getUTCDay()); }
  function weekView() {
    if (!WEEKS) return null;
    var all = WEEKS.bulletins.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var now = weekStart(today()), before = addDays(now, -7), soon = addDays(now, 7);
    var shown = all.filter(function (b) { var w = weekStart(b.date); return w >= before && w <= soon; });
    var cur = shown.filter(function (b) { return weekStart(b.date) === now; })[0] || null;
    var next = shown.filter(function (b) { return weekStart(b.date) > now; });
    var last = shown.filter(function (b) { return b !== cur && weekStart(b.date) <= now; });
    var past = all.filter(function (b) { return weekStart(b.date) < now; })[0] || (next.length ? null : all[0]);
    return { cur: cur, next: next, last: last, old: !cur && !last.length ? past : null };
  }
  function newest() { var v = weekView(); return v ? v.cur || v.last[0] || v.old || v.next[v.next.length - 1] || null : null; }

  var preview = /[?&]preview=1/.test(location.search);
  /* opened by double click there is no server: the browser refuses to read the json files, so the generated copy is used */
  function fromScript() {
    return new Promise(function (ok, no) {
      var tag = h("script", { src: ROOT + "js/data.js" });
      tag.onload = function () { if (window.BDT_DATA) ok(NAMES.map(function (n) { return window.BDT_DATA[n]; })); else no(new Error("data.js is empty")); };
      tag.onerror = function () { no(new Error("data.js missing")); };
      document.head.appendChild(tag);
    });
  }
  /* ---------- the owner's writing rule (2026-12-24): the key paragraph is bold, and in explaining text each sentence
     starts a new line. Only what is shown changes; stored words stay. ---------- */
  var KEEP = "a.btn,button,table,blockquote,figcaption,h1,h2,h3,h4,select,textarea,.sign,.gcap,.lcap,.preview,.ncard,.newsbox,.results,.creeds,.creed,.bwords,.bdpart,#hd,template,script,style,noscript";
  function oneALine(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [], n;
    while ((n = w.nextNode())) if (/[가-힣)\]]\./.test(n.nodeValue) && !(n.parentNode.closest && n.parentNode.closest(KEEP))) found.push(n);
    found.forEach(function (node) {
      var t = node.nodeValue, cuts = [], re = /[가-힣)\]]\.(?=(\s+)\S|\s*$)/g, m;
      while ((m = re.exec(t))) {
        var before = t.slice(0, m.index + 2), gap = m[1] || "";
        var inside = before.split('"').length % 2 === 0 || (before.match(/[“‘「『]/g) || []).length > (before.match(/[”’」』]/g) || []).length;
        if (inside || gap.indexOf("\n") >= 0) continue;
        if (gap) cuts.push(m.index + 2 + gap.length);
        else {
          var next = node.nextSibling;                       /* the next sentence sits in its own element */
          if (next && /\s$/.test(t) && next.nodeName !== "BR") cuts.push(t.length);
        }
      }
      for (var i = cuts.length - 1; i >= 0; i--) {
        var rest = cuts[i] < node.nodeValue.length ? node.splitText(cuts[i]) : node.nextSibling;
        node.parentNode.insertBefore(document.createElement("br"), rest);
      }
    });
  }
  function keyParagraphs(main) {
    if (PAGE === "privacy" || PAGE === "consent") return;
    [].forEach.call(main.querySelectorAll("section"), function (s) {
      var p = [].filter.call(s.querySelectorAll("p"), function (x) { return !x.closest("form,table,.preview,.consent,figure,.gcap,.newsbox,.bbody,.greet") && !/\b(btns|count|more|motto|sign|maychange|copy)\b/.test(x.className) && x.textContent.trim().length >= 20; })[0];
      if (p) p.classList.add("key");
    });
  }
  function writingRule() {
    var main = document.getElementById("main"), watch;
    var opts = { childList: true, subtree: true, characterData: true };
    var run = function () { if (watch) watch.disconnect(); oneALine(document.body); keyParagraphs(main); if (watch) watch.observe(document.body, opts); };
    run();
    watch = new MutationObserver(run);
    watch.observe(document.body, opts);
  }

  (FILE ? fromScript() : Promise.all(NAMES.map(function (n) {
    if (preview) { var d = sessionStorage.getItem("preview:" + n); if (d) return JSON.parse(d); }
    return get("content/" + n + ".json");
  }))).then(function (all) {
    NAMES.forEach(function (n, i) { DB[n] = all[i]; });
    S = DB.site;
    return loadWeeks().then(function () {
      header();
      var m = document.getElementById("main");
      var ui = { h: h, add: add, A: A, img: img, f: f, site: S, sect: sect, head: head, md: md, addDays: addDays, weekView: weekView, bulletinBase: bulletinBase, bulletinFor: bulletinFor, bibleOn: f("site", S, "bibleOn") === true, catMark: f("site", S, "catMark") !== false, localView: FILE ? window.BDT_MADE || "-" : "" };
      var own = window.BDT_PAGES && window.BDT_PAGES[PAGE];
      if (own) own(m, ui); else (P[PAGE] || P.index)(m);
      music(m);
      footer();
      writingRule();
      var box = PAGE === "index" && m.querySelector(".newsbox");
      if (box) notice(box);
      document.body.setAttribute("data-ready", "1");
      if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
    });
  }).catch(function (err) {
    var m = document.getElementById("main");
    m.textContent = FILE ? "바탕화면 '자비스 바로쓰기'의 '번덕뜰교회 홈페이지 보기'를 눌러 주세요." : "내용을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요. 문의: 010-3490-8003";
    console.error(err);
  });
})();
