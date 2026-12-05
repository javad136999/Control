const ASSALUYEH = { latitude: "27.5515", longitude: "52.5592" };
const PROVIDER_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const USER_AGENT = "AssalCtrlWeather/1.0 (https://control-ten-delta.vercel.app)";
const CACHE_CONTROL = "public, s-maxage=21600, stale-while-revalidate=21600";

function describeWeather(symbolCode) {
  const code = typeof symbolCode === "string" ? symbolCode.split("_")[0] : "";
  if (code.includes("thunder")) return "رعدوبرق همراه بارش";
  if (code.includes("fog")) return "مه";
  if (code.includes("partlycloudy")) return "نیمه‌ابری";
  if (code.includes("clearsky")) return "صاف";
  if (code.includes("fair")) return "عمدتاً صاف";
  if (code.includes("cloudy")) return "ابری";
  if (code.includes("snow")) return code.includes("heavy") ? "برف شدید" : "برف";
  if (code.includes("sleet")) return code.includes("heavy") ? "باران و برف شدید" : "باران و برف";
  if (code.includes("rain")) {
    if (code.includes("heavy")) return "باران شدید";
    if (code.includes("light")) return "باران سبک";
    if (code.includes("showers")) return "رگبار باران";
    return "باران";
  }
  return "وضعیت نامشخص";
}

function findCurrentForecast(timeseries) {
  if (!Array.isArray(timeseries)) return null;
  const validRows = timeseries.filter((row) =>
    typeof row?.time === "string" &&
    Number.isFinite(Date.parse(row.time)) &&
    row?.data?.instant?.details,
  );
  if (validRows.length === 0) return null;

  const now = Date.now();
  const previousRows = validRows.filter((row) => Date.parse(row.time) <= now);
  return previousRows.at(-1) ?? validRows[0];
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.setHeader("Cache-Control", "no-store");
    return res.status(405).json({ error: "method_not_allowed" });
  }

  try {
    const url = new URL(PROVIDER_URL);
    url.searchParams.set("lat", ASSALUYEH.latitude);
    url.searchParams.set("lon", ASSALUYEH.longitude);

    const upstream = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      signal: AbortSignal.timeout(10000),
    });

    if (upstream.status !== 200) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "weather_provider_unavailable" });
    }

    const payload = await upstream.json();
    const forecast = findCurrentForecast(payload?.properties?.timeseries);
    const details = forecast?.data?.instant?.details;
    const temperatureC = details?.air_temperature;
    const humidity = details?.relative_humidity;
    const windMps = details?.wind_speed;
    const windDegrees = details?.wind_from_direction;
    const forecastAt = forecast?.time;
    const symbolCode =
      forecast?.data?.next_1_hours?.summary?.symbol_code ??
      forecast?.data?.next_6_hours?.summary?.symbol_code ??
      forecast?.data?.next_12_hours?.summary?.symbol_code;

    if (
      ![temperatureC, humidity, windMps, windDegrees].every(Number.isFinite) ||
      humidity < 0 || humidity > 100 ||
      windMps < 0 ||
      windDegrees < 0 || windDegrees > 360 ||
      typeof forecastAt !== "string" || !Number.isFinite(Date.parse(forecastAt))
    ) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "invalid_weather_response" });
    }

    res.setHeader("Cache-Control", CACHE_CONTROL);
    return res.status(200).json({
      temperatureC,
      humidity,
      windKph: windMps * 3.6,
      windDegrees,
      condition: describeWeather(symbolCode),
      forecastAt,
    });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "weather_provider_unavailable" });
  }
}
