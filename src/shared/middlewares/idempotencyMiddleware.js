/**
 * Idempotency-Key middleware for safe retries on POST/PATCH mutations.
 * Caches status & JSON body in memory for 10 minutes per Idempotency-Key.
 */
const idempotencyCache = new Map();
const TTL_MS = 10 * 60 * 1000;

export function idempotencyMiddleware(req, res, next) {
  const key = req.headers['idempotency-key']?.toString().trim();
  if (!key) {
    return next();
  }

  const cacheKey = `${req.method}:${req.originalUrl}:${key}`;
  const existing = idempotencyCache.get(cacheKey);
  if (existing && Date.now() - existing.createdAt < TTL_MS) {
    res.setHeader('X-Idempotent-Replay', 'true');
    return res.status(existing.status).json(existing.body);
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 500) {
      idempotencyCache.set(cacheKey, {
        status: res.statusCode,
        body,
        createdAt: Date.now(),
      });
    }
    return originalJson(body);
  };

  return next();
}

export function clearIdempotencyCache() {
  idempotencyCache.clear();
}
