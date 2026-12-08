import { v4 as uuidv4 } from 'uuid';
import { DEVICE_STATUS, EVENTS } from '../../config/constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { eventBus } from '../../shared/messaging/eventBus.js';
import { sseBroker } from '../../shared/sse/sseBroker.js';
import { deviceRepository } from '../devices/device.repository.js';
import { telemetryRepository } from './telemetry.repository.js';

export const telemetryService = {
  ingest(payload) {
    const device =
      deviceRepository.findById(payload.deviceId) ||
      deviceRepository.findBySerialNo(payload.deviceId);

    if (!device) {
      throw AppError.notFound(`Device '${payload.deviceId}' not found.`);
    }

    const normalizedTs = new Date(payload.ts || Date.now()).toISOString();
    if (telemetryRepository.exists(device.id, normalizedTs)) {
      return {
        deduplicated: true,
        record: null,
        message: `Duplicate telemetry ignored for device '${device.id}' at '${normalizedTs}'.`,
      };
    }

    const record = {
      id: `tel-${uuidv4().slice(0, 8)}`,
      deviceId: device.id,
      serialNo: device.serialNo,
      ts: normalizedTs,
      tempC: Number(payload.tempC.toFixed(2)),
      humidityPct:
        payload.humidityPct !== undefined ? Number(payload.humidityPct.toFixed(1)) : device.lastHumidityPct,
      batteryPct: Math.round(payload.batteryPct),
      lat: payload.lat ?? device.lat,
      lng: payload.lng ?? device.lng,
      signalRssi: payload.signalRssi ?? -72,
    };

    telemetryRepository.insert(record);

    deviceRepository.update(device.id, {
      status: DEVICE_STATUS.ACTIVE,
      lastTempC: record.tempC,
      lastHumidityPct: record.humidityPct,
      lastBatteryPct: record.batteryPct,
      lastSeenAt: record.ts,
      lat: record.lat,
      lng: record.lng,
    });

    eventBus.publish(EVENTS.TELEMETRY_RECEIVED, {
      device: deviceRepository.findById(device.id),
      telemetry: record,
    });

    sseBroker.broadcast('telemetry', record, device.id);

    return {
      deduplicated: false,
      record,
    };
  },

  getDeviceTelemetry(deviceId, query) {
    const device = deviceRepository.findById(deviceId);
    if (!device) {
      throw AppError.notFound(`Device '${deviceId}' not found.`);
    }
    return telemetryRepository.findByDeviceId(deviceId, query);
  },
};
