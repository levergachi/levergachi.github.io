/* 계측: 고정 토큰만 보낸다. 검색어·해시·금액·닉네임·채팅·봇 명령·전체 리퍼러는 보내지 않는다.
   GoatCounter는 head에서 no_onload:true 로 자동 집계를 끄고, 여기서 정제한 페이지뷰를 한 번만 보낸다. */
(function () {
  "use strict";
  var LG = window.LG, SENT = {}, Q = [];
  var NAME = /^[a-z0-9_]{2,32}$/;
  function gc() { return window.goatcounter && typeof window.goatcounter.count === "function" ? window.goatcounter : null; }
  function flush() { var g = gc(); if (!g) return; while (Q.length) { try { g.count(Q.shift()); } catch (e) {} } }
  function send(o) { Q.push(o); flush(); }
  function e() { return (LG.entry && LG.entry.e) || { src: "direct", medium: "-", campaign: "-", content: "-" }; }
  function track(name, attrs) {
    try {
      if (!NAME.test(name)) return;
      var once = !attrs || attrs.once !== false, key = name + "|" + ((attrs && attrs.k) || "");
      if (once) { if (SENT[key]) return; SENT[key] = 1; try { if (sessionStorage.getItem("lgev_" + key)) return; sessionStorage.setItem("lgev_" + key, "1"); } catch (x) {} }
      var en = e(), land = String((LG.entry && LG.entry.landing) || "today").replace(/[^a-z]/g, "") || "today";
      send({ path: "event/v2/" + name + "/" + en.src + "/" + en.content + "/" + land, title: name, event: true });
    } catch (x) {}
  }
  LG.track = track;
  /* 페이지뷰 1회 (경로만, 쿼리·해시 없음) */
  function pageview() {
    var g = gc(); if (!g) return false;
    try { g.count({ path: location.pathname || "/", title: "레버가치", referrer: document.referrer ? new URL(document.referrer).origin : "" }); } catch (x) {}
    flush(); return true;
  }
  var tries = 0; (function wait() { if (pageview() || ++tries > 40) return; setTimeout(wait, 500); })();
  /* 출처 · 랜딩 (방문당 1회) */
  if (LG.entry && LG.entry.fresh) track("landing_view");
  /* 재방문 코호트 (같은 브라우저, 첫 유효일만 로컬 보관) */
  try {
    var KEY = "lg_cohort1", today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    var c = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!c || !/^\d{4}-\d\d-\d\d$/.test(c.d)) { c = { d: today, s: e().src }; localStorage.setItem(KEY, JSON.stringify(c)); track("cohort_start"); }
    else {
      var gap = Math.round((Date.parse(today) - Date.parse(c.d)) / 86400000);
      if (gap === 1) track("return_d1"); else if (gap === 7) track("return_d7");
    }
  } catch (x) {}
  /* 외부 링크 선택 */
  var OUT = { "t.me": "out_tg", "open.kakao.com": "out_kakao", "www.youtube.com": "out_youtube", "www.instagram.com": "out_instagram", "www.threads.com": "out_threads", "blog.naver.com": "out_blog" };
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest("a[href]"); if (!a) return;
    var u; try { u = new URL(a.href); } catch (x) { return; }
    if (u.hostname === "cafe.naver.com") { track(/^cafeJoin/.test(a.id) ? "out_cafe_join" : "out_cafe_read", { once: false }); return; }
    if (u.hostname === "levergachi.github.io" && /\/min\//.test(u.pathname)) { track("city_click", { once: false }); return; }
    if (OUT[u.hostname]) track(OUT[u.hostname], { once: false });
  }, true);
})();
