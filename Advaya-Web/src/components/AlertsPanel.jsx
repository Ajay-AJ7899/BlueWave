import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, BellRing, Radar, ShieldAlert } from 'lucide-react';
import { useDashboardStore } from '../store/useDashboardStore';
import AlertCard from './AlertCard';

function AlertsPanel() {
  const alerts = useDashboardStore((state) => state.alerts);
  const selectedAlert = useDashboardStore((state) => state.selectedAlert);
  const alertsLoading = useDashboardStore((state) => state.alertsLoading);
  const alertActionLoadingId = useDashboardStore((state) => state.alertActionLoadingId);
  const toastMessage = useDashboardStore((state) => state.toastMessage);
  const fetchAlerts = useDashboardStore((state) => state.fetchAlerts);
  const approveAlert = useDashboardStore((state) => state.approveAlert);
  const rejectAlert = useDashboardStore((state) => state.rejectAlert);
  const setSelectedAlert = useDashboardStore((state) => state.setSelectedAlert);
  const setToastMessage = useDashboardStore((state) => state.setToastMessage);

  const pendingAlerts = alerts.filter((alert) => alert.status === 'pending');
  const approvedAlerts = alerts.filter((alert) => alert.status === 'approved');
  const rejectedAlerts = alerts.filter((alert) => alert.status === 'rejected');

  useEffect(() => {
    fetchAlerts();
    const intervalId = window.setInterval(fetchAlerts, 5000);

    return () => window.clearInterval(intervalId);
  }, [fetchAlerts]);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setToastMessage(''), 2800);
    return () => window.clearTimeout(timeoutId);
  }, [setToastMessage, toastMessage]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="glass-card ambient-ring flex h-full min-h-[620px] flex-col overflow-hidden rounded-[2rem] p-4 xl:min-h-0"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="panel-title">Emergency Queue</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-slate-950">
            Active Alerts
          </h2>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-sky-200/70 bg-white/58 px-3 py-1 text-xs text-sky-700 shadow-[0_8px_22px_rgba(116,150,207,0.08)]">
          <BellRing size={14} className="text-sky-600" />
          <span>{alerts.length} tracked</span>
        </div>
      </div>

      <AnimatePresence>
        {pendingAlerts.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-3 rounded-[1.45rem] border border-rose-200/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.82),rgba(255,237,241,0.72))] px-4 py-3 shadow-[0_18px_40px_rgba(238,169,182,0.16)]"
          >
            <div className="flex items-start gap-3">
              <div className="mt-1 h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.38)] animate-pulse" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-rose-500">
                  High Pollution Risk
                </p>
                <p className="mt-1.5 text-sm leading-5 text-slate-600">
                  Immediate approval is required for {pendingAlerts.length} pending high-risk
                  alert{pendingAlerts.length > 1 ? 's' : ''}.
                </p>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="mb-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
        <div className="rounded-2xl border border-white/60 bg-white/44 px-3 py-2 shadow-[0_10px_22px_rgba(127,155,197,0.06)]">
          <div className="mb-1.5 flex items-center gap-2">
            <ShieldAlert size={14} className="text-rose-500" />
            <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">Pending</p>
          </div>
          <p className="text-base font-semibold text-slate-950">{pendingAlerts.length}</p>
        </div>
        <div className="rounded-2xl border border-white/60 bg-white/44 px-3 py-2 shadow-[0_10px_22px_rgba(127,155,197,0.06)]">
          <div className="mb-1.5 flex items-center gap-2">
            <Radar size={14} className="text-emerald-500" />
            <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">Approved</p>
          </div>
          <p className="text-base font-semibold text-slate-950">{approvedAlerts.length}</p>
        </div>
        <div className="rounded-2xl border border-white/60 bg-white/44 px-3 py-2 shadow-[0_10px_22px_rgba(127,155,197,0.06)]">
          <div className="mb-1.5 flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber-500" />
            <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">Rejected</p>
          </div>
          <p className="text-base font-semibold text-slate-950">{rejectedAlerts.length}</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
        {alertsLoading && alerts.length === 0 ? (
          <div className="glass-card flex min-h-[280px] items-center justify-center rounded-[1.5rem] px-6 text-center">
            <p className="text-sm text-slate-500">Loading emergency queue...</p>
          </div>
        ) : null}

        {!alertsLoading && alerts.length === 0 ? (
          <div className="glass-card flex min-h-[280px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-white/10 px-6 text-center">
            <BellRing size={24} className="text-sky-600" />
            <h3 className="mt-4 text-lg font-semibold text-slate-950">No active alerts</h3>
            <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
              Run a simulation with elevated risk conditions to generate an emergency alert.
            </p>
          </div>
        ) : null}

        {alerts.map((alert, index) => (
          <AlertCard
            key={alert.id}
            alert={alert}
            index={index}
            isSelected={selectedAlert?.id === alert.id}
            actionLoading={alertActionLoadingId === alert.id}
            onSelect={setSelectedAlert}
            onApprove={approveAlert}
            onReject={rejectAlert}
          />
        ))}
      </div>

      <AnimatePresence>
        {toastMessage ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="mt-4 rounded-2xl border border-sky-200/70 bg-white/58 px-4 py-3 text-sm text-sky-700"
          >
            {toastMessage}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}

export default AlertsPanel;
