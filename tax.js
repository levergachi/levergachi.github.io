/* 레버가치 — 연말 양도세·손익통산 계산기 수학 엔진
   ES5 · DOM 없음 · window.TaxMath / require 둘 다 지원

   규칙(2026년 귀속, 해외주식 = 미국 등):
     양도소득금액 = 같은 해에 '판' 이익 − 같은 해에 '판' 손실(손익통산, 소득세법 §102)
     과세표준     = 양도소득금액 − 기본공제 250만원 (§103, 국내·해외 합산 1회)
     양도소득세   = 과세표준 × 22% (소득세 20% + 지방세 2%)

   핵심: 아직 안 판 평가손실은 세금과 무관하다. 팔아서 확정해야 통산된다.
         손실 이월 없음 → 이익보다 큰 손실을 확정하면 초과분은 사라진다.
   검증: tests/tax.test.js + tests/run_tax_tests.py (dukpy로 JS 실행 · Python 교차 검증)
         tests/test_tax_py.py (Python 독립 구현 단위 테스트) */
(function (g) {
  "use strict";

  var YEAR = 2026;
  var RATE = 0.22;              /* 소득세 20% + 지방소득세 2% */
  var RATE_INCOME = 0.20;
  var RATE_LOCAL = 0.02;
  var DEDUCT_MAN = 250;         /* 기본공제 250만원 (만원 단위) */
  var LAST_SELL = "2026-12-29"; /* 미국 현지 마지막 매도일(화) */
  var LAST_SETTLE = "2026-12-31";
  /* 2026-12-30 09:50 KST = 2026-12-30T00:50Z
     미국 12/29장 애프터마켓 종료(10:00 KST) 무렵이 마지막. 증권사 접수 마감은 09:00~10:00로 갈린다. */
  var DEADLINE_MS = Date.UTC(2026, 11, 30, 0, 50, 0);

  /* 만원 단위 입력을 정리: 숫자가 아니거나 음수면 0, 100원 단위로 반올림 */
  function num(v) {
    var n = Number(v);
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(n * 100) / 100;
  }
  function toWon(man) { return Math.round(man * 10000); }

  /* 원 단위 과세표준 → 세금(원). 국세는 10원 미만 절사. */
  function taxWon(taxableWon) {
    var x = Number(taxableWon);
    if (!isFinite(x) || x <= 0) return 0;
    return Math.floor(x * RATE / 10) * 10;
  }
  /* 만원 단위 과세표준 → 세금(만원) */
  function taxMan(taxableMan) { return taxWon(toWon(num(taxableMan))) / 10000; }

  /* ---- 핵심 계산 ----
     opts.gain        올해 확정 실현이익 (만원, 0 이상)
     opts.loss        아직 안 판 손실 종목의 평가손실 (만원, 0 이상 — 부호 없이 크기로)
     opts.multiBroker 다른 증권사 확정 손익을 합산하는 경우 true (공제는 여전히 1회) */
  function compute(o) {
    o = o || {};
    var gainMan = num(o.gain);
    var lossMan = num(o.loss);
    var gainWon = toWon(gainMan);
    var lossWon = toWon(lossMan);
    var dedWon = DEDUCT_MAN * 10000;

    var offsetWon = Math.min(gainWon, lossWon);      /* 실제로 통산되는 손실 */
    var netWon = gainWon - lossWon;                  /* 통산 후 양도소득금액 */
    var taxableBeforeWon = Math.max(0, gainWon - dedWon);
    var taxableAfterWon = Math.max(0, netWon - dedWon);
    var before = taxWon(taxableBeforeWon);
    var after = taxWon(taxableAfterWon);
    var saved = before - after;
    var wastedWon = Math.max(0, lossWon - gainWon);  /* 이월되지 않고 버려지는 손실 */
    var zeroAtMan = Math.max(0, gainMan - DEDUCT_MAN); /* 세금이 0원이 되는 손실 확정액 */

    return {
      gainMan: gainWon / 10000,
      lossMan: lossWon / 10000,
      multiBroker: !!o.multiBroker,
      deductionMan: DEDUCT_MAN,
      rate: RATE,
      offsetMan: offsetWon / 10000,
      netAfterMan: netWon / 10000,
      taxableBeforeMan: taxableBeforeWon / 10000,
      taxableAfterMan: taxableAfterWon / 10000,
      taxBeforeWon: before,
      taxAfterWon: after,
      savedWon: saved,
      savedMan: saved / 10000,
      wastedLossMan: wastedWon / 10000,
      zeroAtLossMan: zeroAtMan,
      alreadyZero: before === 0,
      useful: saved > 0,
      /* 통산된 손실 1만원당 실제로 아낀 세금(원). 22% 구간이면 2,200원 */
      savedPerLossMan: offsetWon > 0 ? saved / (offsetWon / 10000) : 0,
      /* 손실 확정이 도움이 되는가로 본 네 가지 경우 */
      mode: before === 0 ? "no-tax"
        : (saved === 0 ? "nothing-to-save"
          : (lossWon > gainWon - dedWon ? "capped" : "full"))
    };
  }

  /* ---- 증권사별 250만원 공제는 없다 (합산 예시) ----
     A증권 +400만, B증권 +400만 → 합산 800만 − 공제 250만 = 550만 × 22% = 121만원
     증권사마다 공제된다고 착각하면 33만 + 33만 = 66만원으로 계산하게 된다. */
  function brokerExample(aMan, bMan) {
    var a = num(aMan == null ? 400 : aMan);
    var b = num(bMan == null ? 400 : bMan);
    var combined = taxMan(Math.max(0, a + b - DEDUCT_MAN));
    var split = taxMan(Math.max(0, a - DEDUCT_MAN)) + taxMan(Math.max(0, b - DEDUCT_MAN));
    return {
      aMan: a, bMan: b, sumMan: a + b,
      combinedTaxMan: combined,
      splitTaxMan: split,
      extraMan: combined - split
    };
  }

  /* ---- 마감까지 남은 시간 ---- */
  function remain(nowMs) {
    var t = (nowMs == null) ? Date.now() : Number(nowMs);
    if (!isFinite(t)) t = Date.now();
    var ms = DEADLINE_MS - t;
    var closed = ms <= 0;
    var a = closed ? 0 : ms;
    var days = Math.floor(a / 86400000);
    var hours = Math.floor((a % 86400000) / 3600000);
    var minutes = Math.floor((a % 3600000) / 60000);
    var seconds = Math.floor((a % 60000) / 1000);
    return {
      nowMs: t, deadlineMs: DEADLINE_MS, ms: ms, closed: closed,
      days: days, hours: hours, minutes: minutes, seconds: seconds,
      label: closed ? "마감" : (days > 0 ? "D-" + days : "오늘 마감!"),
      text: closed ? "마감" : days + "일 " + hours + "시간 " + minutes + "분"
    };
  }

  /* 남은 시간을 1초 단위로 (초까지 보여 줄 때) */
  function remainText(r) {
    if (r.closed) return "마감";
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    return r.days + "일 " + p2(r.hours) + ":" + p2(r.minutes) + ":" + p2(r.seconds);
  }

  var api = {
    YEAR: YEAR,
    RATE: RATE, RATE_INCOME: RATE_INCOME, RATE_LOCAL: RATE_LOCAL,
    DEDUCT_MAN: DEDUCT_MAN,
    LAST_SELL: LAST_SELL, LAST_SETTLE: LAST_SETTLE, DEADLINE_MS: DEADLINE_MS,
    num: num, toWon: toWon, taxWon: taxWon, taxMan: taxMan,
    compute: compute, brokerExample: brokerExample,
    remain: remain, remainText: remainText
  };
  g.TaxMath = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
