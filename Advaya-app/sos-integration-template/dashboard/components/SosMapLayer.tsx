import { SosAlert } from '../types/sos';

type Props = {
  alerts: SosAlert[];
  highlightedId: string | null;
  // Replace `map` and marker implementation with your dashboard's map library.
  map: unknown;
};

export const SosMapLayer = ({ alerts, highlightedId }: Props) => {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
      Replace this component with your map implementation.
      <div className="mt-3 space-y-2">
        {alerts.map((alert) => (
          <div
            key={alert._id}
            className={`rounded-xl px-3 py-2 ${
              highlightedId === alert._id ? 'bg-red-100 text-red-700' : 'bg-white text-slate-700'
            }`}
          >
            Red marker at {alert.latitude.toFixed(5)}, {alert.longitude.toFixed(5)} for {alert.userName}
          </div>
        ))}
      </div>
    </div>
  );
};
