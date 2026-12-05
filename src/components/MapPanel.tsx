import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  Tooltip,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import mapWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Crosshair,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  Wind,
} from "lucide-react";
import type { ConnectionState, FireVehicle } from "../types";
import { formatPersianNumber, formatWindDirection } from "../services/weather";
import type { WeatherReading, WeatherStatus } from "../services/weather";

const basePosition: [number, number] = [27.5515, 52.5592];
const incidentPosition: [number, number] = [27.5530, 52.5467];
const mapStyle = import.meta.env.VITE_MAP_TILE_URL || "https://tiles.openfreemap.org/styles/liberty";
const mapAttribution =
  '&copy; <a href="https://openfreemap.org/">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
setWorkerUrl(mapWorkerUrl);
const sampleClusters = [
  { label: "خوشهٔ پتروشیمی نمونه ۱", latitude: 27.5533, longitude: 52.5458 },
  { label: "خوشهٔ پتروشیمی نمونه ۲", latitude: 27.5508, longitude: 52.5525 },
  { label: "خوشهٔ پتروشیمی نمونه ۳", latitude: 27.5541, longitude: 52.5592 },
  { label: "خوشهٔ پتروشیمی نمونه ۴", latitude: 27.5505, longitude: 52.5660 },
  { label: "خوشهٔ پتروشیمی نمونه ۵", latitude: 27.5530, longitude: 52.5727 },
] as const;

