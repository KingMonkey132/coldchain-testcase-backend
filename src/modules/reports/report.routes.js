import { Router } from 'express';
import { authMiddleware } from '../../shared/middlewares/authMiddleware.js';
import { reportController } from './report.controller.js';

const router = Router();

router.get('/reports/summary', authMiddleware, reportController.getSummary);
router.get('/reports/export', authMiddleware, reportController.exportReport);

export const reportRoutes = router;
