import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BrainCircuit,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Waves,
} from 'lucide-react';
import { simulateScenario } from '../services/api';
import { useDashboardStore } from '../store/useDashboardStore';
import ScenarioCard from './ScenarioCard';

const simulationPayload = {
  waste_location: [12.97, 77.59],
  ship_density: 75,
  current_direction: 'east',
  wind_speed: 30,
  biodiversity_risk: 80,
};

function SimulationPanel() {
  const scenarios = useDashboardStore((state) => state.scenarios);
  const bestAction = useDashboardStore((state) => state.bestAction);
  const loading = useDashboardStore((state) => state.loading);
  const riskScore = useDashboardStore((state) => state.riskScore);
  const explanation = useDashboardStore((state) => state.explanation);
  const errorMessage = useDashboardStore((state) => state.errorMessage);
  const alertTriggered = useDashboardStore((state) => state.alertTriggered);
  const lastAlertId = useDashboardStore((state) => state.lastAlertId);
  const setLoading = useDashboardStore((state) => state.setLoading);
  const setResults = useDashboardStore((state) => state.setResults);
  const setErrorMessage = useDashboardStore((state) => state.setErrorMessage);
  const fetchAlerts = useDashboardStore((state) => state.fetchAlerts);

  const ready = scenarios.length > 0 && !loading;

  const handleSimulate = async () => {
    setLoading(true);

    try {
      const response = await simulateScenario(simulationPayload);
      setResults(response);
      await fetchAlerts();
    } catch (error) {
      setErrorMessage(error.message || 'Simulation failed. Try again.');
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
      className="glass-card ambient-ring flex h-full min-h-[760px] flex-col overflow-hidden rounded-[2rem] p-5 xl:min-h-[920px]"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="panel-title">Action Engine</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-slate-950">
            Simulation Panel
          </h2>
        </div>
        <div className="rounded-full border border-white/60 bg-white/58 px-3 py-1 text-xs text-slate-600">
          Scenario AI
        </div>
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={handleSimulate}
        disabled={loading}
        className="group relative overflow-hidden rounded-[1.45rem] border border-sky-200/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.86),rgba(219,236,255,0.76))] px-4 py-4 text-left transition duration-300 hover:border-sky-300 hover:shadow-[0_18px_40px_rgba(116,150,207,0.16)] disabled:cursor-wait disabled:opacity-85"
      >
        <div className="absolute inset-0 bg-panel-sheen opacity-70 transition duration-300 group-hover:opacity-100" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-950">Simulate Actions</p>
            <p className="mt-1 text-sm text-slate-600">
              Generate coordinated cleanup and routing responses
            </p>
          </div>
          {loading ? (
            <LoaderCircle size={22} className="animate-spin text-sky-600" />
          ) : (
            <Sparkles size={22} className="text-sky-600 transition group-hover:scale-110" />
          )}
        </div>
      </motion.button>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {!ready && !loading && !errorMessage ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card flex min-h-[280px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-white/60 px-6 text-center"
            >
              <div className="rounded-full border border-sky-200/80 bg-white/65 p-4">
                <Waves size={28} className="text-sky-600" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-950">No simulation active</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                Trigger a scenario sweep to compare real backend recommendations, action timing,
                and environmental impact.
              </p>
            </motion.div>
          ) : null}

          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-[1.75rem] px-6 text-center"
            >
              <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-cyan/5 via-white/[0.04] to-mint/5" />
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-sky-300/30 blur-2xl" />
                <LoaderCircle size={36} className="relative animate-spin text-sky-600" />
              </div>
              <h3 className="relative mt-5 text-lg font-semibold text-slate-950">
                Running AI Simulation...
              </h3>
              <p className="relative mt-2 max-w-xs text-sm leading-6 text-slate-500">
                Fusing vessel pressure, biodiversity exposure, and weather conditions into a live
                response recommendation.
              </p>
            </motion.div>
          ) : null}

          {errorMessage && !loading ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card flex min-h-[280px] flex-col items-center justify-center rounded-[1.75rem] border border-rose-200/80 px-6 text-center"
            >
              <div className="rounded-full border border-rose-200/80 bg-rose-50/85 p-4">
                <AlertTriangle size={28} className="text-rose-500" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-950">Simulation failed</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">{errorMessage}</p>
            </motion.div>
          ) : null}

          {ready ? (
            <motion.div
              key="ready"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3">
                <div className="rounded-[1.5rem] border border-white/60 bg-white/48 p-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-500">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    Risk Score
                  </div>
                  <div className="flex flex-col items-start gap-3">
                    <p className="text-3xl font-semibold text-slate-950">{riskScore}</p>
                    <span className="max-w-full rounded-full border border-sky-200/80 bg-white/65 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-sky-700 [overflow-wrap:anywhere]">
                      {bestAction}
                    </span>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-white/60 bg-white/48 p-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-500">
                    <BrainCircuit size={14} className="text-sky-600" />
                    AI Reasoning
                  </div>
                  <p className="text-sm leading-6 text-slate-600">{explanation}</p>
                </div>
              </div>

              {alertTriggered ? (
                <div className="rounded-[1.5rem] border border-rose-200/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.82),rgba(255,237,241,0.72))] p-4 shadow-[0_18px_40px_rgba(238,169,182,0.14)]">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.38)] animate-pulse" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-rose-500">
                        Alert Triggered
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        Emergency approval is required for alert ID {lastAlertId}.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
                {scenarios.map((scenario, index) => (
                  <ScenarioCard
                    key={scenario.id}
                    index={index}
                    title={scenario.title}
                    time_required={scenario.time_required}
                    cost={scenario.cost}
                    impact_score={scenario.impact_score}
                    final_score={scenario.final_score}
                    ranking={scenario.ranking}
                    isBest={scenario.title === bestAction}
                  />
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

export default SimulationPanel;
