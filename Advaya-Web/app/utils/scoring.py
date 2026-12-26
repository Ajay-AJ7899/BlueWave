from collections.abc import Sequence
import re


def clamp(value: float, minimum: float = 0.0, maximum: float = 100.0) -> float:
    """Clamp a numeric value to a bounded range."""
    return max(minimum, min(maximum, value))


def normalize_score(value: float) -> float:
    """Normalize any score to the 0-100 range and round to two decimals."""
    return round(clamp(value), 2)


def normalize_wind_speed(wind_speed: float) -> float:
    """Normalize wind speed into the scoring range."""
    return normalize_score(wind_speed)


def parse_time_required(time_required: str) -> float:
    """Extract the numeric hour value from a time string such as '4 hrs'."""
    match = re.search(r"(\d+(?:\.\d+)?)", time_required)
    if not match:
        raise ValueError(f"Unable to parse time requirement from '{time_required}'.")
    return float(match.group(1))


def _interpolate(value: float, start_x: float, end_x: float, start_y: float, end_y: float) -> float:
    """Linearly interpolate a value across a range."""
    if end_x == start_x:
        return start_y

    ratio = (value - start_x) / (end_x - start_x)
    return start_y + (ratio * (end_y - start_y))


def compute_time_efficiency(time_required: str) -> float:
    """Convert a scenario duration string into a normalized time efficiency score."""
    hours = parse_time_required(time_required)

    if hours <= 2:
        score = 100.0
    elif hours <= 4:
        score = _interpolate(hours, 2.0, 4.0, 100.0, 90.0)
    elif hours <= 8:
        score = _interpolate(hours, 4.0, 8.0, 89.0, 70.0)
    elif hours <= 16:
        score = _interpolate(hours, 8.0, 16.0, 69.0, 40.0)
    else:
        score = max(20.0, 40.0 - ((hours - 16.0) * 2.5))

    return normalize_score(score)


def compute_cost_efficiency(cost: str) -> float:
    """Map a cost label to a normalized cost efficiency score."""
    lookup = {
        "Low": 90.0,
        "Medium": 60.0,
        "High": 30.0,
    }
    return normalize_score(lookup.get(cost, 50.0))


def calculate_impact_score(
    *,
    risk_score: float,
    reduction_potential: float,
    time_hours: float,
    cost: str,
) -> float:
    """Calculate a normalized impact score using reduction potential, speed, and cost context."""
    reduction_score = clamp(risk_score * reduction_potential + (100.0 - risk_score) * 0.15)
    speed_score = compute_time_efficiency(f"{time_hours} hrs")
    efficiency_score = compute_cost_efficiency(cost)

    weighted_score = (reduction_score * 0.65) + (speed_score * 0.20) + (efficiency_score * 0.15)
    return normalize_score(weighted_score)


def calculate_final_score(
    *,
    impact_score: float,
    time_efficiency: float,
    cost_efficiency: float,
) -> float:
    """Combine impact, speed, and cost into a final decision score."""
    final_score = (impact_score * 0.5) + (time_efficiency * 0.3) + (cost_efficiency * 0.2)
    return normalize_score(final_score)


def rank_scenarios(scenarios: Sequence[dict]) -> list[dict]:
    """Sort scenarios by decision score and attach stable rankings."""
    ranked = sorted(
        scenarios,
        key=lambda scenario: (
            scenario["final_score"],
            scenario["impact_score"],
            -scenario["time_required_hours"],
        ),
        reverse=True,
    )

    for index, scenario in enumerate(ranked, start=1):
        scenario["ranking"] = index

    return ranked


def select_best_scenario(scenarios: Sequence[dict]) -> dict:
    """Select the top-ranked scenario using final score and tie-breakers."""
    return rank_scenarios(list(scenarios))[0]
