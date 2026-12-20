/* URL 해석은 여기서 한 번만. URLSearchParams 값은 다시 decodeURIComponent 하지 않는다(잘못된 %xx로 멈추지 않게). */
(function () {
  "use strict";
  var LG = window.LG;
  var TABS = ["today", "find", "my", "calc", "lev", "tax", "play", "score", "learn", "start"];
  var VIEWS = ["radar", "cafe", "stock", "calc", "lev", "tax", "city", "join", "market", "my", "score", "play", "learn", "find"];
  var TICK = /^[A-Z0-9.\-]{1,12}$/;
  var POST = /^[a-z0-9_]{1,48}$/;
  var TOKEN = /^[a-z0-9_\-]{1,40}$/;
  function num(s) {
    if (typeof s !== "string" || !/^\s*-?\d+(\.\d+)?\s*$/.test(s)) return NaN;
    var n = Number(s); return isFinite(n) ? n : NaN;
  }
  function ticker(s) {
    if (typeof s !== "string") return null;
    var t = s.trim().toUpperCase(); return TICK.test(t) ? t : null;
  }
  function tickers(s, max) {
    var out = [];
    String(s || "").split(",").forEach(function (x) { var t = ticker(x); if (t && out.indexOf(t) < 0) out.push(t); });
    return out.slice(0, max);
  }
  function token(v) { v = (v || "").toLowerCase(); return TOKEN.test(v) ? v : ""; }
  function parseRoute(loc) {
    var q; try { q = new URLSearchParams(loc.search || ""); } catch (e) { q = new URLSearchParams(""); }
    var h = String(loc.hash || "").replace(/^#/, "");
    var r = { tab: "today", kind: "default", entry: null, ticker: null, no: null, post: null };
    /* 첫 유입 속성 (고정 토큰만) */
    var src = token(q.get("utm_source")), app = q.get("src") === "app";
    if (src || app) r.entry = { src: app ? "app" : src, medium: token(q.get("utm_medium")) || "-", campaign: token(q.get("utm_campaign")) || "-", content: token(q.get("utm_content")) || "-" };
    var t = ticker(q.get("t")); if (t) r.ticker = t;
    var no = num(q.get("no") || ""); if (Number.isSafeInteger(no) && no > 0) r.no = no;
    var post = q.get("post"); if (post && POST.test(post)) r.post = post;
    /* 1) 공유 해시 */
    var m;
    if ((m = /^s=(.+)$/.exec(h))) { r.kind = "stocks"; r.tab = "find"; r.list = tickers(m[1], 4); return r; }
    if ((m = /^my=(.+)$/.exec(h))) { r.kind = "import"; r.tab = "my"; r.list = tickers(m[1], 60); return r; }
    if ((m = /^m=([^&]+)$/.exec(h))) { var hc = parseCalc(m[1]); if (hc.loss) { r.kind = "calc"; r.tab = "calc"; r.calc = hc; return r; } }
    if ((m = /^lev=([^&]+)$/.exec(h))) { r.kind = "lev"; r.tab = "lev"; r.lev = m[1].split(","); return r; }
    if ((m = /^tax=([^&]+)$/.exec(h))) { r.kind = "tax"; r.tab = "tax"; r.tax = m[1].split(","); return r; }
    /* 2) 탭 해시 */
    if (TABS.indexOf(h) >= 0) { r.kind = "tab"; r.tab = h; return r; }
    /* 3) view */
    var v = q.get("view");
    if (v && VIEWS.indexOf(v) >= 0) {
      r.kind = "view"; r.view = v;
      r.tab = { radar: "today", cafe: "today", city: "today", market: "today", join: "start", stock: "find" }[v] || v;
      if (v === "calc") { var qm = q.get("m"); if (qm) r.calc = parseCalc(qm); }
      return r;
    }
    /* 4) 단독 매개변수 */
    if (q.get("m")) { var pc = parseCalc(q.get("m")); if (pc.loss) { r.kind = "calc"; r.tab = "calc"; r.calc = pc; return r; } }
    if (r.ticker) { r.kind = "view"; r.view = "stock"; r.tab = "find"; return r; }
    if (q.get("game") === "1") { r.kind = "view"; r.view = "city"; return r; }
    /* 5) 앱 · 카페 단독 · 기본 */
    if (app) { r.kind = "app"; return r; }
    if (src === "naver_cafe") { r.kind = "view"; r.view = "cafe"; return r; }
    return r;
  }
  function parseCalc(s) {
    var p = String(s).split(","), loss = num(p[0]), k = num(p[1] || "");
    loss = Math.abs(Math.round(loss));
    return { loss: (loss >= 1 && loss <= 95) ? loss : null, k: [0.5, 1, 2, 3].indexOf(k) >= 0 ? k : null };
  }
  /* 첫 유입: 30분 무활동이면 새 방문, 새 외부 소재로 들어오면 갱신 */
  function rememberEntry(r) {
    var KEY = "lg_entry1", now = Date.now(), cur = null;
    try { cur = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    if (r.entry || !cur || now - (cur.at || 0) > 1800000) cur = { e: r.entry || { src: "direct", medium: "-", campaign: "-", content: "-" }, at: now, landing: r.view || r.tab, fresh: true };
    else { cur.at = now; cur.fresh = false; }
    try { sessionStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) {}
    return cur;
  }
  /* 공유 링크: 공식 루트 + 공유면 UTM만. 원래 UTM·금액·개인 목록은 넘기지 않는다 */
  function shareUrl(kind, state) {
    var u = "https://levergachi.github.io/?utm_source=share&utm_medium=card&utm_campaign=" + encodeURIComponent(kind) + "&utm_content=copy";
    state = state || {};
    if (kind === "stock" && ticker(state.t)) return u + "&view=stock&t=" + ticker(state.t);
    if (kind === "recovery") return u + "&view=calc#m=" + state.loss + (state.k && state.k !== 1 ? "," + state.k : "");
    if (kind === "lev") return u + "&view=lev#lev=" + state.hash;
    if (kind === "tax") return u + "&view=tax";
    if (kind === "radar") return u + "&view=radar" + (ticker(state.t) ? "&t=" + ticker(state.t) : "");
    return u;
  }
  LG.TABS = TABS;
  LG.parseRoute = parseRoute;
  LG.route = parseRoute(location);
  LG.entry = rememberEntry(LG.route);
  LG.share = { buildUrl: shareUrl };
  LG.isTicker = ticker;
})();
