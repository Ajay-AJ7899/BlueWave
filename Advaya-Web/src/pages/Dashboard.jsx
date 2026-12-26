import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, ArrowLeft, Cpu, Orbit, Waves } from 'lucide-react';
import AlertsPanel from '../components/AlertsPanel';
import MapView from '../components/MapView';
import SimulationPanel from '../components/SimulationPanel';
import SplineBackdrop from '../components/SplineBackdrop';
import TopLevelTabs from '../components/TopLevelTabs';
import { useDashboardStore } from '../store/useDashboardStore';

function Dashboard({ onBackHome, onOpenDashboard, onOpenDigitalTwin }) {
  const nudgeShips = useDashboardStore((state) => state.nudgeShips);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      nudgeShips();
    }, 4200);

    return () => window.clearInterval(intervalId);
  }, [nudgeShips]);

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      <SplineBackdrop />

      <div className="relative z-20 min-h-screen px-4 py-4 sm:px-6 lg:px-8">
        <header className="sticky top-0 z-40 mb-6 pt-0">
          <nav className="mx-auto flex max-w-7xl flex-col gap-4 rounded-[2rem] border border-white/55 bg-white/44 px-5 py-4 shadow-[0_18px_60px_rgba(128,153,197,0.12)] backdrop-blur-2xl lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-full border border-white/70 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_8px_24px_rgba(88,132,209,0.14)]">
                <Waves size={18} className="text-sky-600" />
              </div>
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.42em] text-slate-500">
                  BioTwin X
                </p>
                <h1 className="text-lg font-semibold tracking-[-0.03em] text-slate-950">
                  Ocean Intelligence Dashboard
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <TopLevelTabs
                items={[
                  { label: 'Dashboard', active: true, onClick: onOpenDashboard },
                  { label: 'Digital Twin', active: false, onClick: onOpenDigitalTwin },
                ]}
              />
              <div className="metric-pill">
                <Activity size={13} className="mr-2 inline-block" />
                Satellite uplink stable
              </div>
              <div className="metric-pill">
                <Cpu size={13} className="mr-2 inline-block" />
                AI model online
              </div>
              <div className="metric-pill">
                <Orbit size={13} className="mr-2 inline-block" />
                8.2 ms sync delay
              </div>
              <button type="button" onClick={onBackHome} className="secondary-button px-5 py-2.5">
                <ArrowLeft size={15} />
                Back to overview
              </button>
            </div>
          </nav>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mx-auto mb-6 max-w-7xl"
        >
          <div className="max-w-3xl">
            <p className="panel-title">Premium marine operations surface</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-slate-950 md:text-5xl">
              Operational intelligence with the same calm premium language as the new brand
              experience.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600 md:text-lg">
              Live vessel telemetry, pollution hotspots, approval workflows, and AI-driven
              recommendations are now presented in the same soft glass system as the landing page.
            </p>
          </div>
        </motion.div>

        <div className="mx-auto grid max-w-7xl w-full grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_430px] xl:items-stretch">
          <div className="min-h-[620px] w-full min-w-0 xl:h-[760px] xl:min-h-0">
            <MapView />
          </div>

          <div className="min-h-[620px] min-w-0 overflow-hidden xl:h-[760px] xl:min-h-0">
            <AlertsPanel />
          </div>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}
          className="mx-auto mt-6 max-w-7xl"
        >
          <div className="mb-4 max-w-2xl">
            <p className="panel-title">Page Two</p>
            <h3 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950">
              Simulation Panel
            </h3>
            <p className="mt-3 text-base leading-8 text-slate-600">
              Scroll down for a dedicated decision workspace with more vertical room for risk
              analysis, AI reasoning, and scenario comparison.
            </p>
          </div>

          <div className="min-h-[760px] xl:min-h-[920px]">
            <SimulationPanel />
          </div>
        </motion.section>
      </div>
    </div>
  );
}

export default Dashboard;
