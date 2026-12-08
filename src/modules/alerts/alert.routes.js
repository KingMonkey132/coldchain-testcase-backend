import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../../config/constants.js';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { requireRoles } from '../../shared/middlewares/rbacMiddleware.js';
import { validateBody } from '../../shared/middlewares/validateMiddleware.js';
import { alertController } from './alert.controller.js';

const router = Router();

const closeAlertSchema = z.object({
  note: z.string().min(3).max(500).optional(),
});

router.get('/alerts', authMiddleware, alertController.listAlerts);

router.patch(
  '/alerts/:id/ack',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.OPERATOR, ROLES.SUPERVISOR),
  alertController.ackAlert
);

router.patch(
  '/alerts/:id/close',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.OPERATOR, ROLES.SUPERVISOR),
  validateBody(closeAlertSchema),
  alertController.closeAlert
);

export const alertRoutes = router;
