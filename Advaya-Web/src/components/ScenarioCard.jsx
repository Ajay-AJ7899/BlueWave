import { motion } from 'framer-motion';
import { BadgeDollarSign, Clock3, Sparkles, Target, Trophy, Zap } from 'lucide-react';

const costStyles = {
  Low: 'text-emerald-500',
  Medium: 'text-sky-600',
  High: 'text-amber-500',
};

function ScenarioCard({
  title,
  time_required,
  cost,
  impact_score,
  final_score,
  ranking,
  isBest,
  index,
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      whileHover={{ y: -6, scale: 1.01 }}
      className={`group relative min-w-0 overflow-hidden rounded-[1.75rem] border p-4 transition duration-300 ${
        isBest
          ? 'border-emerald-200/90 bg-[linear-gradient(180deg,rgba(255,255,255,0.76),rgba(228,248,240,0.72))] shadow-[0_18px_42px_rgba(137,191,164,0.18)]'
          : 'border-white/60 bg-white/42 hover:border-sky-200 hover:bg-white/56'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-panel-sheen opacity-60 transition duration-300 group-hover:opacity-100" />

      <div className="relative">
        <div className="mb-4 flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full border border-white/70 bg-white/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                Rank {ranking}
              </span>
              {isBest ? (
                <Trophy size={14} className="text-emerald-500" />
              ) : (
                <Sparkles size={14} className="text-sky-500" />
              )}
            </div>
            <p className="break-words text-base font-semibold text-slate-950">{title}</p>
            <p className="mt-1 text-sm text-slate-500">AI-evaluated operational response</p>
          </div>
          {isBest ? (
            <span className="max-w-full self-start rounded-full border border-emerald-200/90 bg-white/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-600 [overflow-wrap:anywhere]">
              Recommended
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/60 bg-white/52 p-3">
            <Clock3 size={15} className="mb-2 text-sky-600" />
            <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Time</p>
            <p className="mt-1 break-words font-medium text-slate-950">{time_required}</p>
          </div>

          <div className="rounded-2xl border border-white/60 bg-white/52 p-3">
            <BadgeDollarSign size={15} className={`mb-2 ${costStyles[cost]}`} />
            <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Cost</p>
            <p className={`mt-1 break-words font-medium ${costStyles[cost]}`}>{cost}</p>
          </div>

          <div className="rounded-2xl border border-white/60 bg-white/52 p-3">
            <Target size={15} className="mb-2 text-emerald-500" />
            <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Impact</p>
            <p className="mt-1 font-medium text-slate-950">{impact_score}</p>
          </div>

          <div className="rounded-2xl border border-white/60 bg-white/52 p-3">
            <Zap size={15} className={`mb-2 ${isBest ? 'text-emerald-500' : 'text-sky-600'}`} />
            <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Final</p>
            <p className={`mt-1 font-medium ${isBest ? 'text-emerald-600' : 'text-slate-950'}`}>
              {final_score}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.25em] text-slate-500">
            <span>Decision Score</span>
            <span>{final_score}/100</span>
          </div>
          <div className="h-2 rounded-full bg-white/6">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${final_score}%` }}
              transition={{ duration: 0.65, delay: 0.16 + index * 0.08 }}
              className={`h-full rounded-full ${
                isBest
                  ? 'bg-gradient-to-r from-mint via-cyan to-electric'
                  : 'bg-gradient-to-r from-cyan via-electric to-mint/80'
              }`}
            />
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default ScenarioCard;
