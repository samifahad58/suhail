"""
compliance-math — single source of truth for compliance percentage math.

Mirrors `frontend/src/lib/compliance-math.js` line-for-line in semantics.
Used by every backend view, serializer and snapshot task that needs to
report a compliance rate.

Formula
-------
    denominator = compliant + partial + non_compliant
    numerator   = compliant + (partial * 0.5)
    rate        = numerator / denominator * 100
    NOT_APPLICABLE contributes to NEITHER side.

Returns ``None`` when the denominator is 0 — never coerce to 0 or 100,
both are misleading. Callers decide how to render the empty case.
"""
from typing import Optional


def calculate_compliance_rate(
    *,
    compliant: int = 0,
    partial: int = 0,
    non_compliant: int = 0,
    # not_applicable kept in the signature so callers using kwargs read naturally,
    # but it does not enter the math at all.
    not_applicable: int = 0,
) -> Optional[float]:
    """
    Returns a float 0-100 rounded to 1 decimal, or ``None`` if no scorable
    controls (denominator <= 0).
    """
    _ = not_applicable                       # explicitly unused
    denominator = compliant + partial + non_compliant
    if denominator <= 0:
        return None
    numerator = compliant + (partial * 0.5)
    return round(numerator / denominator * 100, 1)
