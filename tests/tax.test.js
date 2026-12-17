/* tax.js 단위 테스트 (JS) — tests/run_tax_tests.py 가 dukpy(실제 JS 엔진)로 실행한다.
   결과는 전역 TESTS 배열에 쌓이고, 러너가 각 항목을 판정한다.
   초점: 경계값(공제 250만원·세금 0원 경계·음수 방어·손실 초과), D-day 계산, 증권사 합산 예시. */
var TESTS = [];
function ok(name, cond, detail) { TESTS.push({ name: name, pass: !!cond, detail: detail == null ? "" : String(detail) }); }
function eq(name, a, b, detail) { ok(name, a === b, "got " + a + " vs " + b + (detail ? " " + detail : "")); }
function near(name, a, b, tol, detail) {
  var d = Math.abs(a - b);
  ok(name, d <= tol, "got " + a + " vs " + b + " (Δ" + d + " ≤ " + tol + ")" + (detail ? " " + detail : ""));
}

var TM = TaxMath;

/* 1. 상수: 세율 22% = 소득세 20% + 지방세 2%, 공제 250만원 */
eq("세율 = 22%", Math.round(TM.RATE * 100), 22);
eq("소득세 20% + 지방세 2% = 22%", TM.RATE_INCOME + TM.RATE_LOCAL, TM.RATE);
eq("기본공제 250만원", TM.DEDUCT_MAN, 250);
eq("마감일 2026-12-29 매도", TM.LAST_SELL, "2026-12-29");
eq("마감 시각 = 2026-12-30 09:50 KST", TM.DEADLINE_MS, Date.UTC(2026, 11, 30, 0, 50, 0));

/* 2. 경계값 — 공제 이하 */
(function () {
  var r = TM.compute({ gain: 0, loss: 0 });
  eq("이익 0 · 손실 0 → 세금 0", r.taxBeforeWon, 0);
  eq("이익 0 · 손실 0 → 확정 후 세금 0", r.taxAfterWon, 0);
  eq("이익 0 · 손실 0 → 절세 0", r.savedWon, 0);
  eq("이익 0 · 손실 0 → mode no-tax", r.mode, "no-tax");

  r = TM.compute({ gain: 250, loss: 0 });
  eq("이익 250만(=공제) → 세금 0", r.taxBeforeWon, 0);
  eq("이익 250만 → 세금 0이 되는 손실액 0", r.zeroAtLossMan, 0);

  r = TM.compute({ gain: 250, loss: 100 });
  eq("이익 250만 · 손실 100만 → 확정해도 절세 0", r.savedWon, 0);
  eq("이익 250만 · 손실 100만 → 버려지는 손실 0", r.wastedLossMan, 0);
})();

/* 3. 공제를 1만원 넘는 순간부터 과세 */
(function () {
  var r = TM.compute({ gain: 251, loss: 0 });
  eq("이익 251만 → 과세표준 1만원", r.taxableBeforeMan, 1);
  eq("이익 251만 → 세금 2,200원", r.taxBeforeWon, 2200);

  r = TM.compute({ gain: 253, loss: 0 });
  eq("이익 253만 → 과세표준 3만원", r.taxableBeforeMan, 3);
  eq("이익 253만 → 세금 6,600원", r.taxBeforeWon, 6600);
})();

/* 4. 대표 계산: 1,000만 이익 / 250만 손실 → 165만 → 110만 */
(function () {
  var r = TM.compute({ gain: 1000, loss: 250 });
  eq("이익 1,000만 → 그대로 두면 165만원", r.taxBeforeWon, 1650000);
  eq("손실 250만 통산 → 양도소득금액 750만", r.netAfterMan, 750);
  eq("과세표준 500만원", r.taxableAfterMan, 500);
  eq("연내 손실 확정 시 세금 110만원", r.taxAfterWon, 1100000);
  eq("아끼는 세금 55만원", r.savedWon, 550000);
  eq("손실 1만원당 2,200원 절세", r.savedPerLossMan, 2200);
  eq("mode full", r.mode, "full");
})();

/* 5. 손실이 세금을 0으로 만드는 정확한 지점 (이익 − 250만) */
(function () {
  var r = TM.compute({ gain: 1000, loss: 750 });
  eq("손실 750만(정확히 경계) → 세금 0", r.taxAfterWon, 0);
  eq("손실 750만 → 절세 165만원", r.savedWon, 1650000);
  eq("손실 750만 → mode full(초과 아님)", r.mode, "full");
  eq("세금 0이 되는 손실액 750만", r.zeroAtLossMan, 750);

  r = TM.compute({ gain: 1000, loss: 750.01 });
  eq("손실 750.01만 → 세금 0 유지", r.taxAfterWon, 0);
  eq("손실 750.01만 → 절세는 그대로 165만", r.savedWon, 1650000);
})();

/* 6. 이익보다 큰 손실 — 이월되지 않는다 */
(function () {
  var r = TM.compute({ gain: 1000, loss: 1000 });
  eq("손실 = 이익 → 세금 0", r.taxAfterWon, 0);
  eq("손실 = 이익 → 버려지는 손실 0", r.wastedLossMan, 0);
  eq("손실 = 이익 → mode capped", r.mode, "capped");

  r = TM.compute({ gain: 1000, loss: 3000 });
  eq("손실 3,000만 → 세금 0", r.taxAfterWon, 0);
  eq("손실 3,000만 → 절세는 165만에서 멈춤", r.savedWon, 1650000);
  eq("손실 3,000만 → 버려지는 손실 2,000만", r.wastedLossMan, 2000);
  eq("손실 3,000만 → 음수 소득 방어(netAfter -2,000만)", r.netAfterMan, -2000);
})();

