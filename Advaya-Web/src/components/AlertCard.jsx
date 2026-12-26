import { motion } from 'framer-motion';
import { Check, Clock3, MapPinned, OctagonAlert, X } from 'lucide-react';

const statusStyles = {
  pending: 'border-rose-200/80 bg-rose-50/85 text-rose-600',
  approved: 'border-emerald-200/80 bg-emerald-50/85 text-emerald-600',
  rejected: 'border-amber-200/80 bg-amber-50/85 text-amber-600',
};

const riskAccent = (riskScore) => {
  if (riskScore >= 85) {
    return 'text-rose-500';
  }
  if (riskScore >= 70) {
    return 'text-amber-500';
  }
  return 'text-emerald-500';
};

function AlertCard({
  alert,
  index,
  isSelected,
  actionLoading,
  onSelect,
  onApprove,
  onReject,
}) {
  const [latitude, longitude] = alert.location;

  return (
    <motion.article
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      className={`rounded-[1.35rem] border p-3.5 transition duration-300 ${
        isSelected
          ? 'border-sky-200/90 bg-white/64 shadow-[0_18px_36px_rgba(116,150,207,0.12)]'
          : 'border-white/60 bg-white/42 hover:border-sky-200 hover:bg-white/56'
      }`}
      onClick={() => onSelect(alert)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center gap-2">
            <OctagonAlert size={15} className={riskAccent(alert.risk_score)} />
            <p className="truncate text-sm font-medium text-slate-950">
              ({latitude.toFixed(2)}, {longitude.toFixed(2)})
            </p>
          </div>
          <p className="text-[13px] leading-5 text-slate-600">{alert.message}</p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] ${statusStyles[alert.status]}`}
        >
          {alert.status}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 text-sm">
        <div className="rounded-2xl border border-white/60 bg-white/48 p-3">
          <MapPinned size={14} className="mb-2 text-sky-600" />
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Risk</p>
          <p className={`mt-1 font-medium ${riskAccent(alert.risk_score)}`}>{alert.risk_score}</p>
        </div>
        <div className="rounded-2xl border border-white/60 bg-white/48 p-3">
          <Clock3 size={14} className="mb-2 text-slate-500" />
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">Time</p>
          <p className="mt-1 font-medium text-slate-950">
            {new Date(alert.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </div>

      {alert.status === 'pending' ? (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onApprove(alert.id);
            }}
            disabled={actionLoading}
            className="flex-1 rounded-xl border border-emerald-200/80 bg-emerald-50/85 px-3 py-2 text-sm font-medium text-emerald-600 transition hover:border-emerald-300 hover:bg-emerald-100/90 disabled:opacity-60"
          >
            <Check size={14} className="mr-2 inline-block" />
            Approve
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onReject(alert.id);
            }}
            disabled={actionLoading}
            className="flex-1 rounded-xl border border-rose-200/80 bg-rose-50/85 px-3 py-2 text-sm font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-100/90 disabled:opacity-60"
          >
            <X size={14} className="mr-2 inline-block" />
            Reject
          </button>
        </div>
      ) : null}
    </motion.article>
  );
}

export default AlertCard;
