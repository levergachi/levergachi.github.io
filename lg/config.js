/* 레버가치 공용 설정 · 모듈 로더 (2026-12-20 리뉴얼)
   HTML의 필수 링크(href)와 LG.links는 같은 값이어야 한다. tests/web_contract.py가 대조한다. */
(function () {
  "use strict";
  var BUILD = "20261226-01";
  var LG = window.LG = window.LG || {};
  LG.build = BUILD;
  LG.links = {
    youtube: "https://www.youtube.com/@lega_value",
    instagram: "https://www.instagram.com/lega_value/",
    threads: "https://www.threads.com/@lega_value",
    blog: "https://blog.naver.com/leverage_expert",
    cafe: "https://cafe.naver.com/likeusstock",
    telegram: "https://t.me/lever_stock_bot?start=web",
    kakao: "https://open.kakao.com/o/gq92qKDi",
    city: "https://levergachi.github.io/min/room3d.html",
    cityGo: "https://levergachi.github.io/min/room3d.html?go=1",
    ledgerHistory: "https://github.com/levergachi/levergachi.github.io/commits/HEAD/signals.json"
  };
  /* 운영 연결 전에는 꺼 둔다. 켜는 조건은 마스터지시서 5장 Phase 5 */
  LG.flags = { cityPreview: false, scanMeta: true };
  /* 허용된 이름 → 버전 붙인 로컬 경로만 */
  var MODS = {
    embed: "embed.js?v=" + BUILD, heat: "heat.js?v=" + BUILD, news: "news.js?v=" + BUILD,
    cal: "cal.js?v=" + BUILD, perfx: "perfx.js?v=" + BUILD, plus: "plus.js?v=" + BUILD,
    join: "join.js?v=" + BUILD, share: "share.js?v=" + BUILD
  };
  var LOADING = {};
  LG.loadModule = function (name) {
    if (!Object.prototype.hasOwnProperty.call(MODS, name)) return Promise.reject(new Error("unknown module " + name));
    if (LOADING[name]) return LOADING[name];
    var p = new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = MODS[name]; s.async = true;
      s.onload = function () { ok(name); };
      s.onerror = function () { delete LOADING[name]; s.remove(); bad(new Error("load " + name)); };
      document.head.appendChild(s);
    });
    LOADING[name] = p;
    return p;
  };
  LG.ready = function (fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn();
  };
  /* 설치 안내(beforeinstallprompt)는 embed.js에서 이곳으로 옮겼다 */
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); window.__wbInstall = e;
    try { window.dispatchEvent(new Event("wb-install")); } catch (x) {}
  });
})();