/* 7. 음수·이상값 방어 */
(function () {
  var r = TM.compute({ gain: -500, loss: -100 });
  eq("음수 입력 → 이익 0", r.gainMan, 0);
  eq("음수 입력 → 손실 0", r.lossMan, 0);
  eq("음수 입력 → 세금 0", r.taxBeforeWon, 0);
  eq("음수 입력 → 절세 0", r.savedWon, 0);

  r = TM.compute({});
  eq("입력 없음 → 세금 0", r.taxBeforeWon, 0);
  r = TM.compute({ gain: "abc", loss: NaN });
  eq("문자·NaN → 0 처리", r.taxBeforeWon + r.lossMan, 0);
  r = TM.compute({ gain: null, loss: undefined });
  eq("null·undefined → 0 처리", r.savedWon, 0);
  eq("정수 아닌 입력 123.456만 → 100원 단위", TM.compute({ gain: 123.456 }).gainMan, 123.46);
})();

/* 8. 소수 손실도 계산된다 */
(function () {
  var r = TM.compute({ gain: 1000, loss: 123.45 });
  eq("이익 1,000 · 손실 123.45만 → 소득금액 876.55만", r.netAfterMan, 876.55);
  eq("과세표준 626.55만", r.taxableAfterMan, 626.55);
  eq("세금 1,378,410원", r.taxAfterWon, 1378410);
  eq("절세 271,590원", r.savedWon, 271590);
})();

/* 9. 증권사별 공제는 없다 — 합산 예시 */
(function () {
  var e = TM.brokerExample(400, 400);
  eq("A 400 + B 400 = 800만", e.sumMan, 800);
  eq("합산 과세 → 121만원", e.combinedTaxMan, 121);
  eq("증권사별 따로(오해) → 66만원", e.splitTaxMan, 66);
  eq("차이 55만원 더", e.extraMan, 55);

  e = TM.brokerExample(1000, 500);
  eq("A 1,000 + B 500 → 합산 1,500만", e.sumMan, 1500);
  eq("합산 과세 → 275만원", e.combinedTaxMan, 275);
  eq("따로(오해) → 220만원", e.splitTaxMan, 220);
  eq("차이 55만원", e.extraMan, 55);
})();

/* 10. D-day 계산 */
(function () {
  var r = TM.remain(Date.UTC(2026, 11, 17, 13, 35, 0)); /* 2026-12-17 22:35 KST */
  eq("12/17 22:35 → D-12", r.label, "D-12");
  eq("12/17 22:35 → 12일", r.days, 12);
  eq("12/17 22:35 → 11시간", r.hours, 11);
  eq("12/17 22:35 → 15분", r.minutes, 15);
  eq("12/17 22:35 → 마감 아님", r.closed, false);

  r = TM.remain(TM.DEADLINE_MS);
  eq("마감 시각 → closed", r.closed, true);
  eq("마감 시각 → 라벨 마감", r.label, "마감");
  eq("마감 시각 → 남은 시간 0", r.ms, 0);

  r = TM.remain(TM.DEADLINE_MS + 3600000);
  eq("마감 1시간 뒤 → closed", r.closed, true);
  eq("마감 뒤 음수 남지 않음", r.ms <= 0 && r.days === 0, true);

  r = TM.remain(TM.DEADLINE_MS - 1000);
  eq("마감 1초 전 → 아직 열림", r.closed, false);
  eq("마감 1초 전 → 오늘 마감", r.label, "오늘 마감!");
  eq("마감 1초 전 → 1초", r.seconds, 1);
  eq("remainText 초 표기", TM.remainText({ closed: false, days: 0, hours: 1, minutes: 2, seconds: 3 }), "0일 01:02:03");

  r = TM.remain("abc");
  ok("now가 숫자가 아니면 현재 시각으로", r.deadlineMs === TM.DEADLINE_MS, r.label);
})();

/* 11. 성질 검사: 어떤 조합에서도 0 ≤ 확정 후 세금 ≤ 그대로 세금 */
(function () {
  var bad = 0, g, l, r;
  for (g = 0; g <= 3000; g += 50) {
    for (l = 0; l <= 3000; l += 50) {
      r = TM.compute({ gain: g, loss: l });
      if (!(r.taxAfterWon >= 0 && r.taxAfterWon <= r.taxBeforeWon && r.savedWon >= 0)) bad++;
      if (r.netAfterMan !== g - l) bad++;
      if (!r.alreadyZero && l >= r.zeroAtLossMan && r.taxAfterWon !== 0) bad++;
    }
  }
  ok("61×61 조합 성질 검사 (세금 단조·손익통산 일치)", bad === 0, "위반 " + bad + "건");
})();

/* 12. 국세 10원 절사 */
(function () {
  eq("과세표준 1원 → 0원", TM.taxWon(1), 0);
  eq("과세표준 45원 → 0원(10원 미만 절사)", TM.taxWon(45), 0);
  eq("과세표준 46원 → 10원", TM.taxWon(46), 10);
  eq("과세표준 250만원 → 55만원", TM.taxWon(2500000), 550000);
  eq("음수 과세표준 → 0", TM.taxWon(-1000), 0);
  eq("taxMan(250) = 55만원", TM.taxMan(250), 55);
})();
