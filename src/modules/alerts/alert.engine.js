import {
  ALERT_SEVERITY,
  ALERT_TYPE,
  BATTERY_LOW_THRESHOLD,
  DEVICE_STATUS,
  EVENTS,
  OFFLINE_THRESHOLD_MS,
} from '../../config/constants.js';
import { eventBus } from '../../shared/messaging/eventBus.js';
import { store } from '../../infrastructure/database/store.js';
import { deviceRepository } from '../devices/device.repository.js';
import { alertService } from './alert.service.js';

let initialized = false;

/**
 * Evaluates a single telemetry reading against product threshold rules.
 */
export function evaluateTelemetry(device, telemetry) {
  const rule = deviceRepository.findThresholdByProductId(device.productId);
  if (!rule || !rule.isActive) return [];

  const triggered = [];

  if (telemetry.tempC > rule.tempMaxC) {
    triggered.push(
      alertService.createAlertIfNotDuplicate({
        deviceId: device.id,
        deviceSerialNo: device.serialNo,
        ruleId: rule.id,
        type: ALERT_TYPE.TEMP_HIGH,
        severity: rule.severity || ALERT_SEVERITY.CRITICAL,
        message: `Suhu ${device.serialNo} (${telemetry.tempC}°C) melebihi batas maksimum ${rule.productName} (${rule.tempMaxC}°C)`,
        observedVal: telemetry.tempC,
        thresholdVal: rule.tempMaxC,
      })
    );
  } else if (telemetry.tempC < rule.tempMinC) {
    triggered.push(
      alertService.createAlertIfNotDuplicate({
        deviceId: device.id,
        deviceSerialNo: device.serialNo,
        ruleId: rule.id,
        type: ALERT_TYPE.TEMP_LOW,
        severity: rule.severity || ALERT_SEVERITY.CRITICAL,
        message: `Suhu ${device.serialNo} (${telemetry.tempC}°C) di bawah batas minimum ${rule.productName} (${rule.tempMinC}°C)`,
        observedVal: telemetry.tempC,
        thresholdVal: rule.tempMinC,
      })
    );
  }

  const minBat = rule.batteryMinPct ?? BATTERY_LOW_THRESHOLD;
  if (telemetry.batteryPct < minBat) {
    triggered.push(
      alertService.createAlertIfNotDuplicate({
        deviceId: device.id,
        deviceSerialNo: device.serialNo,
        ruleId: rule.id,
        type: ALERT_TYPE.BATTERY_LOW,
        severity: ALERT_SEVERITY.WARNING,
        message: `Baterai ${device.serialNo} rendah (${telemetry.batteryPct}% < ${minBat}%)`,
        observedVal: telemetry.batteryPct,
        thresholdVal: minBat,
      })
    );
  }

  return triggered;
}

/**
 * Scans all devices for offline condition (> 10 mins without heartbeat).
 */
export function scanOfflineDevices() {
  const now = Date.now();
  const alerts = [];
  for (const device of store.devices) {
    if (!device.lastSeenAt) continue;
    const elapsedMs = now - new Date(device.lastSeenAt).getTime();
    if (elapsedMs > OFFLINE_THRESHOLD_MS) {
      if (device.status !== DEVICE_STATUS.OFFLINE) {
        deviceRepository.update(device.id, { status: DEVICE_STATUS.OFFLINE });
      }
      const rule = deviceRepository.findThresholdByProductId(device.productId);
      const mins = Math.round(elapsedMs / 60000);
      alerts.push(
        alertService.createAlertIfNotDuplicate({
          deviceId: device.id,
          deviceSerialNo: device.serialNo,
          ruleId: rule?.id || null,
          type: ALERT_TYPE.DEVICE_OFFLINE,
          severity: ALERT_SEVERITY.WARNING,
          message: `Perangkat ${device.serialNo} offline lebih dari 10 menit (terakhir terlihat ${mins} menit lalu)`,
          observedVal: mins,
          thresholdVal: 10,
        })
      );
    }
  }
  return alerts;
}

export function initAlertEngine() {
  if (initialized) return;
  initialized = true;

  eventBus.subscribe(EVENTS.TELEMETRY_RECEIVED, (envelope) => {
    const { device, telemetry } = envelope.data;
    evaluateTelemetry(device, telemetry);
  });
}
