const ASSALUYEH = { latitude: "27.5515", longitude: "52.5592" };
const PROVIDER_URL = "https://customer-api.open-meteo.com/v1/forecast";

const weatherDescriptionsFa = {
  0: "صاف",
  1: "عمدتاً صاف",
  2: "نیمه‌ابری",
  3: "ابری",
  45: "مه",
  48: "مه یخ‌زده",
  51: "نم‌نم باران سبک",
  53: "نم‌نم باران متوسط",
  55: "نم‌نم باران شدید",
  56: "نم‌نم باران یخ‌زدهٔ سبک",
  57: "نم‌نم باران یخ‌زدهٔ شدید",
  61: "باران سبک",
  63: "باران متوسط",
  65: "باران شدید",
  66: "باران یخ‌زدهٔ سبک",
  67: "باران یخ‌زدهٔ شدید",
  71: "برف سبک",
  73: "برف متوسط",
  75: "برف شدید",
  77: "دانه‌های برف",
  80: "رگبار باران سبک",
  81: "رگبار باران متوسط",
  82: "رگبار باران شدید",
  85: "رگبار برف سبک",
  86: "رگبار برف شدید",
  95: "رعدوبرق",
  96: "رعدوبرق با تگرگ سبک",
  99: "رعدوبرق با تگرگ شدید",
};

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }

  const apiKey = process.env.OPEN_METEO_API_KEY;
  if (!apiKey) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ error: "weather_provider_not_configured" });
  }

  const url = new URL(PROVIDER_URL);
  url.searchParams.set("latitude", ASSALUYEH.latitude);
  url.searchParams.set("longitude", ASSALUYEH.longitude);
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code",
  );
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("timezone", "Asia/Tehran");
  url.searchParams.set("apikey", apiKey);

  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "weather_provider_unavailable" });
    }

    const payload = await upstream.json();
    const current = payload?.current;
    const temperatureC = current?.temperature_2m;
    const humidity = current?.relative_humidity_2m;
    const windKph = current?.wind_speed_10m;
    const windDegrees = current?.wind_direction_10m;
    const weatherCode = current?.weather_code;
    const observedAt = current?.time;

    if (
      ![temperatureC, humidity, windKph, windDegrees].every(Number.isFinite) ||
      !Number.isInteger(weatherCode) ||
      humidity < 0 || humidity > 100 ||
      windKph < 0 ||
      windDegrees < 0 || windDegrees > 360 ||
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
      condition: weatherDescriptionsFa[weatherCode] ?? "وضعیت نامشخص",
      observedAt,
    });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "weather_provider_unavailable" });
  }
}
