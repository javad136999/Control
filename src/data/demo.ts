import type { FireVehicle, Incident } from "../types";

// Approximate layout-only demo points inside the industrial area. These are not plant
// boundaries, dispatch locations, or live GPS fixes; replace them with official GIS/GPS.
const sampleClusters = [
  { id: "A", label: "خوشهٔ پتروشیمی نمونه ۱", latitude: 27.5533, longitude: 52.5458 },
  { id: "B", label: "خوشهٔ پتروشیمی نمونه ۲", latitude: 27.5508, longitude: 52.5525 },
  { id: "C", label: "خوشهٔ پتروشیمی نمونه ۳", latitude: 27.5541, longitude: 52.5592 },
  { id: "D", label: "خوشهٔ پتروشیمی نمونه ۴", latitude: 27.5505, longitude: 52.5660 },
  { id: "E", label: "خوشهٔ پتروشیمی نمونه ۵", latitude: 27.5530, longitude: 52.5727 },
] as const;
const vehicleOffsets: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0.00062, 0.00054],
  [-0.00055, -0.00063],
];

export const demoVehicles: FireVehicle[] = sampleClusters.flatMap(
  (cluster, clusterIndex) =>
    vehicleOffsets.map(([latOffset, lonOffset], vehicleIndex) => {
      const status: FireVehicle["status"] =
        vehicleIndex === 2 ? "responding" : "available";
      return {
        id: `D-${cluster.id}-${vehicleIndex + 1}`,
        callsign: `آذرخش ${clusterIndex + 1}-${vehicleIndex + 1}`,
        type: "خودروی سنگین آتش‌نشانی",
        status,
        latitude: cluster.latitude + latOffset,
        longitude: cluster.longitude + lonOffset,
        heading: (clusterIndex * 43 + vehicleIndex * 85) % 360,
        crew: 4,
        updatedAt: "موقعیت نمایشی",
        source: "demo",
        facilityLabel: cluster.label,
      };
    }),
);

export const demoIncidents: Incident[] = [
  {
    id: "IN-2408",
    code: "IN-2408",
    title: "گزارش دود در واحد عملیاتی",
    location: "محدودهٔ غربی ـ نقطهٔ نمایشی",
    time: "۱۴:۳۲",
    priority: "critical",
    status: "active",
  },
  {
    id: "IN-2407",
    code: "IN-2407",
    title: "بازدید ایمنی مسیر دسترسی",
    location: "محور جنوبی ـ نقطهٔ نمایشی",
    time: "۱۴:۱۷",
    priority: "high",
    status: "acknowledged",
  },
  {
    id: "IN-2406",
    code: "IN-2406",
    title: "آمادگی خودروی پشتیبانی",
    location: "پایگاه نمونه",
    time: "۱۳:۵۸",
    priority: "normal",
    status: "active",
  },
];
