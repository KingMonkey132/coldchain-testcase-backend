import { DEVICE_STATUS } from '../../config/constants.js';
import { store } from '../../infrastructure/database/store.js';
import { telemetryService } from './telemetry.service.js';

let timer = null;

/**
 * Background IoT Telemetry Simulator emitting realistic readings every intervalMs
 * so the live dashboard & SSE stream update in real time.
 */
export function startTelemetrySimulator(intervalMs = 5000) {
  if (timer) return;

  timer = setInterval(() => {
    const activeDevices = store.devices.filter(
      (d) => d.status === DEVICE_STATUS.ACTIVE
    );
    if (activeDevices.length === 0) return;

    // Pick 2 devices per tick for realistic continuous stream
    for (let i = 0; i < 2; i++) {
      const dev = activeDevices[Math.floor(Math.random() * activeDevices.length)];
      const delta = (Math.random() - 0.48) * 0.4;
      const nextTemp = Number(((dev.lastTempC ?? 4.0) + delta).toFixed(2));
      const nextHumidity = Number(
        Math.min(90, Math.max(25, (dev.lastHumidityPct ?? 55) + (Math.random() - 0.5) * 1.2)).toFixed(1)
      );
      const nextBattery = Math.max(5, Math.min(100, dev.lastBatteryPct ?? 80));

      try {
        telemetryService.ingest({
          deviceId: dev.id,
          ts: new Date().toISOString(),
          tempC: nextTemp,
          humidityPct: nextHumidity,
          batteryPct: nextBattery,
          lat: dev.lat,
          lng: dev.lng,
          signalRssi: -65 - Math.floor(Math.random() * 18),
        });
      } catch {
        // Ignore transient simulator errors
      }
    }
  }, intervalMs);

  timer.unref?.();
}

export function stopTelemetrySimulator() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
