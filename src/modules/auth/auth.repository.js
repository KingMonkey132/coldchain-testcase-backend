import { store } from '../../infrastructure/database/store.js';

export const authRepository = {
  findByEmail(email) {
    return store.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  findById(id) {
    return store.users.find((u) => u.id === id) || null;
  },

  findAll({ role } = {}) {
    return store.users.filter((u) => (!role ? true : u.role === role));
  },

  create(user) {
    store.users.push(user);
    return user;
  },

  update(id, patch) {
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch };
    return store.users[idx];
  },

  findAuditLogs({ entityType, limit = 100 } = {}) {
    let logs = store.auditLogs;
    if (entityType) {
      logs = logs.filter((l) => l.entityType === entityType);
    }
    return logs.slice(0, Number(limit));
  },
};
