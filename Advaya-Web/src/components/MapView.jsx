import L from 'leaflet';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  GaugeCircle,
  Layers3,
  Radio,
  ShipWheel,
  Siren,
  ThermometerSun,
} from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { useDashboardStore } from '../store/useDashboardStore';
import HeatmapLayer from './HeatmapLayer';
import ShipLayer from './ShipLayer';

const toggleMeta = {
  ships: { label: 'Ships', icon: ShipWheel },
  pollution: { label: 'Pollution', icon: ThermometerSun },
  alerts: { label: 'Alerts', icon: Siren },
};

const severityColor = {
  Low: 'text-slate-500',
  Medium: 'text-amber-600',
  High: 'text-rose-500',
};

const buildAlertIcon = () =>
  L.divIcon({
    className: 'alert-div-icon',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `
      <div class="alert-marker">
        <div class="alert-marker__core"></div>
      </div>
    `,
  });

function ToggleButton({ layerKey, active, onClick }) {
  const meta = toggleMeta[layerKey];
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition duration-300 ${
        active
          ? 'border-sky-300/70 bg-white/72 text-sky-700 shadow-[0_14px_30px_rgba(116,150,207,0.14)]'
          : 'border-white/60 bg-white/42 text-slate-600 hover:border-sky-200 hover:text-slate-950'
      }`}
    >
      <Icon size={14} />
      <span>{meta.label}</span>
    </button>
  );
}

function AlertsLayer({ alerts }) {
  return alerts.map((alert) => (
    <Marker key={alert.id} position={[alert.lat, alert.lng]} icon={buildAlertIcon()}>
      <Popup>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="text-rose-500" />
            <p className="text-sm font-semibold text-slate-950">{alert.location}</p>
          </div>
          <p className="text-sm text-slate-600">{alert.message}</p>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-slate-400">
            <span className={severityColor[alert.severity]}>{alert.severity}</span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>{alert.timestamp}</span>
          </div>
        </div>
      </Popup>
    </Marker>
  ));
}

function MapView() {
  const ships = useDashboardStore((state) => state.ships);
  const pollution = useDashboardStore((state) => state.pollution);
  const alerts = useDashboardStore((state) => state.mapAlerts);
  const selectedAlert = useDashboardStore((state) => state.selectedAlert);
  const layers = useDashboardStore((state) => state.layers);
  const toggleLayer = useDashboardStore((state) => state.toggleLayer);

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.65, ease: 'easeOut' }}
      className="glass-card ambient-ring relative h-full min-h-[620px] overflow-hidden rounded-[2rem] xl:min-h-0"
    >
      <div className="pointer-events-none absolute inset-0 z-[400] bg-[radial-gradient(circle_at_top_left,rgba(148,215,255,0.16),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.26),transparent_34%)]" />
      <div className="pointer-events-none absolute inset-0 z-[400] bg-dashboard-grid bg-[size:48px_48px] opacity-[0.05]" />

      <MapContainer
        center={[15.6, 88.2]}
        zoom={4}
        minZoom={2}
        zoomControl={false}
        className="h-full min-h-[620px] w-full xl:min-h-0"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        {layers.ships ? <ShipLayer ships={ships} /> : null}
        <HeatmapLayer points={pollution} visible={layers.pollution} />
        {layers.alerts ? <AlertsLayer alerts={alerts} /> : null}
      </MapContainer>

      <div className="pointer-events-none absolute left-0 right-0 top-0 z-[450] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-lg rounded-[1.8rem] border border-white/60 bg-white/50 px-5 py-4 shadow-[0_18px_40px_rgba(127,155,197,0.1)] backdrop-blur-2xl">
            <p className="panel-title">Ocean Intelligence Dashboard</p>
            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-[-0.04em] text-slate-950 md:text-[2rem]">
                Maritime Command Grid
              </h1>
              <span className="metric-pill hidden md:inline-flex">Live Monitoring</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Real-time vessel telemetry, contamination hotspots, and incident signals stitched
              into a single control surface.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:w-auto">
            <div className="rounded-[1.5rem] border border-white/60 bg-white/48 px-4 py-3 shadow-[0_16px_34px_rgba(127,155,197,0.08)] backdrop-blur-2xl">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-500">
                <ShipWheel size={13} className="text-sky-600" />
                Fleet
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{ships.length}</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/60 bg-white/48 px-4 py-3 shadow-[0_16px_34px_rgba(127,155,197,0.08)] backdrop-blur-2xl">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-500">
                <GaugeCircle size={13} className="text-amber-500" />
                Hotspots
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{pollution.length}</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/60 bg-white/48 px-4 py-3 shadow-[0_16px_34px_rgba(127,155,197,0.08)] backdrop-blur-2xl">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-500">
                <Radio size={13} className="text-rose-500" />
                Alerts
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{alerts.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute right-5 top-36 z-[450] flex flex-wrap items-center justify-end gap-2 md:max-w-[360px]">
        <div className="flex items-center gap-2 rounded-full border border-white/60 bg-white/48 px-3 py-2 text-xs uppercase tracking-[0.25em] text-slate-500 backdrop-blur-2xl">
          <Layers3 size={14} className="text-sky-600" />
          Layer Controls
        </div>
        {Object.entries(layers).map(([layerKey, active]) => (
          <ToggleButton
            key={layerKey}
            layerKey={layerKey}
            active={active}
            onClick={() => toggleLayer(layerKey)}
          />
        ))}
      </div>

      <div className="absolute bottom-5 left-5 z-[450] rounded-[1.6rem] border border-white/60 bg-white/52 p-4 shadow-[0_18px_40px_rgba(127,155,197,0.1)] backdrop-blur-2xl">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-500">
          Legend
        </p>
        <div className="space-y-2 text-sm text-slate-700">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-sky-400 shadow-[0_0_14px_rgba(96,180,255,0.4)]" />
            Ship telemetry
          </div>
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 shadow-[0_0_14px_rgba(251,146,60,0.32)]" />
            Pollution heatmap
          </div>
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.32)]" />
            Critical incident
          </div>
        </div>
      </div>

      {selectedAlert ? (
        <div className="absolute bottom-5 right-5 z-[450] max-w-xs rounded-[1.6rem] border border-rose-200/80 bg-white/58 p-4 backdrop-blur-2xl shadow-[0_18px_40px_rgba(127,155,197,0.14)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-rose-500">
            Emergency Focus
          </p>
          <p className="mt-2 text-sm font-medium text-slate-950">
            ({selectedAlert.location[0].toFixed(2)}, {selectedAlert.location[1].toFixed(2)})
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600">{selectedAlert.message}</p>
        </div>
      ) : null}
    </motion.section>
  );
}

export default MapView;

