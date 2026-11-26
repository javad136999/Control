const ASSALUYEH_COORDINATES = "27.5515,52.5592";
const PROVIDER_URL = "https://api.weatherapi.com/v1/current.json";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }

  const apiKey = process.env.WEATHERAPI_KEY;
  if (!apiKey) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ error: "weather_provider_not_configured" });
  }

  const url = new URL(PROVIDER_URL);
  url.searchParams.set("key", apiKey);
  url.searchParams.set("q", ASSALUYEH_COORDINATES);
  url.searchParams.set("aqi", "no");
  url.searchParams.set("lang", "fa");

  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "weather_provider_unavailable" });
    }

    const payload = await upstream.json();
    const current = payload?.current;
    const temperatureC = current?.temp_c;
    const humidity = current?.humidity;
    const windKph = current?.wind_kph;
    const windDegrees = current?.wind_degree;
    const condition = current?.condition?.text;
    const observedAt = current?.last_updated;

    if (
      ![temperatureC, humidity, windKph, windDegrees].every(Number.isFinite) ||
      typeof condition !== "string" ||
      typeof observedAt !== "string"
    ) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "invalid_weather_response" });
    }

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({
      temperatureC,
      humidity,
      windKph,
      windDegrees,
      condition,
      observedAt,
    });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "weather_provider_unavailable" });
  }
}