function vehicleIcon(status: FireVehicle["status"], selected: boolean, demo: boolean) {
  const fireTruckSvg =
    '<svg viewBox="0 0 48 30" aria-hidden="true" focusable="false">' +
    '<path d="M4 5h27M7 2h27M10 2v3m5-3v3m5-3v3m5-3v3m5-3v3" fill="none" stroke="#c64c3e" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M2.5 10h24v14h-24z" fill="#df4e3e" stroke="#91352d" stroke-width="1"/>' +
    '<path d="M26.5 13h8l6 5v6h-14z" fill="#c83e34" stroke="#91352d" stroke-width="1"/>' +
    '<path d="M29 14.5h4.5v4H29z" fill="#b8dce6" stroke="#6f9eaa" stroke-width=".7"/>' +
    '<path d="M4.5 12h16v2h-16zM5 17h14" fill="none" stroke="#f8d779" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M1 21.5h42v2.5H1z" fill="#f2bd41"/>' +
    '<path d="M22 8.5h3v1.5h-3z" fill="#e74942"/><path d="M25 8.5h3v1.5h-3z" fill="#44a8dc"/>' +
    '<circle cx="10" cy="25" r="3.2" fill="#27343b"/><circle cx="10" cy="25" r="1.25" fill="#dfe7e8"/>' +
    '<circle cx="34" cy="25" r="3.2" fill="#27343b"/><circle cx="34" cy="25" r="1.25" fill="#dfe7e8"/>' +
    '</svg>';
  return L.divIcon({
    className: `vehicle-map-icon ${selected ? "is-selected" : ""}`,
    html: `<span class="map-vehicle map-vehicle-${status} ${demo ? "map-vehicle-simulated" : "map-vehicle-live"}"><span class="map-vehicle-core">${fireTruckSvg}</span></span>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    tooltipAnchor: [0, -18],
  });
}

function MapCamera({ vehicle }: { vehicle?: FireVehicle }) {
  const map = useMap();
  const latitude = vehicle?.latitude;
  const longitude = vehicle?.longitude;
  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined)
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), 14), { duration: 0.8 });
  }, [latitude, longitude, map]);
  return null;
}

function OpenFreeMapBaseLayer() {
  const map = useMap();
  useEffect(() => {
    const layer = maplibreGL({ style: mapStyle, attributionControl: false });
    map.addLayer(layer);
    map.attributionControl?.addAttribution(mapAttribution);
    return () => {
      map.removeLayer(layer);
      map.attributionControl?.removeAttribution(mapAttribution);
    };
  }, [map]);
  return null;
}

function MapInitialView({ fitDemo }: { fitDemo: boolean }) {
  const map = useMap();
  useEffect(() => {
    const applyInitialView = () => {
      map.invalidateSize({ pan: false });
      if (fitDemo) {
        map.fitBounds(
          L.latLngBounds([
            ...sampleClusters.map((cluster) => [cluster.latitude, cluster.longitude] as [number, number]),
            incidentPosition,
          ]),
          { padding: [100, 100], maxZoom: 15, animate: false },
        );
      } else {
        map.setView(basePosition, 14, { animate: false });
      }
    };
    const frame = window.requestAnimationFrame(applyInitialView);
    const timer = window.setTimeout(applyInitialView, 300);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [fitDemo, map]);
  return null;
}

function MapPanel({
  vehicles,
  selectedId,
  onSelect,
  connection,
  weather,
  weatherStatus,
}: {
  vehicles: FireVehicle[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  connection: ConnectionState;
  weather: WeatherReading | null;
  weatherStatus: WeatherStatus;
}) {
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedId);
  const hasLiveVehicles = vehicles.some((vehicle) => vehicle.source === "live");
  const mapMessage =
    connection === "live"
      ? "موقعیت GPS زنده"
      : connection === "connecting"
        ? hasLiveVehicles ? "در انتظار موقعیت تازه" : "در انتظار GPS"
        : connection === "offline"
          ? hasLiveVehicles ? "ارتباط قطع · آخرین موقعیت" : "API قطع · موقعیت نمونه"
          : "ناوگان نمایشی · بدون GPS واقعی";
  return (
    <section className="map-stage" aria-label="نقشهٔ محدودهٔ شرکت‌های پتروشیمی عسلویه">
      <MapContainer
        center={basePosition}
        zoom={14}
        minZoom={12}
        maxZoom={18}
        zoomControl={false}
        scrollWheelZoom
        className="operations-map"
      >
        <OpenFreeMapBaseLayer />
        <ZoomControl position="bottomleft" />
        <MapInitialView fitDemo={vehicles.some((vehicle) => vehicle.source === "demo")} />
        <MapCamera vehicle={selectedVehicle} />
        {vehicles.some((vehicle) => vehicle.source === "demo") && sampleClusters.map((cluster) => (
          <CircleMarker
            key={cluster.label}
            center={[cluster.latitude + 0.00115, cluster.longitude]}
            radius={4}
            pathOptions={{ color: "#527b15", fillColor: "#78a92f", fillOpacity: 0.9, weight: 1 }}
          >
            <Tooltip permanent direction="top" offset={[0, -5]} className="plant-label-tooltip">
              {cluster.label.replace("خوشهٔ پتروشیمی", "پتروشیمی")}
            </Tooltip>
          </CircleMarker>
        ))}
        <CircleMarker
          center={incidentPosition}
          radius={8}
          pathOptions={{ color: "#ef5a47", fillColor: "#ef5a47", fillOpacity: 0.8, weight: 3 }}
        >
          <Tooltip direction="top" offset={[0, -8]} permanent className="incident-map-tooltip">
            رخداد نمونه
          </Tooltip>
          <Popup>
            <strong>نقطهٔ رخداد نمایشی</strong>
            <br />مکان نمونه؛ تا اتصال سامانهٔ رخداد واقعی معتبر نیست.
          </Popup>
        </CircleMarker>
        {vehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            position={[vehicle.latitude, vehicle.longitude]}
            icon={vehicleIcon(vehicle.status, vehicle.id === selectedId, vehicle.source === "demo")}
            eventHandlers={{ click: () => onSelect(vehicle.id) }}
          >
            <Tooltip direction="top" offset={[0, -12]}>
              {vehicle.callsign} · {vehicle.source === "demo" ? "موقعیت نمونه" : connection === "live" ? "GPS" : "آخرین GPS"}
            </Tooltip>
            <Popup className="vehicle-popup">
              <strong>{vehicle.callsign}</strong>
              <br />{vehicle.type}
              {vehicle.facilityLabel && <><br />{vehicle.facilityLabel}</>}
              <br />
              <span>
                {vehicle.source === "demo"
                  ? "چیدمان نمایشی؛ این نشانگر به معنی اتصال GPS یا آنلاین‌بودن خودرو نیست."
                  : connection === "live"
                    ? "موقعیت دریافتی از API"
                    : "آخرین موقعیت دریافت‌شده؛ ارتباط قطع یا در انتظار داده است"}
              </span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="map-head-card">
        <div className="map-title-icon"><MapPin size={16} /></div>
        <div><small>نقشهٔ عملیاتی</small><strong>محدودهٔ پتروشیمی عسلویه</strong></div>
        <span className="map-layer-label"><Layers size={12} /> OSM</span>
      </div>
      <div className={`map-live-tag status-${connection}`}>
        <span className={connection === "live" ? "live-pulse green" : "live-pulse"} />
        {mapMessage}
      </div>
      <div className="map-compass"><span>N</span><Navigation size={19} fill="currentColor" /></div>
      <div className="map-wind-card">
        <div className="wind-card-head">
          <Wind size={15} /><span>باد غالب</span>
          <span className={`sample-label weather-state-${weatherStatus}`}>
            {weatherStatus === "forecast" ? "پیش‌بینی" : weatherStatus === "stale" ? "آخرین پیش‌بینی" : weatherStatus === "loading" ? "در حال دریافت" : "بدون اتصال"}
          </span>
        </div>
        <div className="wind-card-body">
          <span className="wind-compass">
            <Navigation
              size={17}
              fill="currentColor"
              style={{ transform: `rotate(${weather?.windDegrees ?? 0}deg)` }}
            />
          </span>
          <strong>{weather ? formatPersianNumber(weather.windKph) : "—"} <small>km/h</small></strong>
          <span>{weather ? `از ${formatWindDirection(weather.windDegrees)}` : "داده موجود نیست"}</span>
        </div>
      </div>
      <div className="map-legend">
        <span className="legend-title">راهنما</span>
        <span><i className="legend-ready" /> آماده</span>
        <span><i className="legend-dispatch" /> در مسیر</span>
        <span><i className="legend-onscene" /> در محل</span>
        <span><i className="legend-incident" /> رخداد نمونه</span>
        <span><i className="legend-demo-truck" /> ۳ خودرو در هر خوشهٔ نمونه</span>
      </div>
      {selectedVehicle && (
        <div className="selected-vehicle-float">
          <span className={`float-status status-${selectedVehicle.status}`}><Radio size={14} /></span>
          <div>
            <b>{selectedVehicle.callsign}</b>
            <small>
              {selectedVehicle.source === "demo"
                ? "موقعیت نمایشی · GPS متصل نیست"
                : connection === "live" ? "GPS متصل" : "آخرین GPS · ارتباط قطع یا در انتظار"}
              {" · "}{selectedVehicle.updatedAt}
            </small>
          </div>
          <button aria-label="پاک‌کردن انتخاب" onClick={() => onSelect(null)}><LocateFixed size={15} /></button>
        </div>
      )}
      <div className="map-bottom-note">
        <Crosshair size={13} />
        <span>مختصات خودروها نمایشی‌اند؛ برای جانمایی واقعی، GIS و GPS لازم است.</span>
      </div>
    </section>
  );
}

export default MapPanel;
