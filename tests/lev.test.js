/* lev.js 단위 테스트 (JS) — tests/run_tests.py 가 dukpy 로 실행한다.
   결과는 전역 TESTS 배열에 쌓이고, 러너가 각 항목을 판정한다. */
var TESTS = [];
function ok(name, cond, detail) { TESTS.push({ name: name, pass: !!cond, detail: detail == null ? "" : String(detail) }); }
function near(name, a, b, tol, detail) {
  var d = Math.abs(a - b);
  ok(name, d <= tol, "got " + a + " vs " + b + " (Δ" + d + " ≤ " + tol + ")" + (detail ? " " + detail : ""));
}
function relNear(name, a, b, rtol, detail) {
  var d = Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
  ok(name, d <= rtol, "got " + a + " vs " + b + " (rel " + d + " ≤ " + rtol + ")" + (detail ? " " + detail : ""));
}

var LM = LevMath;
var D = LM.DAYS;

/* 1. 난수: Lehmer LCG 첫 값이 해석적으로 계산한 값과 일치 */
(function () {
  var r = LM.rng(1), v = [r(), r(), r()];
  var s = 1, ex = [];
  for (var i = 0; i < 3; i++) { s = (s * 16807) % 2147483647; ex.push(s / 2147483647); }
  ok("rng(1) 첫 3개 값 일치", v[0] === ex[0] && v[1] === ex[1] && v[2] === ex[2], JSON.stringify(v));
  ok("rng 범위 (0,1)", v.every(function (x) { return x > 0 && x < 1; }), "");
  /* 표준정규: 평균 0, 분산 1 (20만 개) */
  var nd = LM.normals(LM.rng(7)), n = 200000, sum = 0, sum2 = 0, x;
  for (var k = 0; k < n; k++) { x = nd(); sum += x; sum2 += x * x; }
  var m = sum / n, va = sum2 / n - m * m;
  near("정규분포 평균 0", m, 0, 0.02);
  near("정규분포 분산 1", va, 1, 0.02);
})();

/* 2. 백분위·분할일 */
(function () {
  var s = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  ok("pctile 50%", LM.pctile(s, 0.5) === 6, LM.pctile(s, 0.5));
  ok("pctile 0%", LM.pctile(s, 0) === 1, LM.pctile(s, 0));
  ok("pctile 100%", LM.pctile(s, 1) === 11, LM.pctile(s, 1));
  var sd6 = LM.splitDays(126, 6);
  ok("splitDays(126,6)=0,21,42,63,84,105", JSON.stringify(sd6) === JSON.stringify([0, 21, 42, 63, 84, 105]), JSON.stringify(sd6));
  var sd1 = LM.splitDays(252, 1);
  ok("splitDays(252,1)=[0]", JSON.stringify(sd1) === "[0]", JSON.stringify(sd1));
  var sd12 = LM.splitDays(63, 12);
  ok("splitDays(63,12) 12개·중복없음·마지막<63", sd12.length === 12 && sd12[sd12.length - 1] < 63, JSON.stringify(sd12));
})();

/* 3. 일간 파라미터 해석해 */
(function () {
  var p = LM.dailyParams(0.08, 0.30);
  var sd = 0.30 / Math.sqrt(252);
  near("sd = σ/√252", p.sd, sd, 1e-15);
  near("ml = ln(1+μ)/252 - σd²/2", p.ml, Math.log(1.08) / 252 - sd * sd / 2, 1e-15);
  near("비용 일할 1.5%/252", p.fd, 0.015 / 252, 1e-15);
})();

/* 4. L=1·비용 0이면 레버리지 = 본주 (경로별 완전 일치), 비용이 있으면 그만큼 아래 */
(function () {
  var r = LM.simulate({ L: 1, muA: 0.08, sigma: 0.30, days: 126, splits: 1, paths: 400, fee: 0 });
  ok("L=1·비용0: 본주보다 낮을 확률 0", r.probLevBelow === 0, r.probLevBelow);
  near("L=1·비용0: 중간값 완전 일치", r.lev.p50, r.und.p50, 1e-12);
  near("L=1·비용0: 변동성 끌림 0", r.dragAnnual, 0, 1e-12);
  var rf = LM.simulate({ L: 1, muA: 0.08, sigma: 0.30, days: 126, splits: 1, paths: 400 });
  ok("L=1·비용1.5%: 본주보다 항상 낮다", rf.probLevBelow === 1 && rf.lev.p50 < rf.und.p50, rf.probLevBelow + " " + rf.lev.p50 + "<" + rf.und.p50);
})();

