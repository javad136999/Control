-- طرح اولیهٔ داده برای بازبینی قبل از بهره‌برداری؛ این migration هنوز اجرا نشده است.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE vehicle_status AS ENUM ('available', 'responding', 'on_scene');
CREATE TYPE incident_priority AS ENUM ('normal', 'high', 'critical');
CREATE TYPE incident_status AS ENUM ('active', 'acknowledged', 'resolved');

CREATE TABLE fleet_vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  callsign text NOT NULL UNIQUE,
  vehicle_type text NOT NULL,
  status vehicle_status NOT NULL DEFAULT 'available',
  is_active boolean NOT NULL DEFAULT true,
  device_key_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE vehicle_positions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id uuid NOT NULL REFERENCES fleet_vehicles(id) ON DELETE RESTRICT,
  recorded_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  position geography(Point, 4326) NOT NULL,
  heading_degrees numeric(6,2) CHECK (heading_degrees >= 0 AND heading_degrees < 360),
  speed_kmh numeric(7,2) CHECK (speed_kmh >= 0),
  status vehicle_status NOT NULL,
  sequence_number bigint,
  source text NOT NULL DEFAULT 'gps',
  UNIQUE (vehicle_id, sequence_number)
);
CREATE INDEX vehicle_positions_latest_idx ON vehicle_positions(vehicle_id, recorded_at DESC);
CREATE INDEX vehicle_positions_geography_idx ON vehicle_positions USING gist(position);

CREATE TABLE incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  priority incident_priority NOT NULL DEFAULT 'normal',
  status incident_status NOT NULL DEFAULT 'active',
  location geography(Point, 4326),
  reported_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE INDEX incidents_status_time_idx ON incidents(status, reported_at DESC);

CREATE TABLE telemetry_ingest_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_key_id text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  payload_digest bytea NOT NULL,
  accepted boolean NOT NULL,
  rejection_code text,
  UNIQUE (device_key_id, payload_digest)
);

-- Production follow-up: define partition/retention/archive policy and application-role grants.
-- Never grant public/anonymous access to device credentials or full location history.
