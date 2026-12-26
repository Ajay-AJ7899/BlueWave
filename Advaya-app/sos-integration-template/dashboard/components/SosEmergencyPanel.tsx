import { SosAlert } from '../types/sos';

type Props = {
  alerts: SosAlert[];
  highlightedId: string | null;
  onAcknowledge: (id: string) => Promise<unknown>;
  onResolve: (id: string) => Promise<unknown>;
};

export const SosEmergencyPanel = ({ alerts, highlightedId, onAcknowledge, onResolve }: Props) => {
  return (
    <div className="rounded-3xl border border-red-200 bg-white/90 p-5 shadow-xl backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-red-500">Emergency Panel</p>
          <h3 className="text-2xl font-bold text-slate-900">Live SOS Alerts</h3>
        </div>
        <div className="rounded-full bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-600">
          {alerts.length} active
        </div>
      </div>

      <div className="space-y-4">
        {alerts.map((alert) => (
          <div
            key={alert._id}
            className={`rounded-2xl border p-4 ${
              highlightedId === alert._id ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-slate-900">{alert.userName}</p>
                <p className="text-sm text-slate-500">
                  {alert.role} · {alert.vesselId || 'No vessel ID'}
                </p>
              </div>
              <div className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">CRITICAL</div>
            </div>

            <div className="mt-3 text-sm text-slate-700">
              <p>Lat {alert.latitude.toFixed(5)}</p>
              <p>Lng {alert.longitude.toFixed(5)}</p>
              <p>Status: {alert.status}</p>
            </div>

            {alert.message ? <p className="mt-3 text-sm text-slate-600">{alert.message}</p> : null}

            <div className="mt-4 flex gap-2">
              <button
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800"
                onClick={() => void onAcknowledge(alert._id)}
              >
                Acknowledge
              </button>
              <button
                className="rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white"
                onClick={() => void onResolve(alert._id)}
              >
                Resolve
              </button>
              <a
                className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700"
                href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                Open map
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
