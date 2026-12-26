import L from 'leaflet';
import { Marker, Tooltip } from 'react-leaflet';

const buildShipIcon = (heading) =>
  L.divIcon({
    className: 'ship-div-icon',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div class="ship-marker" style="--rotation:${heading}deg">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5.1 15.2 12 4l6.9 11.2-6.9 4.8-6.9-4.8Z" fill="currentColor" fill-opacity="0.92" />
          <path d="M12 7.2v8.6" stroke="#08111f" stroke-width="1.4" stroke-linecap="round" />
          <path d="M7.2 12.9h9.6" stroke="#08111f" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </div>
    `,
  });

function ShipLayer({ ships }) {
  return ships.map((ship) => (
    <Marker key={ship.id} position={[ship.lat, ship.lng]} icon={buildShipIcon(ship.heading)}>
      <Tooltip direction="top" offset={[0, -18]} className="map-tooltip">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-950">{ship.name}</p>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>{ship.type}</span>
            <span className="h-1 w-1 rounded-full bg-sky-400" />
            <span>{ship.speed} kn</span>
          </div>
        </div>
      </Tooltip>
    </Marker>
  ));
}

export default ShipLayer;
