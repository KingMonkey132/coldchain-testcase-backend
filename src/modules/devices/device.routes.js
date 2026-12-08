import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../../config/constants.js';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { requireRoles } from '../../shared/middlewares/rbacMiddleware.js';
import { validateBody } from '../../shared/middlewares/validateMiddleware.js';
import { idempotencyMiddleware } from '../../shared/middlewares/idempotencyMiddleware.js';
import { deviceController } from './device.controller.js';

const router = Router();

const createDeviceSchema = z.object({
  serialNo: z.string().min(3).max(64),
  name: z.string().min(2).max(120),
  type: z.enum(['COOLBOX', 'PALLET', 'REEFER_TRUCK', 'COLD_ROOM']),
  productId: z.string().min(1),
  routeCode: z.string().min(3).max(32),
  locationLabel: z.string().min(2).max(150),
  firmwareVersion: z.string().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const updateThresholdSchema = z.object({
  tempMinC: z.number().min(-80).max(50).optional(),
  tempMaxC: z.number().min(-80).max(50).optional(),
  batteryMinPct: z.number().int().min(5).max(80).optional(),
  offlineMinMins: z.number().int().min(1).max(120).optional(),
  severity: z.enum(['INFO', 'WARNING', 'CRITICAL']).optional(),
  isActive: z.boolean().optional(),
});

router.get('/devices', authMiddleware, deviceController.listDevices);
router.get('/devices/:id', authMiddleware, deviceController.getDevice);
router.post(
  '/devices',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.SUPERVISOR),
  idempotencyMiddleware,
  validateBody(createDeviceSchema),
  deviceController.createDevice
);

router.get('/products', authMiddleware, deviceController.listProducts);
router.get('/thresholds', authMiddleware, deviceController.listThresholds);
router.patch(
  '/thresholds/:id',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.SUPERVISOR),
  validateBody(updateThresholdSchema),
  deviceController.updateThreshold
);

export const deviceRoutes = router;
