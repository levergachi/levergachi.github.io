#!/usr/bin/env python3
"""Python 단위 테스트 — tax.js 와 별개로 규칙을 다시 구현한 tax_py.py 를 검사한다.

손으로 계산한 기대값만 넣는다(구현을 그대로 베껴 확인하는 테스트가 되지 않도록).
실행: python3 -m unittest tests/test_tax_py.py   또는   python3 tests/test_tax_py.py
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tax_py as T  # noqa: E402


class TestRates(unittest.TestCase):
    def test_rate_is_22_percent(self):
        self.assertEqual(T.RATE, 0.22)
        self.assertEqual(T.DEDUCT_MAN, 250)

    def test_deadline_is_1250_kst(self):
        # 2026-12-30 09:50 KST == 2026-12-30 00:50 UTC
        self.assertEqual(T.DEADLINE_MS % 86400000, (0 * 3600 + 50 * 60) * 1000)


class TestBoundaries(unittest.TestCase):
    def test_zero(self):
        r = T.compute(0, 0)
        self.assertEqual((r["taxBeforeWon"], r["taxAfterWon"], r["savedWon"]), (0, 0, 0))
        self.assertEqual(r["mode"], "no-tax")

    def test_gain_equals_deduction(self):
        self.assertEqual(T.compute(250, 0)["taxBeforeWon"], 0)

    def test_one_won_over_deduction_bracket(self):
        r = T.compute(251, 0)
        self.assertEqual(r["taxableBeforeMan"], 1)
        self.assertEqual(r["taxBeforeWon"], 2200)  # 1만원 × 22%

    def test_loss_below_deduction_saves_nothing(self):
        r = T.compute(250, 100)
        self.assertEqual((r["taxAfterWon"], r["savedWon"]), (0, 0))
        self.assertEqual(r["mode"], "no-tax")

    def test_typical_case(self):
        r = T.compute(1000, 250)
        self.assertEqual(r["taxBeforeWon"], 1650000)   # (1000-250) × 22%
        self.assertEqual(r["netAfterMan"], 750)
        self.assertEqual(r["taxableAfterMan"], 500)
        self.assertEqual(r["taxAfterWon"], 1100000)
        self.assertEqual(r["savedWon"], 550000)

    def test_exact_zero_point(self):
        r = T.compute(1000, 750)
        self.assertEqual(r["zeroAtLossMan"], 750)
        self.assertEqual(r["taxAfterWon"], 0)
        self.assertEqual(r["savedWon"], 1650000)
        self.assertEqual(r["mode"], "full")

    def test_loss_beyond_gain_is_wasted(self):
        r = T.compute(1000, 3000)
        self.assertEqual(r["savedWon"], 1650000)      # 절세는 여기서 멈춤
        self.assertEqual(r["wastedLossMan"], 2000)    # 이월 없음
        self.assertEqual(r["netAfterMan"], -2000)     # 음수 방어
        self.assertEqual(r["mode"], "capped")

    def test_negative_inputs(self):
        r = T.compute(-500, -100)
        self.assertEqual((r["gainMan"], r["lossMan"]), (0, 0))
        self.assertEqual(r["taxBeforeWon"], 0)

    def test_garbage_inputs(self):
        self.assertEqual(T.compute("abc", None)["savedWon"], 0)
        self.assertEqual(T.compute(float("nan"), float("inf"))["taxBeforeWon"], 0)

    def test_decimal_loss(self):
        r = T.compute(1000, 123.45)
        self.assertAlmostEqual(r["netAfterMan"], 876.55, places=6)
        self.assertEqual(r["taxAfterWon"], 1378410)
        self.assertEqual(r["savedWon"], 271590)


class TestBrokerDeduction(unittest.TestCase):
    def test_two_brokers_one_deduction(self):
        e = T.broker_example(400, 400)
        self.assertEqual(e["sumMan"], 800)
        self.assertEqual(e["combinedTaxMan"], 121)   # (800-250) × 22%
        self.assertEqual(e["splitTaxMan"], 66)       # 33 + 33 (틀린 계산)
        self.assertEqual(e["extraMan"], 55)

    def test_one_broker_no_extra(self):
        e = T.broker_example(400, 0)
        self.assertEqual(e["extraMan"], 0)           # 한 곳뿐이면 차이 없음


class TestDday(unittest.TestCase):
    def test_d12(self):
        r = T.remain(T.DEADLINE_MS - (12 * 86400000 + 11 * 3600000 + 15 * 60000))
        self.assertEqual((r["label"], r["days"], r["hours"], r["minutes"]), ("D-12", 12, 11, 15))
        self.assertFalse(r["closed"])

    def test_closed(self):
        r = T.remain(T.DEADLINE_MS)
        self.assertTrue(r["closed"])
        self.assertEqual(r["label"], "마감")
        self.assertEqual(r["ms"], 0)

    def test_after_deadline_stays_closed(self):
        r = T.remain(T.DEADLINE_MS + 86400000)
        self.assertTrue(r["closed"])
        self.assertEqual((r["days"], r["hours"]), (0, 0))

    def test_last_second(self):
        r = T.remain(T.DEADLINE_MS - 1000)
        self.assertFalse(r["closed"])
        self.assertEqual(r["label"], "오늘 마감!")
        self.assertEqual(r["seconds"], 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
