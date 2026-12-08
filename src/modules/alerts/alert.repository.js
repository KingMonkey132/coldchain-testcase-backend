import { ALERT_STATUS } from '../../config/constants.js';
import { store } from '../../infrastructure/database/store.js';

export const alertRepository = {
  findAll({ status, severity, deviceId, type } = {}) {
    return store.alerts
      .filter((a) => {
        if (status && a.status !== status) return false;
        if (severity && a.severity !== severity) return false;
        if (deviceId && a.deviceId !== deviceId) return false;
        if (type && a.type !== type) return false;
        return true;
      })
      .sort((a, b) => new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime());
  },

  findById(id) {
    return store.alerts.find((a) => a.id === id) || null;
  },

  findActiveDuplicate(deviceId, ruleId, type) {
    return (
      store.alerts.find(
        (a) =>
          a.deviceId === deviceId &&
          a.ruleId === ruleId &&
          a.type === type &&
          a.status !== ALERT_STATUS.CLOSED
      ) || null
    );
  },

  create(alert) {
    store.alerts.unshift(alert);
    return alert;
  },

  update(id, patch) {
    const idx = store.alerts.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    store.alerts[idx] = { ...store.alerts[idx], ...patch };
    return store.alerts[idx];
  },
};