/* 5. 중간값(기하) 해석해와 MC 일치: median ≈ exp(n·ml) */
(function () {
  var cases = [{ days: 252, L: 1, muA: 0.08, sigma: 0.30 }, { days: 63, L: 1, muA: -0.20, sigma: 0.45 }];
  cases.forEach(function (c) {
    var p = LM.dailyParams(c.muA, c.sigma), r = LM.simulate(c);
    var theory = Math.exp(c.days * p.ml);
    relNear("본주 중간값 해석해 일치 (" + c.days + "일, σ=" + c.sigma + ")", r.und.p50, theory, 0.03);
    var meanTheory = Math.exp(c.days * (p.ml + p.sd * p.sd / 2));
    relNear("본주 기대값 해석해 일치 (" + c.days + "일)", r.und.mean, meanTheory, 0.04);
  });
})();

/* 6. 변동성 끌림: MC가 이론치 L(L-1)/2·σ² 와 근사 */
(function () {
  [[0.15, 3], [0.30, 3], [0.50, 2]].forEach(function (c) {
    var r = LM.simulate({ L: c[1], muA: 0.08, sigma: c[0], days: 252, splits: 1 });
    var th = LM.volDrag(c[0], c[1]);
    relNear("변동성 끌림 ≈ L(L-1)/2·σ² (σ=" + c[0] + ", L=" + c[1] + ")", r.dragAnnual, th, 0.12);
  });
  /* σ가 커지면 레버리지 중간값이 줄어든다 */
  var a = LM.simulate({ L: 3, sigma: 0.15, days: 252 }), b = LM.simulate({ L: 3, sigma: 0.30, days: 252 }), c2 = LM.simulate({ L: 3, sigma: 0.50, days: 252 });
  ok("σ↑ → 3배 중간값↓", a.lev.p50 > b.lev.p50 && b.lev.p50 > c2.lev.p50, [a.lev.p50, b.lev.p50, c2.lev.p50].join(" > "));
  ok("σ↑ → 3배가 본주에 질 확률↑", a.probLevBelow < b.probLevBelow && b.probLevBelow < c2.probLevBelow, [a.probLevBelow, b.probLevBelow, c2.probLevBelow].join(" < "));
})();

/* 7. 분할매수: 기대값 항등식 (1/N)Σ(1+μ)^(T-t_k) */
(function () {
  var muA = 0.08, days = 252, N, r, sd, expv, k, t, sum;
  [1, 3, 6, 12].forEach(function (n) {
    N = n; r = LM.simulate({ L: 1, muA: muA, sigma: 0.30, days: days, splits: N });
    sd = LM.splitDays(days, N); sum = 0;
    for (k = 0; k < sd.length; k++) { t = (days - sd[k]) / D; sum += Math.pow(1 + muA, t); }
    expv = sum / N;
    relNear("분할매수 " + N + "회 기대값 항등식", r.und.mean, expv, 0.03);
  });
  /* 같은 조건: 나눠 살수록 기대값은 조금 낮고 흩어짐(표준편차)은 작다 */
  var one = LM.simulate({ L: 1, muA: 0.08, sigma: 0.30, days: 252, splits: 1 });
  var six = LM.simulate({ L: 1, muA: 0.08, sigma: 0.30, days: 252, splits: 6 });
  ok("분할매수 6회: 기대값은 낮아진다", six.und.mean < one.und.mean, one.und.mean + " > " + six.und.mean);
  ok("분할매수 6회: 표준편차는 작아진다", six.und.std < one.und.std * 0.75, one.und.std + " → " + six.und.std);
  ok("분할매수 12회: 표준편차 더 작다", LM.simulate({ L: 1, muA: 0.08, sigma: 0.30, days: 252, splits: 12 }).und.std < six.und.std, "");
})();

