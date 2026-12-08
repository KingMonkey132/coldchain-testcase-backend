import { store } from '../../infrastructure/database/store.js';

export const workOrderRepository = {
  findAll({ status, priority, assignedTo, deviceId, escalated } = {}) {
    return store.workOrders
      .filter((wo) => {
        if (status && wo.status !== status) return false;
        if (priority && wo.priority !== priority) return false;
        if (assignedTo && wo.assignedTo !== assignedTo) return false;
        if (deviceId && wo.deviceId !== deviceId) return false;
        if (escalated === 'true' && !wo.isEscalated) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  findById(id) {
    return store.workOrders.find((wo) => wo.id === id) || null;
  },

  create(wo) {
    store.workOrders.unshift(wo);
    return wo;
  },

  update(id, patch) {
    const idx = store.workOrders.findIndex((wo) => wo.id === id);
    if (idx === -1) return null;
    store.workOrders[idx] = {
      ...store.workOrders[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return store.workOrders[idx];
  },

  addActivity(activity) {
    store.woActivities.push(activity);
    return activity;
  },

  findActivitiesByWorkOrderId(workOrderId) {
    return store.woActivities
      .filter((a) => a.workOrderId === workOrderId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  nextSequence() {
    return store.workOrders.length + 1;
  },
};
