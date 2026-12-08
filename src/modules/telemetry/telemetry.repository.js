import { store } from '../../infrastructure/database/store.js';

export const telemetryRepository = {
  exists(deviceId, ts) {
    return store.telemetryIndex.has(`${deviceId}::${ts}`);
  },

  insert(record) {
    store.telemetry.push(record);
    store.telemetryIndex.add(`${record.deviceId}::${record.ts}`);
    // Keep memory bounded for long-running simulator (max 15,000 records)
    if (store.telemetry.length > 15000) {
      const removed = store.telemetry.shift();
      if (removed) {
        store.telemetryIndex.delete(`${removed.deviceId}::${removed.ts}`);
      }
    }
    return record;
  },

  findByDeviceId(deviceId, { from, to, limit = 100 } = {}) {
    let rows = store.telemetry.filter((t) => t.deviceId === deviceId);
    if (from) {
      const fromMs = new Date(from).getTime();
      rows = rows.filter((t) => new Date(t.ts).getTime() >= fromMs);
    }
    if (to) {
      const toMs = new Date(to).getTime();
      rows = rows.filter((t) => new Date(t.ts).getTime() <= toMs);
    }
    rows.sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
    if (limit) {
      return rows.slice(-Number(limit));
    }
    return rows;
  },
};
