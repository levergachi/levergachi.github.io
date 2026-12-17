#!/usr/bin/env python3
"""lev.json 생성기 — 차트 원자료(charts.json)에서 '최근 100거래일 실제 기록'을 뽑는다.

3배 ETF가 실제로 본주 수익률의 3배에 못 미친 폭(괴리)을 화면에 보여 주기 위한 것.
자료가 갱신되면 이 스크립트를 다시 돌려 lev.json을 커밋하면 된다.

사용: python3 make_lev_json.py
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
PAIRS = [("SOXL", "SMH", 3), ("TQQQ", "QQQ", 3), ("TECL", "XLK", 3),
         ("LABU", "IWM", 3), ("TSLL", "TSLA", 2), ("AMDL", "AMZN", 2)]
WINDOW = 100


def fmt_date(d):
    return f"20{d[0:2]}-{d[2:4]}-{d[4:6]}"


def stats(p):
    rets = [p[i] / p[i - 1] - 1 for i in range(1, len(p))]
    mean = sum(rets) / len(rets)
    var = sum((r - mean) ** 2 for r in rets) / (len(rets) - 1)
    return p[-1] / p[0] - 1, math.sqrt(var) * math.sqrt(252)


def main():
    with open(os.path.join(ROOT, "charts.json"), encoding="utf-8") as f:
        items = json.load(f)["items"]
    out = {"as_of": None, "window": WINDOW, "pairs": []}
    for lev, und, L in PAIRS:
        a, b = items.get(lev), items.get(und)
        if not a or not b:
            print(f"  건너뜀(자료 없음): {lev}/{und}")
            continue
        n = min(WINDOW, len(a["p"]) - 1, len(b["p"]) - 1)
        pa, pb = a["p"][-(n + 1):], b["p"][-(n + 1):]
        da = a["d"][-(n + 1):]
        lr, lv = stats(pa)
        ur, uv = stats(pb)
        row = {
            "lev": lev, "und": und, "L": L, "days": n,
            "from": fmt_date(da[0]), "to": fmt_date(da[-1]),
            "levRet": round(lr * 100, 1), "undRet": round(ur * 100, 1),
            "naive": round(L * ur * 100, 1),
            "gap": round((lr - L * ur) * 100, 1),
            "levVol": round(lv * 100, 1), "undVol": round(uv * 100, 1),
        }
        out["pairs"].append(row)
        out["as_of"] = row["to"]
        print(f"  {lev}/{und}: {row['from']}~{row['to']}  {lev} {row['levRet']:+.1f}% vs {und} {row['undRet']:+.1f}%"
              f" (본주×{L} {row['naive']:+.1f}% → {row['gap']:+.1f}%p)  변동성 {row['levVol']:.0f}%/ {row['undVol']:.0f}%")
    out["note"] = "실제 종가 기준 최근 100거래일 기록. 과거 결과이며 미래 수익률을 보장하지 않아요."
    with open(os.path.join(ROOT, "lev.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"lev.json 저장 완료 (기준일 {out['as_of']}, {len(out['pairs'])}쌍)")


if __name__ == "__main__":
    main()
