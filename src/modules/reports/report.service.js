import { ALERT_STATUS, DEVICE_STATUS, WORK_ORDER_STATUS } from '../../config/constants.js';
import { store } from '../../infrastructure/database/store.js';
import { eventBus } from '../../shared/messaging/eventBus.js';
import { sseBroker } from '../../shared/sse/sseBroker.js';
import { deviceService } from '../devices/device.service.js';

export const reportService = {
  getSummary() {
    const devices = deviceService.listDevices();
    const totalDevices = devices.length;
    const activeDevices = devices.filter((d) => d.status === DEVICE_STATUS.ACTIVE).length;
    const offlineDevices = devices.filter((d) => d.status === DEVICE_STATUS.OFFLINE).length;
    const excursionDevices = devices.filter((d) => d.healthState === 'EXCURSION').length;
    const lowBatteryDevices = devices.filter((d) => d.healthState === 'LOW_BATTERY').length;

    const compliantCount = devices.filter((d) => d.healthState === 'NORMAL').length;
    const compliancePct =
      totalDevices > 0 ? Number(((compliantCount / totalDevices) * 100).toFixed(1)) : 100;

    const openAlerts = store.alerts.filter((a) => a.status === ALERT_STATUS.OPEN).length;
    const ackAlerts = store.alerts.filter((a) => a.status === ALERT_STATUS.ACK).length;
    const closedAlerts = store.alerts.filter((a) => a.status === ALERT_STATUS.CLOSED).length;

    const totalWorkOrders = store.workOrders.length;
    const openWorkOrders = store.workOrders.filter(
      (wo) => wo.status !== WORK_ORDER_STATUS.DONE
    ).length;
    const doneWorkOrders = store.workOrders.filter(
      (wo) => wo.status === WORK_ORDER_STATUS.DONE
    ).length;
    const escalatedWorkOrders = store.workOrders.filter((wo) => wo.isEscalated).length;

    // Route breakdown
    const byRoute = {};
    for (const d of devices) {
      if (!byRoute[d.routeCode]) {
        byRoute[d.routeCode] = { routeCode: d.routeCode, total: 0, normal: 0, excursion: 0, offline: 0 };
      }
      byRoute[d.routeCode].total += 1;
      if (d.healthState === 'NORMAL') byRoute[d.routeCode].normal += 1;
      if (d.healthState === 'EXCURSION') byRoute[d.routeCode].excursion += 1;
      if (d.healthState === 'OFFLINE') byRoute[d.routeCode].offline += 1;
    }

    return {
      generatedAt: new Date().toISOString(),
      kpi: {
        totalDevices,
        activeDevices,
        offlineDevices,
        excursionDevices,
        lowBatteryDevices,
        compliancePct,
        openAlerts,
        ackAlerts,
        closedAlerts,
        totalWorkOrders,
        openWorkOrders,
        doneWorkOrders,
        escalatedWorkOrders,
      },
      routes: Object.values(byRoute),
      telemetryCount: store.telemetry.length,
      realtime: {
        sseClients: sseBroker.getClientCount(),
        eventBus: eventBus.getMetrics(),
      },
    };
  },

  exportReport(format = 'json') {
    const devices = deviceService.listDevices();
    const rows = devices.map((d) => ({
      deviceId: d.id,
      serialNo: d.serialNo,
      name: d.name,
      product: d.product?.name || '',
      routeCode: d.routeCode,
      location: d.locationLabel,
      status: d.status,
      healthState: d.healthState,
      lastTempC: d.lastTempC,
      tempMinC: d.threshold?.tempMinC ?? '',
      tempMaxC: d.threshold?.tempMaxC ?? '',
      lastBatteryPct: d.lastBatteryPct,
      activeAlerts: d.activeAlertCount,
      lastSeenAt: d.lastSeenAt,
    }));

    if (format === 'csv') {
      const headers = Object.keys(rows[0] || {});
      const escapeCsv = (val) => {
        const s = String(val ?? '');
        return s.includes(',') || s.includes('"') || s.includes('\n')
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      };
      const lines = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
      ];
      return {
        contentType: 'text/csv; charset=utf-8',
        filename: `cryoguard-report-${new Date().toISOString().slice(0, 10)}.csv`,
        body: lines.join('\n'),
      };
    }

    return {
      contentType: 'application/json; charset=utf-8',
      filename: `cryoguard-report-${new Date().toISOString().slice(0, 10)}.json`,
      body: JSON.stringify(
        {
          summary: this.getSummary(),
          devices: rows,
          alerts: store.alerts,
          workOrders: store.workOrders,
        },
        null,
        2
      ),
    };
  },
};
