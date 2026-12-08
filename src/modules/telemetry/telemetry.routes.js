import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { validateBody } from '../../shared/middlewares/validateMiddleware.js';
import { telemetryController } from './telemetry.controller.js';

const router = Router();

const ingestTelemetrySchema = z.object({
  deviceId: z.string().min(1),
  ts: z.string().datetime().optional(),
  tempC: z.number().min(-100).max(100),
  humidityPct: z.number().min(0).max(100).optional(),
  batteryPct: z.number().min(0).max(100),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  signalRssi: z.number().int().min(-130).max(0).optional(),
});

router.post(
  '/telemetry',
  validateBody(ingestTelemetrySchema),
  telemetryController.ingest
);

router.get(
  '/devices/:id/telemetry',
  authMiddleware,
  telemetryController.getByDevice
);

router.get('/stream/telemetry', telemetryController.stream);

export const telemetryRoutes = router;
