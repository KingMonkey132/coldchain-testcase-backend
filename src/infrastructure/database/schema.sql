-- CryoGuard Cold Chain IoT Monitoring System
-- PostgreSQL 16 Schema (Partitioned Telemetry + Full ERD)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(64) PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(32)  NOT NULL CHECK (role IN ('ADMIN', 'OPERATOR', 'SUPERVISOR', 'PETUGAS', 'MANAJEMEN')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product (
  id            VARCHAR(64) PRIMARY KEY,
  code          VARCHAR(32)  NOT NULL UNIQUE,
  name          VARCHAR(150) NOT NULL,
  category      VARCHAR(64)  NOT NULL,
  temp_min_c    NUMERIC(5,2) NOT NULL,
  temp_max_c    NUMERIC(5,2) NOT NULL,
  humidity_min  NUMERIC(5,2) DEFAULT 30.00,
  humidity_max  NUMERIC(5,2) DEFAULT 80.00,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS device (
  id                VARCHAR(64) PRIMARY KEY,
  serial_no         VARCHAR(64)  NOT NULL UNIQUE,
  name              VARCHAR(120) NOT NULL,
  type              VARCHAR(32)  NOT NULL CHECK (type IN ('COOLBOX', 'PALLET', 'REEFER_TRUCK', 'COLD_ROOM')),
  product_id        VARCHAR(64)  NOT NULL REFERENCES product(id),
  route_code        VARCHAR(32)  NOT NULL,
  location_label    VARCHAR(150) NOT NULL,
  status            VARCHAR(32)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'OFFLINE', 'MAINTENANCE')),
  firmware_version  VARCHAR(32)  NOT NULL DEFAULT 'v2.4.1',
  last_temp_c       NUMERIC(5,2),
  last_humidity_pct NUMERIC(5,2),
  last_battery_pct  INTEGER,
  last_seen_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_device_product ON device(product_id);
CREATE INDEX IF NOT EXISTS idx_device_route ON device(route_code);
CREATE INDEX IF NOT EXISTS idx_device_status ON device(status);

-- Partitioned Telemetry Table (by month on ts)
CREATE TABLE IF NOT EXISTS telemetry (
  id            BIGSERIAL,
  device_id     VARCHAR(64)  NOT NULL REFERENCES device(id),
  ts            TIMESTAMPTZ  NOT NULL,
  temp_c        NUMERIC(5,2) NOT NULL,
  humidity_pct  NUMERIC(5,2),
  battery_pct   INTEGER      NOT NULL CHECK (battery_pct BETWEEN 0 AND 100),
  lat           NUMERIC(9,6),
  lng           NUMERIC(9,6),
  signal_rssi   INTEGER,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (device_id, ts)
) PARTITION BY RANGE (ts);

-- Example monthly partitions
CREATE TABLE IF NOT EXISTS telemetry_2026_11 PARTITION OF telemetry
  FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS telemetry_2026_12 PARTITION OF telemetry
  FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS telemetry_2027_01 PARTITION OF telemetry
  FOR VALUES FROM ('2027-01-01 00:00:00+00') TO ('2027-02-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS threshold_rule (
  id               VARCHAR(64) PRIMARY KEY,
  product_id       VARCHAR(64)  NOT NULL REFERENCES product(id),
  name             VARCHAR(150) NOT NULL,
  temp_min_c       NUMERIC(5,2) NOT NULL,
  temp_max_c       NUMERIC(5,2) NOT NULL,
  battery_min_pct  INTEGER      NOT NULL DEFAULT 20,
  offline_min_mins INTEGER      NOT NULL DEFAULT 10,
  severity         VARCHAR(32)  NOT NULL DEFAULT 'CRITICAL' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert (
  id            VARCHAR(64) PRIMARY KEY,
  device_id     VARCHAR(64)  NOT NULL REFERENCES device(id),
  rule_id       VARCHAR(64)  REFERENCES threshold_rule(id),
  type          VARCHAR(32)  NOT NULL CHECK (type IN ('TEMP_HIGH', 'TEMP_LOW', 'BATTERY_LOW', 'DEVICE_OFFLINE')),
  severity      VARCHAR(32)  NOT NULL CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
  status        VARCHAR(32)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACK', 'CLOSED')),
  message       TEXT         NOT NULL,
  observed_val  NUMERIC(8,2),
  threshold_val NUMERIC(8,2),
  triggered_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  acked_by      VARCHAR(64)  REFERENCES users(id),
  acked_at      TIMESTAMPTZ,
  closed_by     VARCHAR(64)  REFERENCES users(id),
  closed_at     TIMESTAMPTZ,
  close_note    TEXT
);

CREATE INDEX IF NOT EXISTS idx_alert_device_status ON alert(device_id, status);
CREATE INDEX IF NOT EXISTS idx_alert_triggered_at ON alert(triggered_at DESC);

CREATE TABLE IF NOT EXISTS work_order (
  id             VARCHAR(64) PRIMARY KEY,
  wo_number      VARCHAR(32)  NOT NULL UNIQUE,
  alert_id       VARCHAR(64)  REFERENCES alert(id),
  device_id      VARCHAR(64)  NOT NULL REFERENCES device(id),
  title          VARCHAR(200) NOT NULL,
  description    TEXT,
  priority       VARCHAR(32)  NOT NULL DEFAULT 'HIGH' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status         VARCHAR(32)  NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'ASSIGNED', 'IN_PROGRESS', 'DONE')),
  assigned_to    VARCHAR(64)  REFERENCES users(id),
  sla_due_at     TIMESTAMPTZ  NOT NULL,
  is_escalated   BOOLEAN      NOT NULL DEFAULT FALSE,
  created_by     VARCHAR(64)  REFERENCES users(id),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  completed_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_wo_status ON work_order(status);
CREATE INDEX IF NOT EXISTS idx_wo_sla ON work_order(sla_due_at);

CREATE TABLE IF NOT EXISTS wo_activity (
  id            VARCHAR(64) PRIMARY KEY,
  work_order_id VARCHAR(64) NOT NULL REFERENCES work_order(id) ON DELETE CASCADE,
  actor_id      VARCHAR(64) REFERENCES users(id),
  actor_name    VARCHAR(120) NOT NULL,
  action        VARCHAR(64)  NOT NULL,
  note          TEXT,
  evidence_url  TEXT,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id           VARCHAR(64) PRIMARY KEY,
  actor_id     VARCHAR(64)  REFERENCES users(id),
  actor_name   VARCHAR(120) NOT NULL,
  actor_role   VARCHAR(32)  NOT NULL,
  action       VARCHAR(100) NOT NULL,
  entity_type  VARCHAR(64)  NOT NULL,
  entity_id    VARCHAR(64)  NOT NULL,
  before_state JSONB,
  after_state  JSONB,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);
