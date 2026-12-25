/* opened by double click: never leave a blank page */
if (location.protocol === "file:") setTimeout(function () {
  if (!document.body.getAttribute("data-ready")) document.getElementById("main").textContent = "바탕화면 '자비스 바로쓰기'의 '번덕뜰교회 홈페이지 보기'를 눌러 주세요.";
}, 4000);
/* "홈 화면에 추가": a browser refuses the manifest of a double-clicked file, so it is named only on a served page */
if (location.protocol !== "file:") document.head.appendChild(Object.assign(document.createElement("link"), { rel: "manifest", href: "manifest.webmanifest" }));
