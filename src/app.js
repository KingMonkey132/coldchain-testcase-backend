import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './shared/middlewares/errorHandler.js';
import { eventBus } from './shared/messaging/eventBus.js';
import { sseBroker } from './shared/sse/sseBroker.js';
import { initAlertEngine } from './modules/alerts/alert.engine.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { deviceRoutes } from './modules/devices/device.routes.js';
import { telemetryRoutes } from './modules/telemetry/telemetry.routes.js';
import { alertRoutes } from './modules/alerts/alert.routes.js';
import { workOrderRoutes } from './modules/work-orders/workOrder.routes.js';
import { reportRoutes } from './modules/reports/report.routes.js';

export function createApp() {
  const app = express();

  initAlertEngine();

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'cryoguard-cold-chain-backend',
      timestamp: new Date().toISOString(),
      sseClients: sseBroker.getClientCount(),
      eventBus: eventBus.getMetrics(),
    });
  });

  app.use('/api/v1', authRoutes);
  app.use('/api/v1', deviceRoutes);
  app.use('/api/v1', telemetryRoutes);
  app.use('/api/v1', alertRoutes);
  app.use('/api/v1', workOrderRoutes);
  app.use('/api/v1', reportRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
