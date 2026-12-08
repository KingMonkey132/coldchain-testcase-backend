import { deviceService } from './device.service.js';

export const deviceController = {
  listDevices(req, res, next) {
    try {
      const devices = deviceService.listDevices({
        status: req.query.status,
        routeCode: req.query.routeCode,
        productId: req.query.productId,
        search: req.query.search,
      });
      res.status(200).json({ data: devices, meta: { total: devices.length } });
    } catch (err) {
      next(err);
    }
  },

  getDevice(req, res, next) {
    try {
      const device = deviceService.getDeviceById(req.params.id);
      res.status(200).json({ data: device });
    } catch (err) {
      next(err);
    }
  },

  createDevice(req, res, next) {
    try {
      const device = deviceService.createDevice(req.body, req.user);
      res.status(201).json({ data: device });
    } catch (err) {
      next(err);
    }
  },

  listProducts(_req, res, next) {
    try {
      const products = deviceService.listProducts();
      res.status(200).json({ data: products, meta: { total: products.length } });
    } catch (err) {
      next(err);
    }
  },

  listThresholds(_req, res, next) {
    try {
      const thresholds = deviceService.listThresholds();
      res.status(200).json({ data: thresholds, meta: { total: thresholds.length } });
    } catch (err) {
      next(err);
    }
  },

  updateThreshold(req, res, next) {
    try {
      const updated = deviceService.updateThreshold(req.params.id, req.body, req.user);
      res.status(200).json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
};
