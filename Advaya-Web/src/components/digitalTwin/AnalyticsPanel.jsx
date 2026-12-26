import { Radar } from 'lucide-react';
import { getRiskLevel, riskRangeStyles } from '../../pages/digitalTwinUtils';
import RiskGauge from './RiskGauge';

function getMetricTone(value) {
  if (value >= 70) {
    return {
      text: 'text-rose-500',
    };
  }
  if (value >= 40) {
    return {
      text: 'text-amber-500',
    };
  }
  return {
    text: 'text-emerald-500',
  };
}

function InsightCard({ title, children }) {
  return (
    <div className="rounded-[1.6rem] border border-white/60 bg-white/52 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
      <p className="panel-title">{title}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function StatTile({ label, value, toneClass = 'text-slate-950', hint }) {
  return (
    <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
      <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <p className={`mt-2 text-xl font-semibold ${toneClass}`}>{value}</p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

function AnalyticsPanel({
  vessel,
  metrics,
}) {
  if (!vessel) {
    return (
      <div className="glass-card ambient-ring flex h-full min-h-[760px] flex-col overflow-hidden rounded-[2rem] p-5">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="panel-title">Analytics + Ship Intelligence</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
              Selected Vessel
            </h3>
          </div>
          <div className="metric-pill">
            <Radar size={13} className="mr-2 inline-block" />
            Live sync
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center rounded-[1.8rem] border border-white/60 bg-white/52 p-8 text-center shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
          <div>
            <p className="text-lg font-semibold text-slate-950">No vessels found in this area</p>
            <p className="mt-3 max-w-sm text-sm leading-7 text-slate-500">
              Adjust the location, radius, or filters to inspect a nearby vessel cluster.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Total Ships</p>
                <p className="mt-2 text-xl font-semibold text-slate-950">{totalShips}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                  Active Alerts
                </p>
                <p className="mt-2 text-xl font-semibold text-amber-500">{activeAlerts}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">High Risk</p>
                <p className="mt-2 text-xl font-semibold text-rose-500">{highRiskShips}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Avg Speed</p>
                <p className="mt-2 text-xl font-semibold text-slate-950">{averageSpeed} kn</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card ambient-ring flex h-full min-h-[760px] flex-col overflow-hidden rounded-[2rem] p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="panel-title">Analytics + Ship Intelligence</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
            Selected Vessel
          </h3>
        </div>
        <div className="metric-pill">
          <Radar size={13} className="mr-2 inline-block" />
          Live sync
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
        <div className="rounded-[1.8rem] border border-white/60 bg-white/52 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                {vessel.name}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                MMSI {vessel.mmsi} | {vessel.id}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white ${
                riskRangeStyles[getRiskLevel(vessel.riskScore)]
              }`}
            >
              {vessel.riskScore} risk
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
              <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">Speed</p>
              <p className="mt-2 text-xl font-semibold text-slate-950">{vessel.speed} kn</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
              <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">Heading</p>
              <p className="mt-2 text-xl font-semibold text-slate-950">{vessel.heading} deg</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
              <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">Type</p>
              <p className="mt-2 text-xl font-semibold text-slate-950">{vessel.type}</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/60 bg-white/60 p-4">
              <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">
                Last Updated
              </p>
              <p className="mt-2 text-xl font-semibold text-slate-950">{vessel.updatedAt}</p>
            </div>
          </div>
        </div>

        <RiskGauge riskScore={vessel.riskScore} />

        {metrics ? (
          <div className="grid gap-4">
            <InsightCard title="Ship Info">
              <div className="grid grid-cols-2 gap-3">
                <StatTile label="Speed" value={metrics.shipInfo.speed} />
                <StatTile label="Heading" value={metrics.shipInfo.heading} />
                <StatTile label="Type" value={metrics.shipInfo.type} />
                <StatTile label="Last Updated" value={metrics.shipInfo.updatedAt} />
              </div>
            </InsightCard>

            <InsightCard title="Risk">
              <div className="grid grid-cols-2 gap-3">
                <StatTile
                  label="Pollution Risk"
                  value={`${metrics.risk.pollutionRisk}%`}
                  toneClass={getMetricTone(metrics.risk.pollutionRisk).text}
                  hint="Exposure to nearby hotspot pressure"
                />
                <StatTile
                  label="Emission Risk"
                  value={`${metrics.risk.emissionRisk}%`}
                  toneClass={getMetricTone(metrics.risk.emissionRisk).text}
                  hint="Estimated operational emissions load"
                />
              </div>
            </InsightCard>

            <InsightCard title="Environment">
              <div className="grid grid-cols-2 gap-3">
                <StatTile
                  label="Wind Impact"
                  value={`${metrics.environment.windImpact}%`}
                  toneClass={getMetricTone(metrics.environment.windImpact).text}
                  hint={`Source: ${metrics.environment.windSource}`}
                />
                <StatTile
                  label="Current Impact"
                  value={`${metrics.environment.currentImpact}%`}
                  toneClass={getMetricTone(metrics.environment.currentImpact).text}
                  hint={`Source: ${metrics.environment.currentSource}`}
                />
              </div>
            </InsightCard>

            <InsightCard title="Performance">
              <div className="grid grid-cols-2 gap-3">
                <StatTile
                  label="Route Efficiency"
                  value={`${metrics.performance.routeEfficiency}%`}
                  toneClass={getMetricTone(100 - metrics.performance.routeEfficiency).text}
                  hint="Projected path confidence under current conditions"
                />
                <StatTile
                  label="Deviation %"
                  value={`${metrics.performance.deviationPct}%`}
                  toneClass={getMetricTone(metrics.performance.deviationPct).text}
                  hint="Change between original and safest route"
                />
              </div>
            </InsightCard>
          </div>
        ) : null}

      </div>
    </div>
  );
}

export default AnalyticsPanel;
