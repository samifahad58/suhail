"""
Risk engine utilities for server-side scoring and thresholds.
Shared authoritative implementation for inherent/residual risk calculations.
"""
from typing import Dict, List


RISK_LEVELS = {
    'VERY_LOW': 'Very Low',
    'LOW': 'Low',
    'MODERATE': 'Moderate',
    'HIGH': 'High',
    'CATASTROPHIC': 'Catastrophic',
}

# Bands define inclusive upper bounds for score → band mapping
DEFAULT_BANDS = [
    { 'max': 3,  'level': RISK_LEVELS['VERY_LOW'], 'color': 'green',      'severity': 'Very Low',    'action': 'Accept' },
    { 'max': 9,  'level': RISK_LEVELS['LOW'],      'color': 'lightgreen', 'severity': 'Low',         'action': 'Monitor' },
    { 'max': 15, 'level': RISK_LEVELS['MODERATE'], 'color': 'orange',     'severity': 'Moderate',    'action': 'Respond' },
    { 'max': 20, 'level': RISK_LEVELS['HIGH'],     'color': 'red',        'severity': 'High',        'action': 'Response Required' },
    { 'max': 25, 'level': RISK_LEVELS['CATASTROPHIC'],'color':'darkred',   'severity': 'Catastrophic','action': 'Immediate Action' },
]


def _find_band(score: int, bands: List[Dict] = None) -> Dict:
    bands = bands or DEFAULT_BANDS
    for b in bands:
        if score <= b['max']:
            return b
    return bands[-1]


def band_for_score(score: int, bands: List[Dict] = None) -> Dict:
    """Public helper: return the band dict for an arbitrary score value."""
    try:
        s = int(score)
    except Exception:
        s = 0
    return _find_band(s, bands)


def calculate_risk(likelihood: int, impact: int, bands: List[Dict] = None) -> Dict:
    """Compute risk score and band from likelihood (1-5) and impact (1-5).

    Returns dict: { score, level, color, severity, action }
    """
    try:
        L = max(1, min(5, int(likelihood)))
    except Exception:
        L = 1
    try:
        I = max(1, min(5, int(impact)))
    except Exception:
        I = 1

    score = L * I
    band = _find_band(score, bands)
    return {
        'score': score,
        'level': band['level'],
        'color': band.get('color'),
        'severity': band.get('severity'),
        'action': band.get('action'),
    }


def calculate_residual_score(inherent_score: int, control_effectiveness: float, bands: List[Dict] = None) -> Dict:
    """Calculate residual score from an inherent score and control effectiveness.

    control_effectiveness: 0-100 (percentage) OR 0-5 (scale). If value <=5 it's interpreted as 0-5 and converted to percent.
    """
    try:
        eff = float(control_effectiveness)
    except Exception:
        eff = 0.0

    if eff <= 5:
        # treat as 0-5 scale
        eff = (eff / 5.0) * 100.0

    # residual cannot be less than 1
    residual = max(1, int(__import__('math').ceil(int(inherent_score) * (1 - eff / 100.0))))
    band = _find_band(residual, bands)
    return {
        'score': residual,
        'level': band['level'],
        'color': band.get('color'),
        'severity': band.get('severity'),
        'action': band.get('action'),
    }
