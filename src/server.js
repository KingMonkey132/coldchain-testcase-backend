import { env } from './config/env.js';
import { createApp } from './app.js';
import { startTelemetrySimulator } from './modules/telemetry/telemetry.simulator.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(
    `[CryoGuard API] Running on http://localhost:${env.port} (${env.nodeEnv})`
  );
  if (env.enableSimulator) {
    startTelemetrySimulator(env.simulatorIntervalMs);
    console.log(
      `[CryoGuard Simulator] Emitting live IoT telemetry every ${env.simulatorIntervalMs}ms`
    );
  }
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
