export interface WeatherReading {
  temperatureC: number;
  humidity: number;
  windKph: number;
  windDegrees: number;
  condition: string;
  forecastAt: string;
}

export type WeatherStatus = "loading" | "forecast" | "stale" | "offline";

const windDirections = [
  "شمال",
  "شمال‌شرقی",
  "شرق",
  "جنوب‌شرقی",
  "جنوب",
  "جنوب‌غربی",
  "غرب",
  "شمال‌غربی",
];

export function formatWindDirection(degrees: number) {
  const normalized = ((degrees % 360) + 360) % 360;
  return windDirections[Math.round(normalized / 45) % windDirections.length];
}

export function formatPersianNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits }).format(value);
}

function isWeatherReading(value: unknown): value is WeatherReading {
  if (!value || typeof value !== "object") return false;
  const reading = value as Partial<WeatherReading>;
  return (
    typeof reading.temperatureC === "number" &&
    Number.isFinite(reading.temperatureC) &&
    typeof reading.humidity === "number" &&
    Number.isFinite(reading.humidity) &&
    typeof reading.windKph === "number" &&
    Number.isFinite(reading.windKph) &&
    typeof reading.windDegrees === "number" &&
    Number.isFinite(reading.windDegrees) &&
    typeof reading.condition === "string" &&
    typeof reading.forecastAt === "string"
  );
}

export async function fetchCurrentWeather(
  signal?: AbortSignal,
): Promise<WeatherReading> {
  const response = await fetch("/api/weather", {
    cache: "no-store",
    signal,
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || !isWeatherReading(payload)) {
    throw new Error("Weather forecast is unavailable");
  }
  return payload;
}
