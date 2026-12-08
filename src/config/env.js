export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'cryoguard-dev-super-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  enableSimulator: process.env.ENABLE_SIMULATOR !== 'false',
  simulatorIntervalMs: Number(process.env.SIMULATOR_INTERVAL_MS || 5000),
};
