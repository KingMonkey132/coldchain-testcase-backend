import { alertService } from './alert.service.js';

export const alertController = {
  listAlerts(req, res, next) {
    try {
      const alerts = alertService.listAlerts({
        status: req.query.status,
        severity: req.query.severity,
        deviceId: req.query.deviceId,
        type: req.query.type,
      });
      res.status(200).json({ data: alerts, meta: { total: alerts.length } });
    } catch (err) {
      next(err);
    }
  },

  ackAlert(req, res, next) {
    try {
      const alert = alertService.ackAlert(req.params.id, req.user);
      res.status(200).json({ data: alert });
    } catch (err) {
      next(err);
    }
  },

  closeAlert(req, res, next) {
    try {
      const alert = alertService.closeAlert(req.params.id, req.body?.note, req.user);
      res.status(200).json({ data: alert });
    } catch (err) {
      next(err);
    }
  },
};
