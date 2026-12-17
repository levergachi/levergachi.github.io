"""tax.js 와 독립된 Python 구현 — 교차 검증과 Python 단위 테스트에 함께 쓴다.

규칙은 tax.js 와 같다: (양도소득금액 − 기본공제 250만원) × 22%, 같은 해 실현 손익만 통산, 손실 이월 없음.
단, 여기서는 JS 코드를 옮겨 쓰지 않고 규칙을 처음부터 다시 구현한다(교차 검증의 의미).
"""
from datetime import datetime, timezone

RATE = 0.22
DEDUCT_MAN = 250
DEADLINE_MS = int(datetime(2026, 12, 30, 0, 50, tzinfo=timezone.utc).timestamp() * 1000)


def num(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return 0.0
    if n != n or n in (float("inf"), float("-inf")) or n < 0:
        return 0.0
    return round(n * 100) / 100


def to_won(man):
    """만원 → 원. JS Math.round 와 같게 half-up (Python round 는 은행가 반올림)."""
    x = man * 10000
    return int((x + 0.5) // 1) if x >= 0 else -int((-x + 0.5) // 1)


def tax_won(taxable_won):
    """과세표준(원) → 세금(원). 국세 10원 미만 절사."""
    if taxable_won <= 0:
        return 0
    return int(taxable_won * RATE / 10) * 10


def compute(gain, loss, multi=False):
    g, l = num(gain), num(loss)
    gw, lw = to_won(g), to_won(l)
    ded = DEDUCT_MAN * 10000
    offset = min(gw, lw)
    net = gw - lw
    before = tax_won(max(0, gw - ded))
    after = tax_won(max(0, net - ded))
    zero_at = max(0.0, g - DEDUCT_MAN)
    mode = "no-tax" if before == 0 else ("nothing-to-save" if before - after == 0
                                         else ("capped" if lw > gw - ded else "full"))
    return {
        "gainMan": gw / 10000,
        "lossMan": lw / 10000,
        "multiBroker": bool(multi),
        "deductionMan": DEDUCT_MAN,
        "rate": RATE,
        "offsetMan": offset / 10000,
        "netAfterMan": net / 10000,
        "taxableBeforeMan": max(0, gw - ded) / 10000,
        "taxableAfterMan": max(0, net - ded) / 10000,
        "taxBeforeWon": before,
        "taxAfterWon": after,
        "savedWon": before - after,
        "savedMan": (before - after) / 10000,
        "wastedLossMan": max(0, lw - gw) / 10000,
        "zeroAtLossMan": zero_at,
        "alreadyZero": before == 0,
        "useful": (before - after) > 0,
        "savedPerLossMan": ((before - after) / (offset / 10000)) if offset else 0.0,
        "mode": mode,
    }


def broker_example(a=400, b=400):
    a, b = num(a), num(b)
    combined = tax_won(max(0, to_won(a + b) - DEDUCT_MAN * 10000)) / 10000
    split = (tax_won(max(0, to_won(a) - DEDUCT_MAN * 10000))
             + tax_won(max(0, to_won(b) - DEDUCT_MAN * 10000))) / 10000
    return {"aMan": a, "bMan": b, "sumMan": a + b, "combinedTaxMan": combined,
            "splitTaxMan": split, "extraMan": combined - split}


def remain(now_ms):
    ms = DEADLINE_MS - now_ms
    closed = ms <= 0
    a = 0 if closed else int(ms)
    days, hours, minutes, seconds = (a // 86400000, (a % 86400000) // 3600000,
                                     (a % 3600000) // 60000, (a % 60000) // 1000)
    return {
        "nowMs": now_ms, "deadlineMs": DEADLINE_MS, "ms": ms, "closed": closed,
        "days": days, "hours": hours, "minutes": minutes, "seconds": seconds,
        "label": "마감" if closed else ("D-%d" % days if days > 0 else "오늘 마감!"),
    }
