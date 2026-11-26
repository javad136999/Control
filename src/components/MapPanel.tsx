import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polygon,
  Popup,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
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

const basePosition: [number, number] = [27.5, 52.6];
const incidentPosition: [number, number] = [27.504, 52.614];

function vehicleIcon(
  status: FireVehicle["status"],
  selected: boolean,
  type: string,
) {
  const vehicleGlyph = type.includes("امداد")
    ? '<path d="M3 8h11v10H3zM14 11h4l3 3v4h-7z" fill="currentColor"/><path d="M8.5 10v5m-2.5-2.5h5" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><circle cx="7" cy="19" r="1.7" fill="#fff"/><circle cx="17" cy="19" r="1.7" fill="#fff"/>'
    : type.includes("پشتیبانی")
      ? '<path d="M3 9h10v8H3zM13 12h4l3 2.5V17h-7z" fill="currentColor"/><path d="M6 7h4v2H6zM6 12h4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="6.5" cy="18.5" r="1.7" fill="#fff"/><circle cx="17" cy="18.5" r="1.7" fill="#fff"/>'
      : '<path d="M2.5 7h11v10h-11zM13.5 10.5h4l3.5 3.2V17h-7.5zM4.5 5h7" fill="currentColor"/><path d="M4.5 9.5h7" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="6.5" cy="18.5" r="1.7" fill="#fff"/><circle cx="17.5" cy="18.5" r="1.7" fill="#fff"/>';
  return L.divIcon({
    className: `vehicle-map-icon ${selected ? "is-selected" : ""}`,
    html: `<span class="map-vehicle map-vehicle-${status}"><span class="map-vehicle-core"><svg viewBox="0 0 24 24" aria-hidden="true">${vehicleGlyph}</svg></span></span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    tooltipAnchor: [0, -18],
  });
}

function MapCamera({ vehicle }: { vehicle?: FireVehicle }) {
  const map = useMap();
  const latitude = vehicle?.latitude;
  const longitude = vehicle?.longitude;
  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined)
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), 14), {
        duration: 0.8,
      });
  }, [latitude, longitude, map]);
  return null;
}

function MapPanel({
  vehicles,
  selectedId,
  onSelect,
  connection,
}: {
  vehicles: FireVehicle[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  connection: ConnectionState;
}) {
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedId);
  const hasLiveVehicles = vehicles.some((vehicle) => vehicle.source === "live");
  const mapMessage =
    connection === "live"
      ? "موقعیت GPS زنده"
      : connection === "connecting"
        ? hasLiveVehicles
          ? "در انتظار موقعیت تازه"
          : "در انتظار GPS"
        : connection === "offline"
          ? hasLiveVehicles
            ? "ارتباط قطع · آخرین موقعیت"
            : "API قطع · دادهٔ نمونه"
          : "موقعیت‌ها نمایشی‌اند";
  const tileUrl =
    import.meta.env.VITE_MAP_TILE_URL ||
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  return (
    <section className="map-stage" aria-label="نقشهٔ محدودهٔ شرکت‌های پتروشیمی عسلویه">
      <MapContainer
        center={basePosition}
        zoom={12}
        minZoom={9}
        maxZoom={18}
        zoomControl={false}
        scrollWheelZoom
        className="operations-map"
      >
        <TileLayer
          url={tileUrl}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ZoomControl position="bottomleft" />
        <MapCamera vehicle={selectedVehicle} />
        <Polygon
          positions={[
            [27.512, 52.568],
            [27.532, 52.574],
            [27.539, 52.596],
            [27.529, 52.620],
            [27.510, 52.614],
            [27.502, 52.590],
          ]}
          pathOptions={{
            color: "#bd741b",
            weight: 2,
            fillColor: "#f1b95d",
            fillOpacity: 0.18,
            dashArray: "7 5",
          }}
        >
          <Tooltip sticky>محدودهٔ تقریبی مجتمع‌های پتروشیمی پارس</Tooltip>
          <Popup>
            <strong>محدودهٔ مجتمع‌های پتروشیمی عسلویه</strong>
            <br />
            جانمایی کلی برای نمایش نقشه؛ مرز قطعات شرکت‌ها تقریبی است و باید با فایل GIS رسمی تطبیق داده شود.
            <br />
            <a href="https://oilindustry.ir/Home/showwiki/88" target="_blank" rel="noreferrer">
              مشاهدهٔ نقشهٔ جانمایی منتشرشده
            </a>
          </Popup>
        </Polygon>
        <CircleMarker
          center={incidentPosition}
          radius={9}
          pathOptions={{
            color: "#ef5a47",
            fillColor: "#ef5a47",
            fillOpacity: 0.8,
            weight: 3,
          }}
        >
          <Tooltip
            direction="top"
            offset={[0, -8]}
            permanent
            className="incident-map-tooltip"
          >
            رخداد نمونه
          </Tooltip>
          <Popup>
            <strong>نقطهٔ رخداد نمایشی</strong>
            <br />
            مکان نمونه؛ تا اتصال سامانهٔ رخداد واقعی معتبر نیست.
          </Popup>
        </CircleMarker>
        {vehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            position={[vehicle.latitude, vehicle.longitude]}
            icon={vehicleIcon(vehicle.status, vehicle.id === selectedId, vehicle.type)}
            eventHandlers={{ click: () => onSelect(vehicle.id) }}
          >
            <Tooltip direction="top" offset={[0, -12]}>
              {vehicle.callsign} ·{" "}
              {vehicle.source === "demo"
                ? "نمونه"
                : connection === "live"
                  ? "GPS"
                  : "آخرین GPS"}
            </Tooltip>
            <Popup className="vehicle-popup">
              <strong>{vehicle.callsign}</strong>
              <br />
              {vehicle.type}
              <br />
              <span>
                {vehicle.source === "demo"
                  ? "موقعیت نمایشی؛ GPS متصل نیست"
                  : connection === "live"
                    ? "موقعیت دریافتی از API"
                    : "آخرین موقعیت دریافت‌شده؛ ارتباط قطع یا در انتظار داده است"}
              </span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="map-head-card">
        <div className="map-title-icon">
          <MapPin size={16} />
        </div>
        <div>
          <small>نقشهٔ عملیاتی</small>
          <strong>محدودهٔ پتروشیمی عسلویه</strong>
        </div>
        <span className="map-layer-label">
          <Layers size={12} /> OSM
        </span>
      </div>
      <div className={`map-live-tag status-${connection}`}>
        <span
          className={connection === "live" ? "live-pulse green" : "live-pulse"}
        />
        {mapMessage}
      </div>
      <div className="map-compass">
        <span>N</span>
        <Navigation size={19} fill="currentColor" />
      </div>
      <div className="map-wind-card">
        <div className="wind-card-head">
          <Wind size={15} />
          <span>باد غالب</span>
          <span className="sample-label">نمونه</span>
        </div>
        <div className="wind-card-body">
          <span className="wind-compass">
            <Navigation
              size={17}
              fill="currentColor"
              style={{ transform: "rotate(270deg)" }}
            />
          </span>
          <strong>
            ۱۸ <small>km/h</small>
          </strong>
          <span>از غرب</span>
        </div>
      </div>
      <div className="map-legend">
        <span className="legend-title">راهنما</span>
        <span>
          <i className="legend-ready" />
          آماده
        </span>
        <span>
          <i className="legend-dispatch" />
          در مسیر
        </span>
        <span>
          <i className="legend-onscene" />
          در محل
        </span>
        <span>
          <i className="legend-incident" />
          رخداد نمونه
        </span>
        <span>
          <i className="legend-zone" />
          محدودهٔ تقریبی مجتمع‌ها
        </span>
      </div>
      {selectedVehicle && (
        <div className="selected-vehicle-float">
          <span className={`float-status status-${selectedVehicle.status}`}>
            <Radio size={14} />
          </span>
          <div>
            <b>{selectedVehicle.callsign}</b>
            <small>
              {selectedVehicle.source === "demo"
                ? "موقعیت نمونه"
                : connection === "live"
                  ? "GPS متصل"
                  : "آخرین GPS · ارتباط قطع یا در انتظار"}{" "}
              · {selectedVehicle.updatedAt}
            </small>
          </div>
          <button aria-label="پاک‌کردن انتخاب" onClick={() => onSelect(null)}>
            <LocateFixed size={15} />
          </button>
        </div>
      )}
      <div className="map-bottom-note">
        <Crosshair size={13} />
        <span>نشانه‌های خودرو و رخداد در این نما آزمایشی هستند.</span>
      </div>
    </section>
  );
}

export default MapPanel;
