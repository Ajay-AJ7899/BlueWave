import logging
import random

from app.models.simulation import ScenarioResult, SimulationRequest, SimulationResponse
from app.utils.scoring import (
    calculate_final_score,
    calculate_impact_score,
    clamp,
    compute_cost_efficiency,
    compute_time_efficiency,
    normalize_wind_speed,
    rank_scenarios,
)


logger = logging.getLogger(__name__)


class SimulationEngine:
    def run_simulation(self, input_data: SimulationRequest) -> SimulationResponse:
        logger.info(
            "Running pollution simulation for coordinates (%s, %s)",
            input_data.latitude,
            input_data.longitude,
        )

        rng = self._build_rng(input_data)
        risk_score = self._calculate_risk_score(input_data, rng)
        scenario_payloads = self._generate_scenarios(input_data, risk_score, rng)
        ranked_scenarios = rank_scenarios(scenario_payloads)
        best_scenario = ranked_scenarios[0]
        best_action = best_scenario["title"]
        explanation = self.generate_explanation(best_scenario, input_data)

        scenarios = [
            ScenarioResult(
                title=scenario["title"],
                time_required=scenario["time_required"],
                cost=scenario["cost"],
                impact_score=scenario["impact_score"],
                time_efficiency=scenario["time_efficiency"],
                cost_efficiency=scenario["cost_efficiency"],
                final_score=scenario["final_score"],
                ranking=scenario["ranking"],
            )
            for scenario in ranked_scenarios
        ]

        logger.info(
            "Simulation completed with risk_score=%s best_action=%s final_score=%s ranking=%s",
            risk_score,
            best_action,
            best_scenario["final_score"],
            [
                {
                    "title": scenario["title"],
                    "ranking": scenario["ranking"],
                    "impact_score": scenario["impact_score"],
                    "time_efficiency": scenario["time_efficiency"],
                    "cost_efficiency": scenario["cost_efficiency"],
                    "final_score": scenario["final_score"],
                }
                for scenario in ranked_scenarios
            ],
        )
        return SimulationResponse(
            risk_score=risk_score,
            scenarios=scenarios,
            best_action=best_action,
            explanation=explanation,
        )

    def _build_rng(self, input_data: SimulationRequest) -> random.Random:
        signature = (
            f"{input_data.latitude:.4f}|{input_data.longitude:.4f}|{input_data.ship_density:.2f}|"
            f"{input_data.current_direction}|{input_data.wind_speed:.2f}|{input_data.biodiversity_risk:.2f}"
        )
        seed = sum((index + 1) * ord(char) for index, char in enumerate(signature))
        return random.Random(seed)

    def _calculate_risk_score(self, input_data: SimulationRequest, rng: random.Random) -> float:
        normalized_wind = normalize_wind_speed(input_data.wind_speed)

        risk_score = (
            10.0
            + (input_data.ship_density * 0.3)
            + (input_data.biodiversity_risk * 0.4)
            + (normalized_wind * 0.1)
        )

        if input_data.ship_density > 70:
            risk_score += 15.0

        if input_data.wind_speed > 40:
            risk_score += 10.0

        if input_data.current_direction == "towards_protected_area":
            risk_score += 25.0

        risk_score += rng.uniform(-5.0, 5.0)
        return round(clamp(risk_score), 2)

    def _generate_scenarios(
        self,
        input_data: SimulationRequest,
        risk_score: float,
        rng: random.Random,
    ) -> list[dict]:
        barrier_hours = rng.randint(4, 8)
        cleanup_hours = rng.randint(8, 16)
        redirection_hours = rng.randint(2, 5)

        barrier_reduction = 0.82 if risk_score > 60 else 0.66
        cleanup_reduction = 0.58 if risk_score > 50 else 0.48
        redirection_reduction = 0.92 if input_data.ship_density > 60 else 0.63

        scenarios = [
            self._build_scenario(
                title="Barrier Deployment",
                time_required_hours=barrier_hours,
                cost="Medium",
                risk_score=risk_score,
                reduction_potential=barrier_reduction,
            ),
            self._build_scenario(
                title="Manual Cleanup",
                time_required_hours=cleanup_hours,
                cost="Low",
                risk_score=risk_score,
                reduction_potential=cleanup_reduction,
            ),
            self._build_scenario(
                title="Ship Redirection",
                time_required_hours=redirection_hours,
                cost="High",
                risk_score=risk_score,
                reduction_potential=redirection_reduction,
            ),
        ]

        return scenarios

    def _build_scenario(
        self,
        *,
        title: str,
        time_required_hours: int,
        cost: str,
        risk_score: float,
        reduction_potential: float,
    ) -> dict:
        time_required = f"{time_required_hours} hrs"
        impact_score = calculate_impact_score(
            risk_score=risk_score,
            reduction_potential=reduction_potential,
            time_hours=time_required_hours,
            cost=cost,
        )
        time_efficiency = compute_time_efficiency(time_required)
        cost_efficiency = compute_cost_efficiency(cost)
        final_score = calculate_final_score(
            impact_score=impact_score,
            time_efficiency=time_efficiency,
            cost_efficiency=cost_efficiency,
        )

        return {
            "title": title,
            "time_required_hours": time_required_hours,
            "time_required": time_required,
            "cost": cost,
            "impact_score": impact_score,
            "time_efficiency": time_efficiency,
            "cost_efficiency": cost_efficiency,
            "final_score": final_score,
        }

    def generate_explanation(self, best_scenario: dict, input_data: SimulationRequest) -> str:
        context_reasons: list[str] = []
        performance_reasons: list[str] = []

        if best_scenario["impact_score"] > 80:
            performance_reasons.append("significantly reduces environmental damage")
        elif best_scenario["impact_score"] > 65:
            performance_reasons.append("delivers strong environmental protection")

        if best_scenario["time_efficiency"] > 80:
            performance_reasons.append("offers a rapid response time")
        elif best_scenario["time_efficiency"] > 65:
            performance_reasons.append("responds fast enough to limit spread")

        if best_scenario["cost_efficiency"] > 80:
            performance_reasons.append("remains a cost-effective solution")
        elif best_scenario["cost_efficiency"] > 55:
            performance_reasons.append("balances cost with operational effectiveness")

        if input_data.biodiversity_risk > 70:
            context_reasons.append("protects sensitive marine ecosystems")
        elif input_data.biodiversity_risk > 50:
            context_reasons.append("reduces pressure on vulnerable marine habitats")

        if input_data.ship_density > 70:
            context_reasons.append("prevents spread due to heavy ship activity")
        elif input_data.ship_density > 50:
            context_reasons.append("helps stabilize a busy shipping corridor")

        if input_data.current_direction == "towards_protected_area":
            context_reasons.append("counteracts currents moving pollution toward protected waters")

        if not performance_reasons:
            performance_reasons.append("provides the strongest overall balance of impact, speed, and cost")

        if not context_reasons:
            context_reasons.append("matches the current marine risk conditions")

        performance_text = self._join_reasons(performance_reasons)
        context_text = self._join_reasons(context_reasons)

        return (
            f"{best_scenario['title']} is the best action because it {performance_text}, while also "
            f"{context_text} around the waste location."
        )

    def _join_reasons(self, reasons: list[str]) -> str:
        unique_reasons = list(dict.fromkeys(reasons))
        if len(unique_reasons) == 1:
            return unique_reasons[0]
        if len(unique_reasons) == 2:
            return f"{unique_reasons[0]} and {unique_reasons[1]}"
        return f"{', '.join(unique_reasons[:-1])}, and {unique_reasons[-1]}"


def get_simulation_engine() -> SimulationEngine:
    return SimulationEngine()