/* 8. 손익분기: f(breakeven) ≈ 0, 닫힌 꼴 근사와 일치 */
(function () {
  [[0.30, 3], [0.15, 3], [0.50, 3], [0.30, 2], [0.30, 3, 0]].forEach(function (c) {
    var sigma = c[0], L = c[1], be = LM.breakeven(sigma, L, c[2]), fee = c[2] == null ? LM.FEE : c[2];
    var p = LM.dailyParams(be, sigma, fee);
    var diff = LM.expectedDailyLogLevered(be, sigma, L, fee) - p.ml;
    near("손익분기에서 레버리지-본주 중간값 차 0 (σ=" + sigma + ", L=" + L + ")", diff, 0, 1e-6);
    var approx = Math.exp((L + 1) * sigma * sigma / 2 + fee / (L - 1)) - 1;
    near("손익분기 ≈ exp((L+1)σ²/2 + 비용/(L-1))-1 (σ=" + sigma + ", L=" + L + ")", be, approx, 0.02);
  });
  ok("σ↑ → 손익분기↑", LM.breakeven(0.15, 3) < LM.breakeven(0.30, 3) && LM.breakeven(0.30, 3) < LM.breakeven(0.50, 3),
    [LM.breakeven(0.15, 3), LM.breakeven(0.30, 3), LM.breakeven(0.50, 3)].join(" < "));
  ok("비용↑ → 손익분기↑", LM.breakeven(0.30, 3, 0) < LM.breakeven(0.30, 3, 0.03), "");
})();

/* 9. 시드 고정 → 결과 재현, 시드 변경 → 결과 달라짐 */
(function () {
  var a = LM.simulate({ L: 3, sigma: 0.30, days: 252, splits: 3 });
  var b = LM.simulate({ L: 3, sigma: 0.30, days: 252, splits: 3 });
  ok("같은 시드 = 같은 결과", a.lev.p50 === b.lev.p50 && a.probLevBelow === b.probLevBelow, a.lev.p50);
  var c = LM.simulate({ L: 3, sigma: 0.30, days: 252, splits: 3, seed: 12345 });
  ok("다른 시드 = 다른 결과(같은 자릿수)", c.lev.p50 !== a.lev.p50 && Math.abs(c.lev.p50 - a.lev.p50) / a.lev.p50 < 0.15, a.lev.p50 + " vs " + c.lev.p50);
})();

/* 10. 단조성·경계: 비용↑ → 레버리지 중간값↓, 파산확률 0, 경로/기간 */
(function () {
  var noFee = LM.simulate({ L: 3, sigma: 0.30, days: 252, fee: 0 }), withFee = LM.simulate({ L: 3, sigma: 0.30, days: 252, fee: 0.03 });
  ok("비용↑ → 3배 중간값↓", noFee.lev.p50 > withFee.lev.p50, noFee.lev.p50 + " > " + withFee.lev.p50);
  ok("기본 설정 파산확률 0", LM.simulate({ L: 3, sigma: 0.30, days: 252 }).ruinProb === 0, "");
  ok("σ=50%에서도 파산확률 0", LM.simulate({ L: 3, sigma: 0.50, days: 252 }).ruinProb === 0, "");
  var m3 = LM.simulate({ L: 3, sigma: 0.30, days: 63 }), y1 = LM.simulate({ L: 3, sigma: 0.30, days: 252 });
  ok("기간↑ → 손실 확률↑", m3.lev.lossProb < y1.lev.lossProb, m3.lev.lossProb + " < " + y1.lev.lossProb);
  var fan = LM.simulate({ L: 3, sigma: 0.30, days: 252, splits: 6 }).fan;
  var last = fan.idx.length - 1;
  ok("팬차트 20~26개 지점·시작값 1·끝 252", fan.idx.length >= 20 && fan.idx.length <= 26 && fan.idx[0] === 0 && fan.idx[last] === 252 && Math.abs(fan.lev.p50[0] - 1) < 1e-9, fan.idx.length + " 지점");
  ok("팬차트 p10 < p50 < p90 (마지막 지점)", fan.lev.p10[last] < fan.lev.p50[last] && fan.lev.p50[last] < fan.lev.p90[last], [fan.lev.p10[last], fan.lev.p50[last], fan.lev.p90[last]].join(" / "));
})();

/* 11. 화면 기준값 (배포 페이지 대조용) */
var REF = (function () {
  var rows = [], pairs = [["SOXL", 3]], terms = [[63, "3개월"], [126, "6개월"], [252, "1년"]], vols = [[0.15, "낮음"], [0.30, "보통"], [0.50, "높음"]];
  terms.forEach(function (t) {
    vols.forEach(function (v) {
      var r = LM.simulate({ L: 3, muA: 0.08, sigma: v[0], days: t[0], splits: 3 });
      rows.push({
        term: t[1], vol: v[1], sigma: v[0], days: t[0], splits: 3,
        levP50: r.lev.p50, levP10: r.lev.p10, levP90: r.lev.p90,
        undP50: r.und.p50, probLevBelow: r.probLevBelow, drag: r.dragAnnual,
        be: LM.breakeven(v[0], 3)
      });
    });
  });
  return rows;
})();
