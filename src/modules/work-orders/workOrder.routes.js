import { Router } from 'express';
import { z } from 'zod';
import {
  ROLES,
  WORK_ORDER_PRIORITY,
  WORK_ORDER_STATUS,
} from '../../config/constants.js';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { requireRoles } from '../../shared/middlewares/rbacMiddleware.js';
import { validateBody } from '../../shared/middlewares/validateMiddleware.js';
import { idempotencyMiddleware } from '../../shared/middlewares/idempotencyMiddleware.js';
import { workOrderController } from './workOrder.controller.js';

const router = Router();

const createWoSchema = z.object({
  alertId: z.string().nullable().optional(),
  deviceId: z.string().min(1),
  title: z.string().min(3).max(200),
  description: z.string().max(1000).optional(),
  priority: z.enum(Object.values(WORK_ORDER_PRIORITY)).optional(),
  assignedTo: z.string().nullable().optional(),
  slaDueAt: z.string().datetime().optional(),
});

const updateWoSchema = z.object({
  status: z.enum(Object.values(WORK_ORDER_STATUS)).optional(),
  priority: z.enum(Object.values(WORK_ORDER_PRIORITY)).optional(),
  assignedTo: z.string().nullable().optional(),
  slaDueAt: z.string().datetime().optional(),
  isEscalated: z.boolean().optional(),
  note: z.string().max(500).optional(),
});

const evidenceSchema = z.object({
  note: z.string().min(3).max(500),
  evidenceUrl: z.string().url().optional(),
});

router.get('/work-orders', authMiddleware, workOrderController.list);

router.post(
  '/work-orders',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.OPERATOR, ROLES.SUPERVISOR),
  idempotencyMiddleware,
  validateBody(createWoSchema),
  workOrderController.create
);

router.patch(
  '/work-orders/:id',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.OPERATOR, ROLES.SUPERVISOR, ROLES.PETUGAS),
  validateBody(updateWoSchema),
  workOrderController.update
);

router.post(
  '/work-orders/:id/evidence',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.PETUGAS),
  validateBody(evidenceSchema),
  workOrderController.addEvidence
);

router.get(
  '/work-orders/:id/activities',
  authMiddleware,
  workOrderController.listActivities
);

export const workOrderRoutes = router;
