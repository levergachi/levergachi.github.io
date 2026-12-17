#!/usr/bin/env python3
"""lev.js 수치 검증 러너.

1) lev.js + tests/lev.test.js 를 dukpy(실제 JS 엔진)로 실행해 단위 테스트를 판정한다.
2) 같은 계산을 Python으로 독립 구현해 JS 결과와 교차 검증한다(해석해·몬테카를로).
3) 화면에 표시될 기준값 표를 출력한다.

사용: python3 tests/run_tests.py
"""
import json
import math
import os
import sys

import dukpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def load_js():
    with open(os.path.join(ROOT, "lev.js"), encoding="utf-8") as f:
        lib = f.read()
    with open(os.path.join(HERE, "lev.test.js"), encoding="utf-8") as f:
        tests = f.read()
    return lib, tests


def run_js_unit_tests():
    lib, tests = load_js()
    out = dukpy.evaljs(lib + "\n" + tests + "\nJSON.stringify({works: 1}); var __o = {tests: TESTS, ref: REF}; JSON.stringify(__o)")
    return json.loads(out)


# ---------- 독립 구현(교차 검증용) ----------
DAYS = 252
FEE = 0.015


def normals_py(seed):
    """lev.js와 같은 Lehmer LCG + Box-Muller(같은 순서)."""
    s = seed % 2147483647
    if s <= 0:
        s += 2147483646
    state = {"s": s}
    spare = {"v": None}

    def rand():
        state["s"] = (state["s"] * 16807) % 2147483647
        return state["s"] / 2147483647

    def nxt():
        if spare["v"] is not None:
            v = spare["v"]
            spare["v"] = None
            return v
        u1 = rand()
        if u1 < 1e-12:
            u1 = 1e-12
        u2 = rand()
        r = math.sqrt(-2 * math.log(u1))
        th = 2 * math.pi * u2
        spare["v"] = r * math.sin(th)
        return r * math.cos(th)

    return nxt


def simulate_py(L, muA, sigma, days, splits, paths, seed=20261217, fee=FEE):
    sd = sigma / math.sqrt(DAYS)
    ml = math.log(1 + muA) / DAYS - sd * sd / 2
    fd = fee / DAYS
    marks = sorted({min(days - 1, round(k * days / splits)) for k in range(splits)})
    lev, und = [], []
    for i in range(paths):
        nd = normals_py(seed + i * 7919 + 1)
        u = l = 1.0
        iu = il = 0.0
        cnt = 0
        for t in range(days + 1):
            if t in marks:
                iu += 1 / u
                il += 1 / max(l, 1e-9)
                cnt += 1
            if t == days:
                break
            x = ml + sd * nd()
            e = math.exp(x)
            u *= e
            q = 1 + L * (e - 1) - fd
            l = 0.0 if q <= 0 else l * q
        lev.append(l * il / splits)
        und.append(u * iu / splits)
    return lev, und


def pct(a, q):
    s = sorted(a)
    i = round(q * (len(s) - 1))
    return s[max(0, min(len(s) - 1, i))]


