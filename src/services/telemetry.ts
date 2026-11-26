import { demoVehicles } from "../data/demo";
import type { ConnectionState, FireVehicle } from "../types";

const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "");
const websocketUrl = import.meta.env.VITE_TELEMETRY_WS_URL;

interface TelemetryClient {
  mode: "demo" | "api" | "websocket";
  start(
    onVehicles: (vehicles: FireVehicle[]) => void,
    onState: (state: ConnectionState) => void,
  ): () => void;
  refresh?(
    onVehicles: (vehicles: FireVehicle[]) => void,
    onState: (state: ConnectionState) => void,
  ): Promise<void>;
}

function normalizeVehicle(value: Omit<FireVehicle, "source">): FireVehicle {
  return { ...value, source: "live" };
}

function parseVehicles(payload: unknown): FireVehicle[] {
  if (!Array.isArray(payload))
    throw new Error("Invalid vehicle-position response");
  return payload.map((item) => {
    if (!item || typeof item !== "object")
      throw new Error("Invalid vehicle record");
    const value = item as Omit<FireVehicle, "source">;
    const validStatus =
      value.status === "available" ||
      value.status === "responding" ||
      value.status === "on_scene";
    if (
      typeof value.id !== "string" ||
      typeof value.callsign !== "string" ||
      typeof value.type !== "string" ||
      !validStatus ||
      !Number.isFinite(value.latitude) ||
      !Number.isFinite(value.longitude) ||
      Math.abs(value.latitude) > 90 ||
      Math.abs(value.longitude) > 180 ||
      !Number.isFinite(value.heading) ||
      !Number.isFinite(value.crew) ||
      typeof value.updatedAt !== "string"
    ) {
      throw new Error("Invalid vehicle-position record");
    }
    return normalizeVehicle(value);
  });
}

export function createTelemetryClient(): TelemetryClient {
  if (websocketUrl) {
    let socket: WebSocket | undefined;
    let freshnessTimer: number | undefined;
    return {
      mode: "websocket",
      start(onVehicles, onState) {
        onState("connecting");
        socket = new WebSocket(websocketUrl);
        const startFreshnessTimer = () => {
          if (freshnessTimer !== undefined) window.clearTimeout(freshnessTimer);
          freshnessTimer = window.setTimeout(() => onState("offline"), 15_000);
        };
        const markOffline = () => {
          if (freshnessTimer !== undefined) window.clearTimeout(freshnessTimer);
          onState("offline");
        };
        socket.addEventListener("open", startFreshnessTimer);
        socket.addEventListener("message", (event) => {
          try {
            const positions = parseVehicles(JSON.parse(String(event.data)));
            onVehicles(positions);
            onState("live");
            startFreshnessTimer();
          } catch {
            markOffline();
          }
        });
        socket.addEventListener("close", markOffline);
        socket.addEventListener("error", markOffline);
        return () => {
          if (freshnessTimer !== undefined) window.clearTimeout(freshnessTimer);
          socket?.close();
        };
      },
    };
  }

  if (apiBase) {
    let timer: number | undefined;
    let stopped = false;
    let inFlight = false;
    let lastState: ConnectionState = "connecting";
    const readVehicles = async (
      onVehicles: (vehicles: FireVehicle[]) => void,
      onState: (state: ConnectionState) => void,
    ) => {
      if (inFlight) return;
      inFlight = true;
      if (lastState !== "live") {
        lastState = "connecting";
        onState("connecting");
      }
      try {
        const response = await fetch(`${apiBase}/api/v1/vehicles/positions`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok)
          throw new Error(`Vehicle API responded ${response.status}`);
        onVehicles(parseVehicles(await response.json()));
        lastState = "live";
        onState("live");
      } catch {
        lastState = "offline";
        onState("offline");
      } finally {
        inFlight = false;
      }
    };
    return {
      mode: "api",
      start(onVehicles, onState) {
        stopped = false;
        void readVehicles(onVehicles, onState);
        timer = window.setInterval(() => {
          if (!stopped) void readVehicles(onVehicles, onState);
        }, 5_000);
        return () => {
          stopped = true;
          if (timer !== undefined) window.clearInterval(timer);
        };
      },
      refresh: async (onVehicles, onState) => readVehicles(onVehicles, onState),
    };
  }

  return {
    mode: "demo",
    start(onVehicles, onState) {
      onVehicles(demoVehicles);
      onState("demo");
      return () => undefined;
    },
  };
}
