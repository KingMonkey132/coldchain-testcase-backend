import { AppError } from '../errors/AppError.js';

export function notFoundHandler(req, res, next) {
  next(
    AppError.notFound(`Route ${req.method} ${req.originalUrl} does not exist.`)
  );
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    res
      .status(err.status)
      .type('application/problem+json')
      .json(err.toProblemDetails(req.originalUrl));
    return;
  }

  // Handle JSON syntax errors from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    const appErr = AppError.badRequest('Malformed JSON payload.');
    res
      .status(appErr.status)
      .type('application/problem+json')
      .json(appErr.toProblemDetails(req.originalUrl));
    return;
  }

  const internal = new AppError({
    status: 500,
    title: 'Internal Server Error',
    detail:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred.'
        : err?.message || 'An unexpected error occurred.',
  });

  res
    .status(internal.status)
    .type('application/problem+json')
    .json(internal.toProblemDetails(req.originalUrl));
}
