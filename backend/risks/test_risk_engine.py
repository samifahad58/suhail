"""
T-106 — Risk Engine Unit Tests (5 tests)
=========================================
Pure Python tests for risks/risk_engine.py.
No database access required — no @pytest.mark.django_db needed.
"""

import pytest
from risks.risk_engine import calculate_risk, calculate_residual_score, band_for_score


class TestRiskEngine:

    def test_risk_score_calculation(self):
        """Score = likelihood × impact (server-side engine)."""
        result = calculate_risk(likelihood=3, impact=4)
        assert result['score'] == 12

    def test_risk_score_boundaries(self):
        """Max score = 5×5 = 25; min valid score = 1×1 = 1."""
        high = calculate_risk(5, 5)
        assert high['score'] == 25

        low = calculate_risk(1, 1)
        assert low['score'] == 1

    def test_risk_level_mapping(self):
        """band_for_score maps scores to the correct level labels."""
        # DEFAULT_BANDS: ≤3 Very Low, 4-9 Low, 10-15 Moderate, 16-20 High, 21-25 Catastrophic
        assert band_for_score(2)['level'] == 'Very Low'
        assert band_for_score(6)['level'] == 'Low'
        assert band_for_score(12)['level'] == 'Moderate'
        assert band_for_score(18)['level'] == 'High'
        assert band_for_score(25)['level'] == 'Catastrophic'

    def test_risk_score_with_zero_values(self):
        """Inputs ≤0 are clamped to 1; score = 1×1 = 1."""
        result = calculate_risk(likelihood=0, impact=0)
        assert result['score'] == 1

    def test_risk_inherent_vs_residual(self):
        """Residual score after 80% effective control is lower than inherent."""
        inherent = calculate_risk(5, 5)['score']          # 25
        residual = calculate_residual_score(inherent, 80)  # ceil(25 * 0.20) = 5
        assert residual['score'] < inherent
        assert residual['score'] >= 1
