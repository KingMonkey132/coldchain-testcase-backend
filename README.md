# CryoGuard Cold Chain IoT Monitoring System — Backend API

Standalone Node.js (ESM) + Express backend implementing Clean Code, Segregation of Concerns (`Controller -> Service -> Repository`), Modular Feature Architecture, RFC 7807 Problem Details errors, RBAC, SSE real-time streaming, and an in-process EventBus simulating RabbitMQ topics.

## Quick Start

```bash
npm install
npm start
```

The API runs on `http://localhost:4000` by default with pre-seeded Indonesian cold-chain data and a live IoT telemetry simulator (every 5 seconds).

## Running Tests

```bash
npm test
```

## Architecture

- `src/config/` — Environment configuration and domain constants
- `src/shared/` — RFC 7807 `AppError` & `errorHandler`, JWT + `X-Demo-Role` auth/RBAC, `Idempotency-Key` middleware, `eventBus` (retry + DLQ), `sseBroker`
- `src/infrastructure/database/` — In-memory seeded store + PostgreSQL 16 partitioned `schema.sql`
- `src/modules/` — Feature modules: `auth`, `devices`, `telemetry`, `alerts`, `work-orders`, `reports`

## API Endpoints (`/api/v1`)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service health, SSE clients, EventBus metrics |
| POST | `/api/v1/auth/login` | Login with email/password -> JWT |
| GET/POST/PATCH | `/api/v1/users`, `/api/v1/users/:id` | User management (RBAC) |
| GET | `/api/v1/audit-logs` | Audit trail |
| GET/POST | `/api/v1/devices`, `/api/v1/devices/:id` | Device inventory & registration (409 on duplicate `serialNo`) |
| GET | `/api/v1/products` | Cold-chain product catalog |
| GET/PATCH | `/api/v1/thresholds`, `/api/v1/thresholds/:id` | Threshold rules (audited) |
| POST | `/api/v1/telemetry` | IoT telemetry ingestion (`deviceId + ts` deduplication) |
| GET | `/api/v1/devices/:id/telemetry` | Historical telemetry series |
| GET | `/api/v1/stream/telemetry` | Server-Sent Events (SSE) live stream |
| GET | `/api/v1/alerts` | List alerts |
| PATCH | `/api/v1/alerts/:id/ack` | Acknowledge alert |
| PATCH | `/api/v1/alerts/:id/close` | Close alert with note |
| GET/POST/PATCH | `/api/v1/work-orders`, `/api/v1/work-orders/:id` | Work order lifecycle & SLA escalation |
| POST/GET | `/api/v1/work-orders/:id/evidence`, `/activities` | Field evidence & activity timeline |
| GET | `/api/v1/reports/summary` | Executive KPI summary |
| GET | `/api/v1/reports/export?format=csv\|json` | Export compliance report |
