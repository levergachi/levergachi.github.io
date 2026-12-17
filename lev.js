/* 레버가치 — 레버리지 vs 본주 시뮬레이터 수학 엔진
   ES5 · DOM 없음 · window.LevMath / require 둘 다 지원
   모델: 본주는 기하브라운운동(연 산술기대수익 muA, 연 변동성 sigma),
         레버리지 상품은 '매일' L배로 리셋되는 일간 복리(비용 연 fee 차감).
   검증: tests/lev.test.js (Python dukpy로 실행) — 해석해·몬테카를로 일치 검사. */
(function (g) {
  "use strict";

  var DAYS = 252;
  var FEE = 0.015;        /* 운용보수 + 차입비용 합쳐 연 1.5% 가정 */
  var PATHS = 2400;       /* 한 번에 굴리는 경로 수 */
  var SEED = 20261217;    /* 고정 시드 → 화면을 새로 열어도 같은 숫자 */

  /* ---- 난수 (Lehmer LCG: double 정밀도 안에서 정확, 브라우저·Duktape 동일) ---- */
  function rng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  /* Box-Muller — 같은 시드면 언제나 같은 표준정규 수열 */
  function normals(rand) {
    var spare = null;
    return function () {
      if (spare !== null) { var v = spare; spare = null; return v; }
      var u1 = rand(); if (u1 < 1e-12) u1 = 1e-12;
      var u2 = rand();
      var r = Math.sqrt(-2 * Math.log(u1)), th = 2 * Math.PI * u2;
      spare = r * Math.sin(th);
      return r * Math.cos(th);
    };
  }

  function sortedCopy(a) {
    var b = a.slice(0);
    b.sort(function (x, y) { return x - y; });
    return b;
  }
  function pctile(sorted, q) {
    if (!sorted.length) return 0;
    var i = Math.round(q * (sorted.length - 1));
    if (i < 0) i = 0;
    if (i >= sorted.length) i = sorted.length - 1;
    return sorted[i];
  }

  /* 분할매수 시점: 0, n/N, 2n/N ... (마지막은 0일 전에 산 것으로) */
  function splitDays(days, splits) {
    var out = [], k, d;
    for (k = 0; k < splits; k++) {
      d = Math.round(k * days / splits);
      if (d >= days) d = days - 1;
      if (out.indexOf(d) < 0) out.push(d);
    }
    return out;
  }

  /* ---- 해석해 ----
     본주: 1년 로그수익 = ln(1+muA) - sigma^2/2  (중간값 exp(그 값))
     레버리지 일간 기대 로그수익은 닫힌 꼴이 없어 구적법으로 계산한다. */
  function dailyParams(muA, sigma, fee) {
    var sd = sigma / Math.sqrt(DAYS);
    return { sd: sd, ml: Math.log(1 + muA) / DAYS - sd * sd / 2, fd: (fee == null ? FEE : fee) / DAYS };
  }

  /* E[ln(1 + L(e^X - 1) - 비용)] ,  X ~ N(ml, sd^2)  — 구간 [-8,8] 사다리꼴 적분 */
  function expectedDailyLogLevered(muA, sigma, L, fee, steps) {
    var p = dailyParams(muA, sigma, fee), N = steps || 400, a = -8, b = 8,
      h = (b - a) / N, sum = 0, i, z, w, X, q, e;
    for (i = 0; i <= N; i++) {
      z = a + i * h;
      w = (i === 0 || i === N) ? 0.5 : 1;
      X = p.ml + p.sd * z;
      e = Math.exp(X);
      q = 1 + L * (e - 1) - p.fd;
      sum += w * Math.exp(-z * z / 2) * Math.log(q > 1e-12 ? q : 1e-12);
    }
    return sum * h / Math.sqrt(2 * Math.PI);
  }

  /* 본주 중간값과 레버리지 중간값이 같아지는 본주 연 산술수익률(손익분기) */
  function breakeven(sigma, L, fee) {
    var p0 = dailyParams(0, sigma, fee);
    function f(muA) {
      var p = dailyParams(muA, sigma, fee);
      return expectedDailyLogLevered(muA, sigma, L, fee) - p.ml;
    }
    var lo = -0.95, hi = 4.0;
    if (f(lo) > 0) return lo;
    if (f(hi) < 0) return hi;
    var mid, k;
    for (k = 0; k < 80; k++) {
      mid = (lo + hi) / 2;
      if (f(mid) < 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* 이론적 변동성 끌림 (연, 로그): L(L-1)/2 * sigma^2 */
  function volDrag(sigma, L) { return L * (L - 1) / 2 * sigma * sigma; }

  /* ---- 몬테카를로 ----
     같은 정규수열(공통난수)로 본주와 레버리지를 같이 굴려 '같은 시장'을 비교한다. */
  function simulate(cfg) {
    cfg = cfg || {};
    var L = cfg.L || 3,
      muA = cfg.muA == null ? 0.08 : cfg.muA,
      sigma = cfg.sigma == null ? 0.30 : cfg.sigma,
      days = cfg.days || DAYS,
      splits = cfg.splits || 1,
      paths = cfg.paths || PATHS,
      seed = cfg.seed || SEED,
      fee = cfg.fee == null ? FEE : cfg.fee;

    var p = dailyParams(muA, sigma, fee), sd = p.sd, ml = p.ml, fd = p.fd;
    var step = Math.max(1, Math.round(days / 24)), fanIdx = [], t;
    for (t = 0; t <= days; t += step) fanIdx.push(t);
    if (fanIdx[fanIdx.length - 1] !== days) fanIdx.push(days);
    var S = fanIdx.length, sd0 = splitDays(days, splits), isSplit = {}, k;
    for (k = 0; k < sd0.length; k++) isSplit[sd0[k]] = 1;

    var levTerm = [], undTerm = [], ruin = 0, below = 0,
      levFan = [], undFan = [], j;
    for (j = 0; j < S; j++) { levFan.push([]); undFan.push([]); }

    var i, d, u, l, iu, il, cnt, fi, nd, X, e, q, ok;
    for (i = 0; i < paths; i++) {
      nd = normals(rng(seed + i * 7919 + 1));
      u = 1; l = 1; iu = 0; il = 0; cnt = 0; fi = 0;
      for (t = 0; t <= days; t++) {
        if (isSplit[t]) { iu += 1 / u; il += 1 / Math.max(l, 1e-9); cnt++; }
        if (fi < S && fanIdx[fi] === t) {
          levFan[fi].push(l * il / splits + (splits - cnt) / splits);
          undFan[fi].push(u * iu / splits + (splits - cnt) / splits);
          fi++;
        }
        if (t === days) break;
        X = ml + sd * nd();
        e = Math.exp(X);
        u *= e;
        q = 1 + L * (e - 1) - fd;
        if (q <= 0) { l = 0; ruin++; } else { l *= q; }
      }
      levTerm.push(l * il / splits);
      undTerm.push(u * iu / splits);
      if (levTerm[i] < undTerm[i]) below++;
    }

    function summ(arr) {
      var s = sortedCopy(arr), n = s.length, loss = 0, m = 0, lg = 0, x;
      for (x = 0; x < n; x++) { m += s[x]; if (s[x] < 1 - 1e-12) loss++; lg += Math.log(Math.max(s[x], 1e-9)); }
      m = m / n;
      var v = 0;
      for (x = 0; x < n; x++) v += (s[x] - m) * (s[x] - m);
      return {
        p10: pctile(s, 0.10), p25: pctile(s, 0.25), p50: pctile(s, 0.50),
        p75: pctile(s, 0.75), p90: pctile(s, 0.90),
        mean: m, std: Math.sqrt(v / n), logMean: lg / n, lossProb: loss / n
      };
    }

    var LEV = summ(levTerm), UND = summ(undTerm), T = days / DAYS;
    /* 변동성 끌림(연, 로그): L x 본주 로그성장 - 레버리지 로그성장 - 비용.
       분할매수·경로 수와 무관한 상품 고유값이라 해석해(구적법)로 계산한다. */
    var undLogY = Math.log(1 + muA) - sigma * sigma / 2;
    var dragAnnual = L * undLogY - expectedDailyLogLevered(muA, sigma, L, fee) * DAYS - fee;
    var fan = { idx: fanIdx, lev: {}, und: {} };
    ["p10", "p50", "p90"].forEach(function (q) {
      fan.lev[q] = fanIdx.map(function (_, jj) { return pctile(sortedCopy(levFan[jj]), q === "p10" ? 0.10 : q === "p90" ? 0.90 : 0.50); });
      fan.und[q] = fanIdx.map(function (_, jj) { return pctile(sortedCopy(undFan[jj]), q === "p10" ? 0.10 : q === "p90" ? 0.90 : 0.50); });
    });

    return {
      cfg: { L: L, muA: muA, sigma: sigma, days: days, splits: splits, paths: paths, fee: fee },
      lev: LEV, und: UND,
      probLevBelow: below / paths,
      ruinProb: ruin / paths,
      dragAnnual: dragAnnual,
      fan: fan
    };
  }

  var api = {
    DAYS: DAYS, FEE: FEE, PATHS: PATHS, SEED: SEED,
    TERMS: [
      { k: "m3", label: "3개월", days: 63 },
      { k: "m6", label: "6개월", days: 126 },
      { k: "y1", label: "1년", days: 252 }
    ],
    VOLS: [
      { k: "low", label: "낮음", sigma: 0.15 },
      { k: "mid", label: "보통", sigma: 0.30 },
      { k: "high", label: "높음", sigma: 0.50 }
    ],
    SPLITS: [1, 3, 6, 12],
    LEVERAGES: [2, 3],
    rng: rng, normals: normals, pctile: pctile, splitDays: splitDays,
    dailyParams: dailyParams,
    expectedDailyLogLevered: expectedDailyLogLevered,
    breakeven: breakeven, volDrag: volDrag,
    simulate: simulate
  };
  g.LevMath = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
