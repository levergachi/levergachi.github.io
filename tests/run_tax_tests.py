#!/usr/bin/env python3
"""tax.js (연말 양도세·손익통산 계산기) 검증 러너.

1) tax.js + tests/tax.test.js 를 dukpy(실제 JS 엔진)로 실행해 JS 단위 테스트를 판정한다.
2) tests/test_tax_py.py (Python 독립 구현 단위 테스트)를 함께 돌린다.
3) JS 결과와 Python 결과를 교차 검증한다 — 격자 조합·증권사 합산 예시·D-day.

사용: python3 tests/run_tax_tests.py
"""
import json
import os
import sys
import unittest

import dukpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import tax_py as PY  # noqa: E402


def load_js():
    with open(os.path.join(ROOT, "tax.js"), encoding="utf-8") as f:
        lib = f.read()
    with open(os.path.join(HERE, "tax.test.js"), encoding="utf-8") as f:
        tests = f.read()
    return lib, tests


def run_js_unit_tests():
    lib, tests = load_js()
    out = dukpy.evaljs(lib + "\n" + tests + "\nJSON.stringify({tests: TESTS});")
    return json.loads(out)["tests"]


def js_call(lib, expr):
    return json.loads(dukpy.evaljs(lib + "\nJSON.stringify(" + expr + ");"))


def main():
    lib, _ = load_js()

    # ---- 1) JS 단위 테스트 ----
    tests = run_js_unit_tests()
    fails = [t for t in tests if not t["pass"]]
    print("[JS 단위 테스트] %d/%d 통과 (dukpy JS 엔진 실행)" % (len(tests) - len(fails), len(tests)))
    for t in tests:
        print("  %s  %s  — %s" % ("PASS" if t["pass"] else "FAIL", t["name"], t["detail"]))
    if fails:
        print("\n실패 %d건" % len(fails))

    # ---- 2) Python 단위 테스트 ----
    print("\n[Python 단위 테스트] tests/test_tax_py.py")
    import test_tax_py
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_tax_py)
    res = unittest.TextTestRunner(verbosity=1, stream=sys.stdout).run(suite)
    py_ok = res.wasSuccessful()
    print("  → %d건 중 실패 %d" % (res.testsRun, len(res.failures) + len(res.errors)))

    # ---- 3) 교차 검증 ----
    print("\n[교차 검증] JS(TaxMath) ↔ Python 독립 구현")
    keys = ("taxBeforeWon", "taxAfterWon", "savedWon", "netAfterMan", "taxableBeforeMan",
            "taxableAfterMan", "wastedLossMan", "zeroAtLossMan", "mode")
    bad, n = [], 0
    for g in range(0, 3001, 37):
        for l in range(0, 3001, 73):
            n += 1
            o = js_call(lib, "TaxMath.compute({gain:%r,loss:%r})" % (g, l))
            p = PY.compute(g, l)
            if any(o[k] != p[k] for k in keys):
                bad.append((g, l, o, p))
    print("  %s  격자 %d조합(이익·손실 0~3,000만) 세금·절세·통산·모드 일치"
          % ("PASS" if not bad else "FAIL", n))
    for b in bad[:5]:
        print("     gain=%s loss=%s → JS %s / PY %s" % (b[0], b[1], b[2], b[3]))

    ok_list = [not bad]
    e = js_call(lib, "TaxMath.brokerExample(400,400)")
    pe = PY.broker_example(400, 400)
    one = all(e[k] == pe[k] for k in ("sumMan", "combinedTaxMan", "splitTaxMan", "extraMan"))
    ok_list.append(one)
    print("  %s  증권사 합산 예시 (A 400 + B 400 → 합산 %s만원 · 따로 %s만원 · 차 %s만원)"
          % ("PASS" if one else "FAIL", e["combinedTaxMan"], e["splitTaxMan"], e["extraMan"]))

    nows = [PY.DEADLINE_MS - (12 * 86400000 + 11 * 3600000 + 15 * 60000),
            PY.DEADLINE_MS, PY.DEADLINE_MS + 3600000, PY.DEADLINE_MS - 1000, 0]
    for now in nows:
        r = js_call(lib, "TaxMath.remain(%d)" % now)
        rp = PY.remain(now)
        same = all(r[k] == rp[k] for k in ("closed", "days", "hours", "minutes", "seconds", "label", "ms"))
        ok_list.append(same)
        print("  %s  D-day now=%d → %s (%s)" % ("PASS" if same else "FAIL", now, r["label"], r["text"]))

    ok = (not fails) and py_ok and all(ok_list)
    print("\n결과: %s — JS %d건 · Python %d건 · 교차검증 %d건"
          % ("전체 통과" if ok else "실패 있음", len(tests), res.testsRun, n + 1 + len(nows)))
    print("[화면 기준값]")
    for g, l in ((1000, 0), (1000, 250), (1000, 750), (1000, 1500), (400, 0)):
        r = PY.compute(g, l)
        print("  이익 %5d만 · 손실 %5d만 → 그대로 %8s원 · 확정 후 %8s원 · 절세 %8s원 (%s)"
              % (g, l, format(r["taxBeforeWon"], ","), format(r["taxAfterWon"], ","),
                 format(r["savedWon"], ","), r["mode"]))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
