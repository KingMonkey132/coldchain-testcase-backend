export const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
  SUPERVISOR: 'SUPERVISOR',
  PETUGAS: 'PETUGAS',
  MANAJEMEN: 'MANAJEMEN',
});

export const ALL_ROLES = Object.values(ROLES);

export const DEVICE_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  OFFLINE: 'OFFLINE',
  MAINTENANCE: 'MAINTENANCE',
});

export const ALERT_STATUS = Object.freeze({
  OPEN: 'OPEN',
  ACK: 'ACK',
  CLOSED: 'CLOSED',
});

export const ALERT_SEVERITY = Object.freeze({
  INFO: 'INFO',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
});

export const ALERT_TYPE = Object.freeze({
  TEMP_HIGH: 'TEMP_HIGH',
  TEMP_LOW: 'TEMP_LOW',
  BATTERY_LOW: 'BATTERY_LOW',
  DEVICE_OFFLINE: 'DEVICE_OFFLINE',
});

export const WORK_ORDER_STATUS = Object.freeze({
  NEW: 'NEW',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
});

export const WORK_ORDER_PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
});

export const EVENTS = Object.freeze({
  TELEMETRY_RECEIVED: 'telemetry.received',
  ALERT_TRIGGERED: 'alert.triggered',
  WORKORDER_CREATED: 'workorder.created',
  WORKORDER_UPDATED: 'workorder.updated',
});

export const BATTERY_LOW_THRESHOLD = 20;
export const OFFLINE_THRESHOLD_MS = 10 * 60 * 1000; // 10 minutes
