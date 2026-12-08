import { AppError } from '../errors/AppError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(AppError.unprocessable('Request body validation failed.', errors));
    }
    req.body = result.data;
    return next();
  };
}
