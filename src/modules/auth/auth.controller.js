import { authService } from './auth.service.js';

export const authController = {
  login(req, res, next) {
    try {
      const result = authService.login(req.body);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  },

  listUsers(req, res, next) {
    try {
      const users = authService.listUsers({ role: req.query.role });
      res.status(200).json({ data: users, meta: { total: users.length } });
    } catch (err) {
      next(err);
    }
  },

  createUser(req, res, next) {
    try {
      const user = authService.createUser(req.body, req.user);
      res.status(201).json({ data: user });
    } catch (err) {
      next(err);
    }
  },

  updateUser(req, res, next) {
    try {
      const user = authService.updateUser(req.params.id, req.body, req.user);
      res.status(200).json({ data: user });
    } catch (err) {
      next(err);
    }
  },

  listAuditLogs(req, res, next) {
    try {
      const logs = authService.listAuditLogs({
        entityType: req.query.entityType,
        limit: req.query.limit || 100,
      });
      res.status(200).json({ data: logs, meta: { total: logs.length } });
    } catch (err) {
      next(err);
    }
  },
};
