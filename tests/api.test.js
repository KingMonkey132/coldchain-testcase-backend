import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { store } from '../src/infrastructure/database/store.js';
import { clearIdempotencyCache } from '../src/shared/middlewares/idempotencyMiddleware.js';

let server;
let baseUrl;

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('json') ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

describe('CryoGuard Cold Chain Backend API', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    store.reset();
    clearIdempotencyCache();
  });

  it('GET /health returns ok status', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('POST /api/v1/telemetry ingests reading, deduplicates deviceId+ts, and validates with RFC 7807', async () => {
    const ts = new Date().toISOString();
    const payload = {
      deviceId: 'dev-0519',
      ts,
      tempC: 4.8,
      humidityPct: 53,
      batteryPct: 87,
    };

    const first = await request('/api/v1/telemetry', { method: 'POST', body: payload });
    assert.equal(first.status, 202);
    assert.equal(first.data.meta.deduplicated, false);
    assert.equal(first.data.data.tempC, 4.8);

    // Duplicate deviceId + ts should be ignored gracefully
    const dup = await request('/api/v1/telemetry', { method: 'POST', body: payload });
    assert.equal(dup.status, 200);
    assert.equal(dup.data.meta.deduplicated, true);

    // Invalid payload -> RFC 7807 422
    const invalid = await request('/api/v1/telemetry', {
      method: 'POST',
      body: { deviceId: 'dev-0519', tempC: 999, batteryPct: -5 },
    });
    assert.equal(invalid.status, 422);
    assert.equal(invalid.data.title, 'Unprocessable Entity');
    assert.ok(Array.isArray(invalid.data.errors));
  });

  it('Alert Engine triggers TEMP_HIGH and BATTERY_LOW on telemetry.received and deduplicates active alerts', async () => {
    const ts1 = new Date().toISOString();
    await request('/api/v1/telemetry', {
      method: 'POST',
      body: {
        deviceId: 'dev-0519', // Vaksin BioFarma (2.0 - 8.0 C)
        ts: ts1,
        tempC: 11.4,
        batteryPct: 12,
      },
    });

    const alertsRes1 = await request('/api/v1/alerts?deviceId=dev-0519&status=OPEN');
    assert.equal(alertsRes1.status, 200);
    const types = alertsRes1.data.data.map((a) => a.type);
    assert.ok(types.includes('TEMP_HIGH'));
    assert.ok(types.includes('BATTERY_LOW'));
    const countAfterFirst = alertsRes1.data.data.length;

    // Second excursion reading should NOT create duplicate OPEN alerts
    const ts2 = new Date(Date.now() + 5000).toISOString();
    await request('/api/v1/telemetry', {
      method: 'POST',
      body: {
        deviceId: 'dev-0519',
        ts: ts2,
        tempC: 12.1,
        batteryPct: 11,
      },
    });

    const alertsRes2 = await request('/api/v1/alerts?deviceId=dev-0519&status=OPEN');
    assert.equal(alertsRes2.data.data.length, countAfterFirst);
  });

  it('POST /api/v1/devices registers a new device and rejects duplicate serialNo with 409 Conflict', async () => {
    const newDevice = {
      serialNo: 'BX-9999',
      name: 'Coolbox Vaksin #9999',
      type: 'COOLBOX',
      productId: 'prod-vaksin',
      routeCode: 'JKT-BDG',
      locationLabel: 'Hub Jakarta Timur',
    };

    const created = await request('/api/v1/devices', {
      method: 'POST',
      body: newDevice,
      headers: { 'X-Demo-Role': 'ADMIN' },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.data.serialNo, 'BX-9999');

    // Duplicate serialNo -> 409 RFC 7807
    const dup = await request('/api/v1/devices', {
      method: 'POST',
      body: newDevice,
      headers: { 'X-Demo-Role': 'ADMIN' },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.title, 'Conflict');

    // RBAC check: PETUGAS cannot create device -> 403
    const forbidden = await request('/api/v1/devices', {
      method: 'POST',
      body: { ...newDevice, serialNo: 'BX-8888' },
      headers: { 'X-Demo-Role': 'PETUGAS' },
    });
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.data.title, 'Forbidden');
  });

  it('Work Order lifecycle: create -> assign -> SLA escalation -> evidence -> activities', async () => {
    const pastSla = new Date(Date.now() - 3600 * 1000).toISOString();
    const created = await request('/api/v1/work-orders', {
      method: 'POST',
      body: {
        deviceId: 'dev-0042',
        title: 'Ganti PCM Coolbox BX-0042',
        priority: 'CRITICAL',
        slaDueAt: pastSla,
      },
      headers: { 'X-Demo-Role': 'OPERATOR' },
    });
    assert.equal(created.status, 201);
    const woId = created.data.data.id;
    assert.equal(created.data.data.isEscalated, true);

    const updated = await request(`/api/v1/work-orders/${woId}`, {
      method: 'PATCH',
      body: {
        assignedTo: 'usr-pet-01',
        status: 'IN_PROGRESS',
        note: 'Teknisi dalam perjalanan',
      },
      headers: { 'X-Demo-Role': 'SUPERVISOR' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.data.status, 'IN_PROGRESS');
    assert.equal(updated.data.data.assignedTo, 'usr-pet-01');

    const ev = await request(`/api/v1/work-orders/${woId}/evidence`, {
      method: 'POST',
      body: {
        note: 'PCM diganti, suhu turun ke 5.1C',
        evidenceUrl: 'https://storage.cryoguard.id/evidence/test.jpg',
      },
      headers: { 'X-Demo-Role': 'PETUGAS' },
    });
    assert.equal(ev.status, 201);

    const acts = await request(`/api/v1/work-orders/${woId}/activities`);
    assert.equal(acts.status, 200);
    assert.equal(acts.data.data.length, 3);
  });

  it('GET /api/v1/reports/summary and export CSV/JSON work properly', async () => {
    const summary = await request('/api/v1/reports/summary');
    assert.equal(summary.status, 200);
    assert.ok(summary.data.data.kpi.totalDevices >= 12);

    const csv = await request('/api/v1/reports/export?format=csv');
    assert.equal(csv.status, 200);
    assert.ok(csv.data.includes('serialNo'));
    assert.ok(csv.data.includes('BX-0042'));
  });
});
