/* 원장 신규 · 현재 신호 구간 · 알림 보류를 서로 다른 칸으로 나눈다 (마스터지시서 4.3)
   null = 확인 중/불가, [] = 현재까지 0건. 오류를 0건으로 바꾸지 않는다. */
(function () {
  "use strict";
  function kstDay(ms) { return new Date((ms == null ? Date.now() : ms) + 9 * 3600000).toISOString().slice(0, 10); }
  function stampKst(s) {
    if (typeof s !== "string" || !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s)) return null;
    var t = Date.parse(s.replace(" ", "T") + ":00+09:00");
    if (!isFinite(t)) return null;
    var back = new Date(t + 32400000).toISOString().slice(0, 16).replace("T", " ");
    return back === s ? t : null;
  }
  function publicRowsForDay(g, day) {
    if (!g || !Array.isArray(g.items) || g.n !== g.items.length || stampKst(g.updated) === null) return null;
    var seen = {}, out = [], migrated = 0;
    for (var i = 0; i < g.items.length; i++) {
      var r = g.items[i];
      if (!r || !Number.isSafeInteger(r.no) || r.no < 1 || seen[r.no] || typeof r.t !== "string" ||
          !/^[A-Z0-9.\-]{1,12}$/.test(r.t) || (r.rec !== "이관" && r.rec !== "공개") || stampKst(r.at) === null) return null;
      seen[r.no] = 1;
      if (r.rec === "이관") { migrated++; continue; }
      if (r.at.slice(0, 10) === day) out.push(r);
    }
    if (migrated !== g.n_mig) return null;
    return out.sort(function (a, b) { return b.at.localeCompare(a.at) || b.no - a.no; });
  }
  var KNOWN = { signal_s: "sig", signal: "sig", near: "near", near_gate: "near", hold: "hold" };
  function lane(c) { return KNOWN[c] || "unknown"; }
  /* 데이터 묶음이 같은 스캔인지: scan_id가 둘 다 있으면 같아야 한다 */
  function sameScan(d, g) { return !(d && g && d.scan_id && g.scan_id) || d.scan_id === g.scan_id; }
  function ageText(ms) {
    var m = Math.max(0, (Date.now() - ms) / 60000);
    return m < 1 ? "방금" : m < 60 ? Math.round(m) + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전";
  }
  window.LG.radar = { kstDay: kstDay, stampKst: stampKst, publicRowsForDay: publicRowsForDay, lane: lane, sameScan: sameScan, ageText: ageText };
  if (typeof module === "object" && module.exports) module.exports = window.LG.radar;
})();
