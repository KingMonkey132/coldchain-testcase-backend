import { Router } from 'express';
import { z } from 'zod';
import { ALL_ROLES, ROLES } from '../../config/constants.js';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { requireRoles } from '../../shared/middlewares/rbacMiddleware.js';
import { validateBody } from '../../shared/middlewares/validateMiddleware.js';
import { authController } from './auth.controller.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6).optional(),
  role: z.enum(ALL_ROLES),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  role: z.enum(ALL_ROLES).optional(),
  isActive: z.boolean().optional(),
});

router.post('/auth/login', validateBody(loginSchema), authController.login);

router.get(
  '/users',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.OPERATOR, ROLES.MANAJEMEN),
  authController.listUsers
);

router.post(
  '/users',
  authMiddleware,
  requireRoles(ROLES.ADMIN),
  validateBody(createUserSchema),
  authController.createUser
);

router.patch(
  '/users/:id',
  authMiddleware,
  requireRoles(ROLES.ADMIN),
  validateBody(updateUserSchema),
  authController.updateUser
);

router.get(
  '/audit-logs',
  authMiddleware,
  requireRoles(ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.MANAJEMEN),
  authController.listAuditLogs
);

export const authRoutes = router;
