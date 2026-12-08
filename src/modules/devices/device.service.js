import { v4 as uuidv4 } from 'uuid';
import { DEVICE_STATUS } from '../../config/constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { store } from '../../infrastructure/database/store.js';
import { deviceRepository } from './device.repository.js';

function enrichDevice(device) {
  const product = deviceRepository.findProductById(device.productId);
  const threshold = deviceRepository.findThresholdByProductId(device.productId);
  const activeAlerts = store.alerts.filter(
    (a) => a.deviceId === device.id && a.status !== 'CLOSED'
  );

  let healthState = 'NORMAL';
  if (device.status === DEVICE_STATUS.OFFLINE) {
    healthState = 'OFFLINE';
  } else if (
    threshold &&
    device.lastTempC !== null &&
    (device.lastTempC > threshold.tempMaxC || device.lastTempC < threshold.tempMinC)
  ) {
    healthState = 'EXCURSION';
  } else if (device.lastBatteryPct !== null && device.lastBatteryPct < 20) {
    healthState = 'LOW_BATTERY';
  }

  return {
    ...device,
    product: product
      ? {
          id: product.id,
          code: product.code,
          name: product.name,
          category: product.category,
          tempMinC: product.tempMinC,
          tempMaxC: product.tempMaxC,
        }
      : null,
    threshold: threshold
      ? {
          id: threshold.id,
          tempMinC: threshold.tempMinC,
          tempMaxC: threshold.tempMaxC,
          batteryMinPct: threshold.batteryMinPct,
        }
      : null,
    healthState,
    activeAlertCount: activeAlerts.length,
  };
}

export const deviceService = {
  listDevices(filter) {
    return deviceRepository.findAll(filter).map(enrichDevice);
  },

  getDeviceById(id) {
    const device = deviceRepository.findById(id);
    if (!device) {
      throw AppError.notFound(`Device '${id}' not found.`);
    }
    return enrichDevice(device);
  },

  createDevice(payload, actor) {
    const duplicate = deviceRepository.findBySerialNo(payload.serialNo);
    if (duplicate) {
      throw AppError.conflict(
        `Device with serialNo '${payload.serialNo}' already exists.`
      );
    }

    const product = deviceRepository.findProductById(payload.productId);
    if (!product) {
      throw AppError.unprocessable(`Product '${payload.productId}' does not exist.`);
    }

    const device = {
      id: `dev-${uuidv4().slice(0, 8)}`,
      serialNo: payload.serialNo.trim().toUpperCase(),
      name: payload.name,
      type: payload.type,
      productId: payload.productId,
      routeCode: payload.routeCode,
      locationLabel: payload.locationLabel,
      status: DEVICE_STATUS.ACTIVE,
      firmwareVersion: payload.firmwareVersion || 'v2.5.0',
      lastTempC: Number(((product.tempMinC + product.tempMaxC) / 2).toFixed(2)),
      lastHumidityPct: 55,
      lastBatteryPct: 100,
      lastSeenAt: new Date().toISOString(),
      lat: payload.lat ?? -6.2,
      lng: payload.lng ?? 106.8166,
      createdAt: new Date().toISOString(),
    };

    deviceRepository.create(device);
    store.recordAudit({
      actor,
      action: 'DEVICE_REGISTERED',
      entityType: 'device',
      entityId: device.id,
      afterState: device,
    });

    return enrichDevice(device);
  },

  listProducts() {
    return deviceRepository.findAllProducts();
  },

  listThresholds() {
    return deviceRepository.findAllThresholds();
  },

  updateThreshold(id, patch, actor) {
    const existing = deviceRepository.findThresholdById(id);
    if (!existing) {
      throw AppError.notFound(`Threshold rule '${id}' not found.`);
    }

    const nextMin = patch.tempMinC ?? existing.tempMinC;
    const nextMax = patch.tempMaxC ?? existing.tempMaxC;
    if (nextMin >= nextMax) {
      throw AppError.unprocessable('tempMinC must be strictly less than tempMaxC.');
    }

    const beforeState = { ...existing };
    const updated = deviceRepository.updateThreshold(id, patch);

    // Sync product nominal range if temp bounds changed
    const product = deviceRepository.findProductById(existing.productId);
    if (product) {
      product.tempMinC = updated.tempMinC;
      product.tempMaxC = updated.tempMaxC;
    }

    store.recordAudit({
      actor,
      action: 'THRESHOLD_UPDATED',
      entityType: 'threshold_rule',
      entityId: id,
      beforeState,
      afterState: updated,
    });

    return updated;
  },
};
