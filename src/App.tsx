import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CloudSun,
  Clock3,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Signal,
  Thermometer,
  Truck,
} from "lucide-react";
import MapPanel from "./components/MapPanel";
import { demoIncidents, demoVehicles } from "./data/demo";
import { createTelemetryClient } from "./services/telemetry";
import { fetchCurrentWeather, formatPersianNumber, formatWindDirection } from "./services/weather";
import type { WeatherReading, WeatherStatus } from "./services/weather";
import type {
  ConnectionState,
  FireVehicle,
  Incident,
  VehicleStatus,
} from "./types";

const statusText: Record<VehicleStatus, string> = {
  available: "آماده‌به‌کار",
  responding: "در مسیر",
  on_scene: "در محل",
};
const connectionCopy: Record<ConnectionState, string> = {
  demo: "دادهٔ نمایشی",
  connecting: "در حال اتصال",
  live: "موقعیت زنده",
  offline: "ارتباط برقرار نیست",
};

function tehranClock(now: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);
}

function Header({
  connection,
  weather,
  weatherStatus,
  now,
  onRefresh,
  refreshEnabled,
  refreshLabel,
}: {
  connection: ConnectionState;
  weather: WeatherReading | null;
  weatherStatus: WeatherStatus;
  now: Date;
  onRefresh: () => void;
  refreshEnabled: boolean;
  refreshLabel: string;
}) {
  return (
    <header className="topbar">
      <div className="brand-block">
        <div className="brand-emblem">
          <img src="/brand-mark.svg" alt="" />
        </div>
        <div className="brand-copy">
          <strong>
            اتاق کنترل <span>آتش‌نشانی</span>
          </strong>
          <small>شرکت‌های پتروشیمی عسلویه</small>
        </div>
      </div>

      <div
        className="weather-brief"
        aria-label="پیش‌بینی آب‌وهوای عسلویه از MET Norway"
        title={weather ? `منبع: MET Norway · زمان پیش‌بینی: ${weather.forecastAt}` : "پیش‌بینی هواشناسی از MET Norway هنوز دریافت نشده است."}
      >
        <div className="weather-icon">
          <CloudSun size={19} />
        </div>
        <div className="weather-temp">
          <strong>{weather ? formatPersianNumber(weather.temperatureC, 1) : "—"}°</strong>
          <span>{weather?.condition ?? (weatherStatus === "loading" ? "در حال دریافت" : "داده موجود نیست")}</span>
        </div>
        <div className="weather-divider" />
        <div className="wind-brief">
          <span className="wind-arrow">
            <Navigation
              size={16}
              fill="currentColor"
              style={{ transform: `rotate(${weather?.windDegrees ?? 0}deg)` }}
            />
          </span>
          <span>
            <b>{weather ? formatPersianNumber(weather.windKph) : "—"}</b>
            <small>km/h</small>
          </span>
          <span className="wind-direction">{weather ? formatWindDirection(weather.windDegrees) : "—"}</span>
        </div>
        <div className={`weather-sample weather-state-${weatherStatus}`}>
          <span />
          {weatherStatus === "forecast" ? "پیش‌بینی" : weatherStatus === "stale" ? "آخرین پیش‌بینی" : weatherStatus === "loading" ? "در حال دریافت" : "بدون اتصال"}
        </div>
      </div>

      <div className="topbar-tools">
        <div className={`connection-pill connection-${connection}`}>
          <span className="connection-dot" />
          <span>{connectionCopy[connection]}</span>
        </div>
        <div className="clock-block">
          <Clock3 size={15} />
          <span>{tehranClock(now)}</span>
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label={refreshLabel}
          title={refreshLabel}
          disabled={!refreshEnabled}
          onClick={onRefresh}
        >
          <RefreshCw size={16} />
        </button>
        <button
          className="icon-button notification-button"
          type="button"
          aria-label="اعلان‌ها"
        >
          <Bell size={17} />
          <i />
        </button>
        <div className="operator-chip">
          <span className="operator-avatar">م</span>
          <span>اپراتور شیفت</span>
          <ChevronDown size={13} />
        </div>
      </div>
    </header>
  );
}

