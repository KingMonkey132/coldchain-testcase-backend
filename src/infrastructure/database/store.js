import { v4 as uuidv4 } from 'uuid';
import { createSeedData } from './seedData.js';

/**
 * In-memory relational store seeded with realistic Indonesian cold-chain data.
 * Designed behind repository interfaces so PostgreSQL can be swapped in seamlessly.
 */
class DataStore {
  constructor() {
    this.reset();
  }

  reset() {
    const seed = createSeedData();
    this.users = seed.users;
    this.products = seed.products;
    this.thresholds = seed.thresholds;
    this.devices = seed.devices;
    this.telemetry = seed.telemetry;
    this.alerts = seed.alerts;
    this.workOrders = seed.workOrders;
    this.woActivities = seed.woActivities;
    this.auditLogs = seed.auditLogs;
    this.telemetryIndex = new Set(
      this.telemetry.map((t) => `${t.deviceId}::${t.ts}`)
    );
  }

  recordAudit({ actor, action, entityType, entityId, beforeState = null, afterState = null }) {
    const entry = {
      id: `aud-${uuidv4().slice(0, 8)}`,
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'SYSTEM',
      action,
      entityType,
      entityId,
      beforeState,
      afterState,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(entry);
    return entry;
  }
}

export const store = new DataStore();
