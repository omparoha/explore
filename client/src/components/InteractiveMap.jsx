import { useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, MapPin } from 'lucide-react';

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'explore-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:11px;border:2px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,0.35);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

const ICONS = {
  center: createPinIcon('#0f172a', '★'),
  attraction: createPinIcon('#0d9488', 'A'),
  hotel: createPinIcon('#4f46e5', 'H'),
  restaurant: createPinIcon('#ea580c', 'F'),
};

export default function InteractiveMap({
  center,
  destinationName,
  attractions = [],
  hotels = [],
  restaurants = [],
  height = '440px',
}) {
  const [layerFilter, setLayerFilter] = useState('all');

  const markers = useMemo(() => {
    const list = [];
    if (layerFilter === 'all' || layerFilter === 'attractions') {
      attractions.forEach((a) => {
        if (a.coordinates?.lat && a.coordinates?.lng) {
          list.push({ ...a, markerType: 'attraction' });
        }
      });
    }
    if (layerFilter === 'all' || layerFilter === 'hotels') {
      hotels.forEach((h) => {
        if (h.coordinates?.lat && h.coordinates?.lng) {
          list.push({ ...h, markerType: 'hotel' });
        }
      });
    }
    if (layerFilter === 'all' || layerFilter === 'restaurants') {
      restaurants.forEach((r) => {
        if (r.coordinates?.lat && r.coordinates?.lng) {
          list.push({ ...r, markerType: 'restaurant' });
        }
      });
    }
    return list;
  }, [attractions, hotels, restaurants, layerFilter]);

  if (!center?.lat || !center?.lng) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Map coordinates unavailable for this destination.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 bg-slate-50/70">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MapPin className="h-4 w-4 text-teal-600" />
          Interactive Map · {destinationName}
          <span className="text-xs font-normal text-slate-500">({markers.length} places plotted)</span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'all', label: 'All Pins', dot: 'bg-slate-600' },
            { id: 'attractions', label: `Attractions (${attractions.length})`, dot: 'bg-teal-600' },
            { id: 'hotels', label: `Hotels (${hotels.length})`, dot: 'bg-indigo-600' },
            { id: 'restaurants', label: `Food (${restaurants.length})`, dot: 'bg-orange-600' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLayerFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors cursor-pointer ${
                layerFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${tab.dot}`} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ height }} className="w-full">
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={13}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Marker position={[center.lat, center.lng]} icon={ICONS.center}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-slate-900">{destinationName}</p>
                <p className="text-slate-500">Destination Center</p>
              </div>
            </Popup>
          </Marker>

          {markers.map((item) => {
            const directionsUrl = `https://www.openstreetmap.org/directions?to=${item.coordinates.lat}%2C${item.coordinates.lng}`;
            return (
              <Marker
                key={`${item.markerType}-${item.id}`}
                position={[item.coordinates.lat, item.coordinates.lng]}
                icon={ICONS[item.markerType]}
              >
                <Popup>
                  <div className="min-w-[180px] space-y-1.5 text-xs">
                    <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                      {item.markerType}
                    </span>
                    <p className="font-bold text-slate-900 text-sm leading-snug">{item.name}</p>
                    {item.address && <p className="text-slate-600">{item.address}</p>}
                    {item.rating && <p className="font-semibold text-amber-600">★ {item.rating}</p>}
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 pt-1 font-semibold text-teal-700 hover:underline"
                    >
                      <Navigation className="h-3 w-3" />
                      Get Directions
                    </a>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
