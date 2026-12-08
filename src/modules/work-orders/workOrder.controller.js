import { workOrderService } from './workOrder.service.js';

export const workOrderController = {
  list(req, res, next) {
    try {
      const workOrders = workOrderService.listWorkOrders({
        status: req.query.status,
        priority: req.query.priority,
        assignedTo: req.query.assignedTo,
        deviceId: req.query.deviceId,
        escalated: req.query.escalated,
      });
      res.status(200).json({ data: workOrders, meta: { total: workOrders.length } });
    } catch (err) {
      next(err);
    }
  },

  create(req, res, next) {
    try {
      const wo = workOrderService.createWorkOrder(req.body, req.user);
      res.status(201).json({ data: wo });
    } catch (err) {
      next(err);
    }
  },

  update(req, res, next) {
    try {
      const wo = workOrderService.updateWorkOrder(req.params.id, req.body, req.user);
      res.status(200).json({ data: wo });
    } catch (err) {
      next(err);
    }
  },

  addEvidence(req, res, next) {
    try {
      const activity = workOrderService.addEvidence(req.params.id, req.body, req.user);
      res.status(201).json({ data: activity });
    } catch (err) {
      next(err);
    }
  },

  listActivities(req, res, next) {
    try {
      const activities = workOrderService.listActivities(req.params.id);
      res.status(200).json({ data: activities, meta: { total: activities.length } });
    } catch (err) {
      next(err);
    }
  },
};