def breakeven_py(sigma, L, fee=FEE, steps=400):
    sd = sigma / math.sqrt(DAYS)

    def f(muA):
        ml = math.log(1 + muA) / DAYS - sd * sd / 2
        fd = fee / DAYS
        a, b, h = -8, 8, 16 / steps
        tot = 0.0
        for i in range(steps + 1):
            z = a + i * h
            w = 0.5 if i in (0, steps) else 1.0
            x = ml + sd * z
            q = max(1e-12, 1 + L * (math.exp(x) - 1) - fd)
            tot += w * math.exp(-z * z / 2) * math.log(q)
        return tot * h / math.sqrt(2 * math.pi) - ml

    lo, hi = -0.95, 4.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if f(mid) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def main():
    data = run_js_unit_tests()
    tests, ref = data["tests"], data["ref"]
    fails = [t for t in tests if not t["pass"]]
    print(f"[JS 단위 테스트] {len(tests) - len(fails)}/{len(tests)} 통과 (dukpy JS 엔진 실행)")
    for t in tests:
        mark = "PASS" if t["pass"] else "FAIL"
        print(f"  {mark}  {t['name']}  — {t['detail']}")
    if fails:
        print(f"\n실패 {len(fails)}건")

    # ---- 교차 검증: Python 독립 구현 ----
    print("\n[Python 교차 검증]")
    chk = []

    def ck(name, a, b, tol, kind="rel"):
        d = abs(a - b) if kind == "abs" else abs(a - b) / max(1e-12, abs(b))
        passed = d <= tol
        chk.append(passed)
        print(f"  {'PASS' if passed else 'FAIL'}  {name}: JS={a:.6f} PY={b:.6f} Δ={d:.2e} (tol {tol})")

    for row in ref:
        lev, und = simulate_py(3, 0.08, row["sigma"], row["days"], row["splits"], 2400)
        ck(f"MC 중간값 {row['term']}·{row['vol']} 레버리지", row["levP50"], pct(lev, 0.5), 0.02)
        ck(f"MC 중간값 {row['term']}·{row['vol']} 본주", row["undP50"], pct(und, 0.5), 0.02)
        ck(f"MC p10 {row['term']}·{row['vol']}", row["levP10"], pct(lev, 0.10), 0.02)
        ck(f"MC p90 {row['term']}·{row['vol']}", row["levP90"], pct(lev, 0.90), 0.02)
        below = sum(1 for a, b in zip(lev, und) if a < b) / len(lev)
        ck(f"본주에 질 확률 {row['term']}·{row['vol']}", row["probLevBelow"], below, 0.02, "abs")
        ck(f"손익분기 {row['term']}·{row['vol']}", row["be"], breakeven_py(row["sigma"], 3), 0.01, "abs")

    # 해석해(닫힌 꼴)와 비교
    for sigma, L in [(0.15, 3), (0.30, 3), (0.50, 3)]:
        be = breakeven_py(sigma, L)
        approx = math.exp((L + 1) * sigma * sigma / 2 + FEE / (L - 1)) - 1
        ck(f"손익분기 닫힌꼴 σ={sigma} L={L}", be, approx, 0.02)

    # 기대값 항등식: (1/N)Σ(1+μ)^(T-t_k)
    for n in (1, 3, 6, 12):
        lev, und = simulate_py(1, 0.08, 0.30, 252, n, 2400, fee=0.0)
        marks = sorted({min(251, round(k * 252 / n)) for k in range(n)})
        theory = sum((1.08) ** ((252 - m) / DAYS) for m in marks) / n
        mean = sum(und) / len(und)
        ck(f"분할매수 {n}회 기대값 항등식", mean, theory, 0.03)
        # 같은 시드·비용 0에서 L=1이면 레버리지=본주
        mx = max(abs(a - b) for a, b in zip(lev, und))
        ck(f"L=1·비용0 경로별 일치 (분할 {n}회)", mx, 0.0, 1e-12, "abs")

    ok = not fails and all(chk)
    print(f"\n결과: {'전체 통과' if ok else '실패 있음'} — JS {len(tests)}건, 교차검증 {len(chk)}건")

    # 화면 표시용 기준값
    print("\n[화면 기준값] L=3, μ=8%, 분할 3회")
    for row in ref:
        print(f"  {row['term']:>4} {row['vol']:>2}: 3배 중간 {row['levP50']:.3f} (p10 {row['levP10']:.3f} ~ p90 {row['levP90']:.3f})"
              f" · 본주 중간 {row['undP50']:.3f} · 본주에 질 확률 {row['probLevBelow']*100:.1f}%"
              f" · 끌림 {row['drag']*100:.1f}%p · 손익분기 {row['be']*100:.1f}%")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
