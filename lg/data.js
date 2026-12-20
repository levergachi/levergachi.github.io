/* 정적 JSON 요청 · 같은 파일 동시 요청 공유 · 제한 시간 · 늦은 응답 무시 */
(function () {
  "use strict";
  var LG = window.LG;
  var ALLOW = /^(data|signals|stocks|charts|detail|quiz|nasdaq|guide|glossary|lev|heat|news|calendar|build|scan-meta|lg\/content)\.json$/;
  var INFLIGHT = {}, GEN = {}, LAST = {};
  function getJSON(file, opts) {
    opts = opts || {};
    if (!ALLOW.test(file)) return Promise.reject(new Error("not allowed: " + file));
    if (!opts.force && INFLIGHT[file]) return INFLIGHT[file];
    var gen = (GEN[file] || 0) + 1; GEN[file] = gen;
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, opts.timeout || 6000);
    var p = fetch(file, { cache: "no-cache", signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      var ct = r.headers.get("content-type") || "";
      if (ct && !/json|javascript|text\/plain|octet-stream/.test(ct)) throw new Error("not json");
      return r.json();
    }).then(function (j) {
      if (j === null || typeof j !== "object") throw new Error("empty");
      LAST[file] = Date.now();
      return j;
    });
    p = p.then(function (j) { clearTimeout(timer); return j; }, function (e) {
      clearTimeout(timer); if (INFLIGHT[file] === p) delete INFLIGHT[file]; throw e;
    });
    INFLIGHT[file] = p;
    return p;
  }
  LG.getJSON = getJSON;
  LG.lastOk = function (file) { return LAST[file] || 0; };
  LG.dropJSON = function (file) { delete INFLIGHT[file]; };
})();
