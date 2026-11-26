export type VehicleStatus = "available" | "responding" | "on_scene";
export type VehicleSource = "demo" | "live";

export interface FireVehicle {
  id: string;
  callsign: string;
  type: string;
  status: VehicleStatus;
  latitude: number;
  longitude: number;
  heading: number;
  crew: number;
  updatedAt: string;
  source: VehicleSource;
  /** Display-only label for a demo cluster; live telemetry does not require it. */
  facilityLabel?: string;
}

export type ConnectionState = "demo" | "connecting" | "live" | "offline";

export interface Incident {
  id: string;
  code: string;
  title: string;
  location: string;
  time: string;
  priority: "critical" | "high" | "normal";
  status: "active" | "acknowledged" | "resolved";
}
