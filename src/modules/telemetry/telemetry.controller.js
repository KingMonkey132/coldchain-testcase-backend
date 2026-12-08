import { sseBroker } from '../../shared/sse/sseBroker.js';
import { telemetryService } from './telemetry.service.js';

export const telemetryController = {
  ingest(req, res, next) {
    try {
      const result = telemetryService.ingest(req.body);
      const status = result.deduplicated ? 200 : 202;
      res.status(status).json({
        data: result.record,
        meta: {
          deduplicated: result.deduplicated,
          message: result.message || 'Telemetry accepted.',
        },
      });
    } catch (err) {
      next(err);
    }
  },

  getByDevice(req, res, next) {
    try {
      const points = telemetryService.getDeviceTelemetry(req.params.id, {
        from: req.query.from,
        to: req.query.to,
        limit: req.query.limit || 100,
      });
      res.status(200).json({ data: points, meta: { total: points.length } });
    } catch (err) {
      next(err);
    }
  },

  stream(req, res) {
    sseBroker.addClient(res, { deviceId: req.query.deviceId || null });
  },
};
