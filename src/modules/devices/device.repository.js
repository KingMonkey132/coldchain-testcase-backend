import { store } from '../../infrastructure/database/store.js';

export const deviceRepository = {
  findAll({ status, routeCode, productId, search } = {}) {
    return store.devices.filter((d) => {
      if (status && d.status !== status) return false;
      if (routeCode && d.routeCode !== routeCode) return false;
      if (productId && d.productId !== productId) return false;
      if (search) {
        const q = search.toLowerCase();
        const hit =
          d.serialNo.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.locationLabel.toLowerCase().includes(q) ||
          d.routeCode.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  },

  findById(id) {
    return store.devices.find((d) => d.id === id) || null;
  },

  findBySerialNo(serialNo) {
    return (
      store.devices.find(
        (d) => d.serialNo.toLowerCase() === serialNo.toLowerCase()
      ) || null
    );
  },

  create(device) {
    store.devices.push(device);
    return device;
  },

  update(id, patch) {
    const idx = store.devices.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    store.devices[idx] = { ...store.devices[idx], ...patch };
    return store.devices[idx];
  },

  findAllProducts() {
    return store.products;
  },

  findProductById(id) {
    return store.products.find((p) => p.id === id) || null;
  },

  findAllThresholds() {
    return store.thresholds;
  },

  findThresholdById(id) {
    return store.thresholds.find((t) => t.id === id) || null;
  },

  findThresholdByProductId(productId) {
    return store.thresholds.find((t) => t.productId === productId && t.isActive) || null;
  },

  updateThreshold(id, patch) {
    const idx = store.thresholds.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    store.thresholds[idx] = {
      ...store.thresholds[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return store.thresholds[idx];
  },
};