function IncidentsRail({
  incidents,
  vehicles,
  onAcknowledge,
}: {
  incidents: Incident[];
  vehicles: FireVehicle[];
  onAcknowledge: (id: string) => void;
}) {
  const activeCount = incidents.filter(
    (incident) => incident.status !== "resolved",
  ).length;
  const urgentCount = incidents.filter(
    (incident) =>
      incident.priority === "critical" && incident.status === "active",
  ).length;
  return (
    <aside className="operations-rail panel">
      <div className="rail-heading">
        <div>
          <span className="eyebrow">پایش عملیاتی</span>
          <h2>رخدادها</h2>
        </div>
        <span className="count-badge">
          {activeCount.toLocaleString("fa-IR")} فعال
        </span>
      </div>
      <div className="incident-summary">
        <div className="summary-number">
          <b>{activeCount.toLocaleString("fa-IR")}</b>
          <span>رخداد باز</span>
        </div>
        <div className="summary-divider" />
        <div className="summary-number">
          <b>{urgentCount.toLocaleString("fa-IR")}</b>
          <span>نیازمند اقدام</span>
        </div>
      </div>
      <div className="section-line">
        <span>فهرست رخدادها</span>
        <button type="button" className="subtle-button">
          مشاهدهٔ همه <ChevronLeft size={13} />
        </button>
      </div>
      <div className="incidents-list">
        {incidents.map((incident) => (
          <article
            className={`incident-card priority-${incident.priority} ${incident.status === "resolved" ? "incident-resolved" : ""}`}
            key={incident.id}
          >
            <div className="incident-topline">
              <span className="incident-priority">
                <i />
                {incident.priority === "critical"
                  ? "فوری"
                  : incident.priority === "high"
                    ? "بالا"
                    : "عادی"}
              </span>
              <time>{incident.time}</time>
            </div>
            <h3>{incident.title}</h3>
            <p>
              <MapPin size={12} />
              {incident.location}
            </p>
            <div className="incident-bottom">
              <span className="incident-id">{incident.code}</span>
              {incident.status === "active" ? (
                <button
                  className="ack-button"
                  type="button"
                  onClick={() => onAcknowledge(incident.id)}
                >
                  <Check size={13} /> تأیید دریافت
                </button>
              ) : (
                <span className="acknowledged">
                  <CheckCircle2 size={13} /> دریافت شد
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
      <div className="operation-readiness">
        <div className="readiness-heading">
          <ShieldCheck size={16} />
          <span>آمادگی ناوگان</span>
          <b>
            {Math.round(
              (vehicles.filter((vehicle) => vehicle.status === "available")
                .length /
                Math.max(vehicles.length, 1)) *
                100,
            ).toLocaleString("fa-IR")}
            ٪
          </b>
        </div>
        <div className="readiness-track">
          <span
            style={{
              width: `${Math.round((vehicles.filter((vehicle) => vehicle.status === "available").length / Math.max(vehicles.length, 1)) * 100)}%`,
            }}
          />
        </div>
        <small>
          {vehicles
            .filter((vehicle) => vehicle.status === "available")
            .length.toLocaleString("fa-IR")}{" "}
          واحد از {vehicles.length.toLocaleString("fa-IR")} واحد آماده‌به‌کار
        </small>
      </div>
      <div className="rail-footnote">
        <span className="amber-dot" /> داده‌های رخداد در نسخهٔ نمایشی ثبت پایدار
        نمی‌شوند.
      </div>
    </aside>
  );
}

function FleetRail({
  vehicles,
  selectedId,
  connection,
  onSelect,
}: {
  vehicles: FireVehicle[];
  selectedId: string | null;
  connection: ConnectionState;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "active">("all");
  const visibleVehicles =
    filter === "all"
      ? vehicles
      : vehicles.filter((vehicle) => vehicle.status !== "available");
  const countFor = (status: VehicleStatus) =>
    vehicles.filter((vehicle) => vehicle.status === status).length;
  const hasLiveVehicles = vehicles.some((vehicle) => vehicle.source === "live");
  return (
    <aside className="fleet-rail panel">
      <div className="rail-heading fleet-heading">
        <div>
          <span className="eyebrow">واحدهای پاسخ‌گو</span>
          <h2>ناوگان</h2>
        </div>
        <button
          className="search-mini"
          type="button"
          aria-label="جست‌وجوی خودروها"
        >
          <Search size={15} />
        </button>
      </div>
      <div className="fleet-count">
        <b>{vehicles.length.toLocaleString("fa-IR")}</b>
        <span>خودروی عملیاتی</span>
        <span
          className={`fleet-live-indicator ${connection === "offline" ? (hasLiveVehicles ? "stale" : "offline") : ""}`}
        >
          <i />
          {connection === "live"
            ? "آنلاین"
            : connection === "connecting"
              ? "اتصال…"
              : hasLiveVehicles
                ? "آخرین موقعیت"
                : connection === "offline"
                  ? "API قطع · دمو"
                  : "دمو"}
        </span>
      </div>
      <div className="fleet-stat-row">
        <div>
          <i className="dot-ready" />
          <b>{countFor("available").toLocaleString("fa-IR")}</b>
          <span>آماده</span>
        </div>
        <div>
          <i className="dot-dispatch" />
          <b>{countFor("responding").toLocaleString("fa-IR")}</b>
          <span>در مسیر</span>
        </div>
        <div>
          <i className="dot-onscene" />
          <b>{countFor("on_scene").toLocaleString("fa-IR")}</b>
          <span>در محل</span>
        </div>
      </div>
      <div className="filter-tabs" role="tablist" aria-label="فیلتر خودروها">
        <button
          className={filter === "all" ? "active" : ""}
          role="tab"
          aria-selected={filter === "all"}
          onClick={() => setFilter("all")}
        >
          همه <span>{vehicles.length.toLocaleString("fa-IR")}</span>
        </button>
        <button
          className={filter === "active" ? "active" : ""}
          role="tab"
          aria-selected={filter === "active"}
          onClick={() => setFilter("active")}
        >
          مأموریت‌دار{" "}
          <span>
            {(vehicles.length - countFor("available")).toLocaleString("fa-IR")}
          </span>
        </button>
      </div>
      <div className="vehicle-list">
        {visibleVehicles.map((vehicle) => (
          <button
            type="button"
            className={`vehicle-card ${selectedId === vehicle.id ? "selected" : ""}`}
            key={vehicle.id}
            onClick={() => onSelect(vehicle.id)}
          >
            <span className={`vehicle-mark status-${vehicle.status}`}>
              <Truck size={18} />
            </span>
            <span className="vehicle-info">
              <strong>{vehicle.callsign}</strong>
              <small>{vehicle.type}</small>
              <span
                className={`vehicle-status-text status-text-${vehicle.status}`}
              >
                <i />
                {statusText[vehicle.status]}
              </span>
            </span>
            <span className="vehicle-side">
              <ChevronLeft size={15} />
              <small>{vehicle.updatedAt}</small>
            </span>
          </button>
        ))}
        {visibleVehicles.length === 0 && (
          <div className="empty-state">خودرویی برای این فیلتر نیست.</div>
        )}
      </div>
      <div className="fleet-footer-card">
        <span className="fleet-footer-icon">
          <Radio size={16} />
        </span>
        <div>
          <strong>
            {connection === "live" ? "دریافت تله‌متری" : "اتصال تله‌متری"}
          </strong>
          <small>
            {connection === "demo"
              ? "آمادهٔ اتصال GPS و API"
              : connectionCopy[connection]}
          </small>
        </div>
        <ArrowUpLeft size={14} />
      </div>
      <div className="fleet-hint">
        برای مشاهدهٔ موقعیت روی نقشه، یک خودرو را انتخاب کنید.
      </div>
    </aside>
  );
}

function App() {
  const [vehicles, setVehicles] = useState<FireVehicle[]>(demoVehicles);
  const [connection, setConnection] = useState<ConnectionState>("demo");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>(demoIncidents);
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<WeatherReading | null>(null);
  const [weatherStatus, setWeatherStatus] = useState<WeatherStatus>("loading");
  const lastWeather = useRef<WeatherReading | null>(null);
  const client = useMemo(() => createTelemetryClient(), []);
  const refreshEnabled = client.mode !== "websocket";
  const refreshLabel =
    client.mode === "api"
      ? "بازخوانی موقعیت از API"
      : client.mode === "demo"
        ? "بازنشانی داده‌های نمونه"
        : "داده از جریان زنده به‌روزرسانی می‌شود";
  const refreshWeather = useCallback(async () => {
    setWeatherStatus(lastWeather.current ? "stale" : "loading");
    try {
      const latest = await fetchCurrentWeather();
      lastWeather.current = latest;
      setWeather(latest);
      setWeatherStatus("forecast");
    } catch {
      setWeatherStatus(lastWeather.current ? "stale" : "offline");
    }
  }, []);

  useEffect(() => {
    const stop = client.start(
      (nextVehicles) => setVehicles(nextVehicles),
      setConnection,
    );
    return stop;
  }, [client]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    void refreshWeather();
    const timer = window.setInterval(() => void refreshWeather(), 5 * 60 * 1_000);
    return () => window.clearInterval(timer);
  }, [refreshWeather]);

  const refresh = () => {
    void refreshWeather();
    if (client.mode === "api" && client.refresh)
      void client.refresh(
        (nextVehicles) => setVehicles(nextVehicles),
        setConnection,
      );
    else if (client.mode === "demo") {
      setVehicles(demoVehicles);
      setConnection("demo");
      setNow(new Date());
    }
  };
  const acknowledge = (id: string) =>
    setIncidents((current) =>
      current.map((incident) =>
        incident.id === id ? { ...incident, status: "acknowledged" } : incident,
      ),
    );

  return (
    <div className="app-shell">
      <Header
        connection={connection}
        weather={weather}
        weatherStatus={weatherStatus}
        now={now}
        onRefresh={refresh}
        refreshEnabled={refreshEnabled}
        refreshLabel={refreshLabel}
      />
      <div className="dashboard-strip">
        <div className="strip-location">
          <span className="location-icon">
            <MapPin size={15} />
          </span>
          <span>محدودهٔ عملیاتی</span>
          <ChevronLeft size={13} />
          <strong>منطقهٔ پتروشیمی عسلویه</strong>
          <span className="location-coords">27.55° N&nbsp; 52.56° E</span>
        </div>
        <div className="strip-right">
          <span>
            <Activity size={14} /> شیفت فعال: <b>صبح</b>
          </span>
          <i />
          <span>
            <Thermometer size={14} /> رطوبت {weather ? formatPersianNumber(weather.humidity) : "—"}٪
          </span>
          <i />
          <span>
            <span className={weatherStatus === "forecast" ? "weather-forecast-dot" : "demo-inline-dot"} />
            هواشناسی: {weatherStatus === "forecast" ? "پیش‌بینی" : weatherStatus === "stale" ? "آخرین پیش‌بینی" : weatherStatus === "loading" ? "در حال دریافت" : "در دسترس نیست"}
          </span>
        </div>
      </div>
      <main className="main-grid">
        <IncidentsRail
          incidents={incidents}
          vehicles={vehicles}
          onAcknowledge={acknowledge}
        />
        <MapPanel
          vehicles={vehicles}
          selectedId={selectedId}
          onSelect={setSelectedId}
          connection={connection}
          weather={weather}
          weatherStatus={weatherStatus}
        />
        <FleetRail
          vehicles={vehicles}
          selectedId={selectedId}
          connection={connection}
          onSelect={setSelectedId}
        />
      </main>
      <footer className="bottom-status">
        <span>
          <Signal size={13} /> شبکهٔ اتاق فرمان{" "}
          <b>
            {connection === "live"
              ? "متصل"
              : connection === "connecting"
                ? "در حال اتصال"
                : "در حالت نمایشی"}
          </b>
        </span>
        <span className="bottom-separator" />
        <span>نقشه: OpenStreetMap</span>
        <span>
          هواشناسی: <a className="weather-source-link" href="https://api.met.no/" target="_blank" rel="noreferrer">MET Norway</a>
        </span>
        <span className="bottom-spacer" />
        <span>نسخهٔ اولیه · آماده برای اتصال سرور و پایگاه‌داده</span>
      </footer>
    </div>
  );
}

export default App;
