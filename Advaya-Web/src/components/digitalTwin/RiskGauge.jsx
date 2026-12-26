import { getRiskLevel, riskRangeStyles } from '../../pages/digitalTwinUtils';

function RiskGauge({ riskScore }) {
  const normalizedRisk = Math.max(0, Math.min(100, riskScore));

  return (
    <div className="rounded-[1.6rem] border border-white/60 bg-white/52 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="panel-title">Risk Visualization</p>
          <h4 className="mt-2 text-lg font-semibold text-slate-950">Operational exposure</h4>
        </div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white ${
            riskRangeStyles[getRiskLevel(riskScore)]
          }`}
        >
          {getRiskLevel(riskScore)}
        </div>
      </div>
      <div className="relative h-5 overflow-visible rounded-full border border-white/70 bg-slate-200/85 shadow-[inset_0_2px_6px_rgba(255,255,255,0.8),inset_0_-6px_10px_rgba(148,163,184,0.22),0_10px_20px_rgba(127,155,197,0.12)]">
        <div className="absolute inset-[1px] rounded-full bg-[linear-gradient(90deg,#18c58a_0%,#1fbf8a_30%,#f5c338_56%,#f56a2d_76%,#f33c5e_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]" />
        <div className="absolute inset-x-4 top-[2px] h-[5px] rounded-full bg-white/45 blur-[1px]" />
        <div
          className="absolute top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-full border-[5px] border-white bg-slate-950 shadow-[0_10px_24px_rgba(15,23,42,0.24),0_0_0_6px_rgba(255,255,255,0.2)]"
          style={{ left: `calc(${normalizedRisk}% - 14px)` }}
        />
        <div
          className="absolute top-[calc(100%+4px)] z-10 h-0 w-0 border-l-[9px] border-r-[9px] border-t-[14px] border-l-transparent border-r-transparent border-t-slate-950 drop-shadow-[0_8px_12px_rgba(15,23,42,0.22)]"
          style={{ left: `calc(${normalizedRisk}% - 9px)` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-slate-500">
        <span>Green</span>
        <span>Yellow</span>
        <span>Red</span>
      </div>
    </div>
  );
}

export default RiskGauge;
